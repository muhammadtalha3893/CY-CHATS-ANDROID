package app.arcada.cychats;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.webkit.CookieManager;
import androidx.core.app.NotificationCompat;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Lightweight native Android foreground sync service so CY-CHATS still alerts the user
 * with heads-up notifications and call ringtones even when the app UI is minimized or closed.
 */
public class CySyncService extends Service {

    public static final String ACTION_START = "app.arcada.cychats.SYNC_START";
    public static final String ACTION_STOP = "app.arcada.cychats.SYNC_STOP";
    public static final String EXTRA_USER_ID = "user_id";
    public static final String EXTRA_COOKIE = "cookie";

    private static final String PREFS = "cy_sync_prefs";
    private static final String CHANNEL_BG_STATUS = "cychats_bg_sync_v1";
    private static final String CHANNEL_MESSAGES = "cychats_messages_v2";
    private static final String CHANNEL_CALLS = "cychats_calls_v2";
    private static final int NOTIF_ID_FOREGROUND = 8100;
    private static final int NOTIF_ID_BG_CALL = 9002;

    public static volatile boolean appInForeground = false;

    private ScheduledExecutorService scheduler;
    private final Set<String> knownMsgIds = new HashSet<>();
    private boolean hydratedMsgs = false;
    private long lastCallSignalId = 0;
    private boolean hydratedCalls = false;
    private int bgMsgNotifSeq = 2000;
    private Ringtone bgCallRingtone = null;
    private long ringStartMs = 0;

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannels();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_START;
        if (ACTION_STOP.equals(action)) {
            stopBgRingtone();
            clearSavedSession();
            stopScheduler();
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (intent != null) {
            String uid = intent.getStringExtra(EXTRA_USER_ID);
            String cookie = intent.getStringExtra(EXTRA_COOKIE);
            if (uid != null && !uid.isEmpty()) {
                SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
                sp.edit()
                    .putString("user_id", uid)
                    .putString("cookie", cookie != null ? cookie : "")
                    .apply();
            }
        }

        Notification fgNotif = buildForegroundStatusNotification();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID_FOREGROUND, fgNotif, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
        } else {
            startForeground(NOTIF_ID_FOREGROUND, fgNotif);
        }

        startScheduler();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        stopBgRingtone();
        stopScheduler();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void clearSavedSession() {
        getSharedPreferences(PREFS, MODE_PRIVATE).edit().clear().apply();
        knownMsgIds.clear();
        hydratedMsgs = false;
        hydratedCalls = false;
        lastCallSignalId = 0;
    }

    private void stopScheduler() {
        if (scheduler != null) {
            scheduler.shutdownNow();
            scheduler = null;
        }
    }

    private void startScheduler() {
        if (scheduler != null && !scheduler.isShutdown()) return;
        scheduler = Executors.newSingleThreadScheduledExecutor();
        scheduler.scheduleWithFixedDelay(this::pollOnceSafe, 2, 5, TimeUnit.SECONDS);
    }

    private void pollOnceSafe() {
        try {
            // Auto-stop ringing after 30s if unanswered in background
            if (bgCallRingtone != null && System.currentTimeMillis() - ringStartMs > 30_000L) {
                stopBgRingtone();
            }
            if (appInForeground && bgCallRingtone != null) {
                stopBgRingtone();
            }

            SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
            String userId = sp.getString("user_id", "");
            String cookie = sp.getString("cookie", "");
            try {
                String liveCookie = CookieManager.getInstance().getCookie("https://cy-chats-xxax.arcada.app");
                if (liveCookie != null && !liveCookie.isEmpty()) {
                    cookie = liveCookie;
                }
            } catch (Exception ignored) {
            }

            if (userId.isEmpty() || cookie.isEmpty()) return;

            pollMessages(userId, cookie);
            pollCalls(userId, cookie);
        } catch (Exception ignored) {
        }
    }

    private String httpGetJson(String urlStr, String cookie) throws Exception {
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("GET");
        conn.setConnectTimeout(6000);
        conn.setReadTimeout(6000);
        conn.setRequestProperty("Accept", "application/json");
        conn.setRequestProperty("Origin", "https://cy-chats-xxax.arcada.app");
        conn.setRequestProperty("Cookie", cookie);
        int code = conn.getResponseCode();
        if (code == 401 || code == 403) {
            conn.disconnect();
            return null;
        }
        if (code < 200 || code >= 300) {
            conn.disconnect();
            return null;
        }
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = br.readLine()) != null) {
                sb.append(line);
            }
        } finally {
            conn.disconnect();
        }
        return sb.toString();
    }

    private void pollMessages(String userId, String cookie) throws Exception {
        String body = httpGetJson("https://cy-chats-xxax.arcada.app/api/messages", cookie);
        if (body == null || body.isEmpty()) return;

        JSONArray inboxArr = null;
        if (body.trim().startsWith("[")) {
            inboxArr = new JSONArray(body);
        } else {
            JSONObject obj = new JSONObject(body);
            inboxArr = obj.optJSONArray("inbox");
        }
        if (inboxArr == null) return;

        for (int i = 0; i < inboxArr.length(); i++) {
            JSONObject m = inboxArr.optJSONObject(i);
            if (m == null) continue;
            String id = m.optString("id", "");
            String senderId = m.optString("sender_id", "");
            boolean archived = m.optBoolean("archived", false);
            if (id.isEmpty() || archived) continue;

            boolean isNew = !knownMsgIds.contains(id);
            knownMsgIds.add(id);

            if (hydratedMsgs && isNew && !senderId.equals(userId) && !appInForeground) {
                String handle = m.optString("sender_username", "");
                if (handle.isEmpty()) handle = m.optString("sender_name", "contact");
                showBgMessageNotification(handle);
            }
        }
        hydratedMsgs = true;
    }

    private void pollCalls(String userId, String cookie) throws Exception {
        String body = httpGetJson("https://cy-chats-xxax.arcada.app/api/calls?since=" + lastCallSignalId, cookie);
        if (body == null || body.isEmpty()) return;

        JSONArray signals = null;
        if (body.trim().startsWith("[")) {
            signals = new JSONArray(body);
        } else {
            JSONObject obj = new JSONObject(body);
            signals = obj.optJSONArray("signals");
        }
        if (signals == null) return;

        for (int i = 0; i < signals.length(); i++) {
            JSONObject s = signals.optJSONObject(i);
            if (s == null) continue;
            long sid = s.optLong("id", 0);
            if (sid > lastCallSignalId) lastCallSignalId = sid;

            String type = s.optString("signal_type", "");
            String fromId = s.optString("from_id", "");
            if (hydratedCalls && !appInForeground && !fromId.equals(userId)) {
                if ("offer".equalsIgnoreCase(type)) {
                    String caller = s.optString("from_name", "");
                    if (caller.isEmpty()) caller = s.optString("from_username", "Contact");
                    showBgIncomingCallNotification(caller);
                } else if ("hangup".equalsIgnoreCase(type)) {
                    stopBgRingtone();
                }
            }
        }
        hydratedCalls = true;
    }

    private PendingIntent openAppPendingIntent() {
        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(this, 10, intent, flags);
    }

    private void showBgMessageNotification(String senderHandle) {
        String safe = senderHandle == null ? "contact" : senderHandle.replaceAll("^@+", "").trim();
        if (safe.isEmpty()) safe = "contact";

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_MESSAGES)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("CY-CHATS · @" + safe)
            .setContentText("New encrypted message — tap to open")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setAutoCancel(true)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setContentIntent(openAppPendingIntent());

        nm.notify(++bgMsgNotifSeq, b.build());
    }

    private void showBgIncomingCallNotification(String callerName) {
        stopBgRingtone();
        ringStartMs = System.currentTimeMillis();

        try {
            Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            bgCallRingtone = RingtoneManager.getRingtone(getApplicationContext(), uri);
            if (bgCallRingtone != null) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    bgCallRingtone.setLooping(true);
                }
                bgCallRingtone.play();
            }
        } catch (Exception ignored) {
        }

        try {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null && v.hasVibrator()) {
                long[] pattern = new long[] { 0, 500, 350, 500, 800 };
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    v.vibrate(VibrationEffect.createWaveform(pattern, 0));
                } else {
                    v.vibrate(pattern, 0);
                }
            }
        } catch (Exception ignored) {
        }

        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        PendingIntent pi = openAppPendingIntent();
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_CALLS)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(callerName)
            .setContentText("Incoming encrypted call · Tap to answer")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setOngoing(true)
            .setAutoCancel(true)
            .setContentIntent(pi)
            .setFullScreenIntent(pi, true);

        nm.notify(NOTIF_ID_BG_CALL, b.build());
    }

    private void stopBgRingtone() {
        try {
            if (bgCallRingtone != null && bgCallRingtone.isPlaying()) {
                bgCallRingtone.stop();
            }
            bgCallRingtone = null;
        } catch (Exception ignored) {
        }
        try {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null) v.cancel();
        } catch (Exception ignored) {
        }
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(NOTIF_ID_BG_CALL);
        } catch (Exception ignored) {
        }
    }

    private Notification buildForegroundStatusNotification() {
        return new NotificationCompat.Builder(this, CHANNEL_BG_STATUS)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("CY-CHATS encrypted sync active")
            .setContentText("Listening for incoming messages & calls")
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setSilent(true)
            .setOngoing(true)
            .setContentIntent(openAppPendingIntent())
            .build();
    }

    private void ensureChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel bgChan = new NotificationChannel(
            CHANNEL_BG_STATUS,
            "Background Encrypted Sync",
            NotificationManager.IMPORTANCE_MIN
        );
        bgChan.setShowBadge(false);
        bgChan.setSound(null, null);
        nm.createNotificationChannel(bgChan);

        Uri msgSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        AudioAttributes msgAttrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        NotificationChannel msgChan = new NotificationChannel(
            CHANNEL_MESSAGES,
            "Encrypted Messages",
            NotificationManager.IMPORTANCE_HIGH
        );
        msgChan.enableVibration(true);
        msgChan.setSound(msgSound, msgAttrs);
        nm.createNotificationChannel(msgChan);

        Uri callSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        AudioAttributes callAttrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        NotificationChannel callChan = new NotificationChannel(
            CHANNEL_CALLS,
            "Encrypted Calls",
            NotificationManager.IMPORTANCE_HIGH
        );
        callChan.enableVibration(true);
        callChan.setSound(callSound, callAttrs);
        nm.createNotificationChannel(callChan);
    }
}
