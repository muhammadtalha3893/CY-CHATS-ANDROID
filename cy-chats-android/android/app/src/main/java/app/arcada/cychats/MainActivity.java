package app.arcada.cychats;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.ArrayList;
import java.util.List;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private static final String API_HOST = "cy-chats-xxax.arcada.app";
    private static final String CHANNEL_MESSAGES = "cychats_messages_v2";
    private static final String CHANNEL_CALLS = "cychats_calls_v2";
    private static final int NOTIF_ID_CALL = 9001;
    private static final int REQ_POST_NOTIF = 4102;
    private static final int REQ_WEB_MEDIA_PERM = 4103;
    private static final int REQ_SCREEN_CAPTURE = 4104;

    private static final String BIO_PREFS = "cy_biometric_vault";
    private static final String BIO_KEY_ALIAS = "cychats_biometric_aes_key_v1";

    private Ringtone activeCallRingtone = null;
    private int msgNotifSeq = 1000;
    private PermissionRequest pendingWebPermissionRequest = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Privacy shield: block screenshots, screen recording, and Recents preview on BOTH sender & receiver
        getWindow().setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        );

        createNotificationChannels();
        requestNotificationPermissionIfNeeded();

        if (this.bridge != null) {
            this.bridge.setWebViewClient(new CyChatsWebViewClient(this.bridge));

            WebView webView = this.bridge.getWebView();
            if (webView != null) {
                webView.setWebChromeClient(new CyChatsWebChromeClient(this.bridge));
                WebSettings settings = webView.getSettings();
                settings.setMediaPlaybackRequiresUserGesture(false);
                settings.setDomStorageEnabled(true);

                webView.addJavascriptInterface(new CyAndroidBridge(), "CyAndroid");

                CookieManager cookieManager = CookieManager.getInstance();
                cookieManager.setAcceptCookie(true);
                cookieManager.setAcceptThirdPartyCookies(webView, true);
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions, @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_WEB_MEDIA_PERM && pendingWebPermissionRequest != null) {
            final PermissionRequest req = pendingWebPermissionRequest;
            pendingWebPermissionRequest = null;
            runOnUiThread(() -> {
                try {
                    List<String> granted = new ArrayList<>();
                    for (String res : req.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                            if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                                == PackageManager.PERMISSION_GRANTED) {
                                granted.add(res);
                            }
                        } else if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                            if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA)
                                == PackageManager.PERMISSION_GRANTED) {
                                granted.add(res);
                            }
                        } else {
                            granted.add(res);
                        }
                    }
                    if (!granted.isEmpty()) {
                        req.grant(granted.toArray(new String[0]));
                    } else {
                        req.deny();
                    }
                } catch (Exception ignored) {
                }
            });
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        CySyncService.appInForeground = true;
    }

    @Override
    public void onPause() {
        CySyncService.appInForeground = false;
        super.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_SCREEN_CAPTURE) {
            if (resultCode == Activity.RESULT_OK && data != null) {
                // Temporarily relax FLAG_SECURE only while actively screen sharing so the remote peer sees live frames
                runOnUiThread(() -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE));

                CyScreenShareService.frameListener = new CyScreenShareService.FrameListener() {
                    @Override
                    public void onScreenFrame(final String dataUrl, final int width, final int height) {
                        runOnUiThread(() -> {
                            WebView wv = bridge != null ? bridge.getWebView() : null;
                            if (wv != null) {
                                wv.evaluateJavascript(
                                    "window.__cyOnNativeScreenFrame && window.__cyOnNativeScreenFrame(" +
                                    JSONObject.quote(dataUrl) + "," + width + "," + height + ");",
                                    null
                                );
                            }
                        });
                    }

                    @Override
                    public void onScreenShareStopped() {
                        runOnUiThread(() -> {
                            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                            WebView wv = bridge != null ? bridge.getWebView() : null;
                            if (wv != null) {
                                wv.evaluateJavascript(
                                    "window.__cyOnNativeScreenShareState && window.__cyOnNativeScreenShareState('stopped');",
                                    null
                                );
                            }
                        });
                    }
                };

                Intent svc = new Intent(this, CyScreenShareService.class);
                svc.setAction(CyScreenShareService.ACTION_START);
                svc.putExtra(CyScreenShareService.EXTRA_RESULT_CODE, resultCode);
                svc.putExtra(CyScreenShareService.EXTRA_RESULT_DATA, data);
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        startForegroundService(svc);
                    } else {
                        startService(svc);
                    }
                    notifyScreenShareJs("started");
                } catch (Exception e) {
                    runOnUiThread(() -> getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE));
                    notifyScreenShareJs("error");
                }
            } else {
                notifyScreenShareJs("cancelled");
            }
        }
    }

    private void notifyScreenShareJs(final String status) {
        runOnUiThread(() -> {
            WebView wv = bridge != null ? bridge.getWebView() : null;
            if (wv != null) {
                wv.evaluateJavascript(
                    "window.__cyOnNativeScreenShareState && window.__cyOnNativeScreenShareState(" +
                    JSONObject.quote(status) + ");",
                    null
                );
            }
        });
    }

    private void stopNativeScreenShareInternal() {
        CyScreenShareService.frameListener = null;
        try {
            Intent svc = new Intent(this, CyScreenShareService.class);
            svc.setAction(CyScreenShareService.ACTION_STOP);
            startService(svc);
        } catch (Exception ignored) {
        }
        runOnUiThread(() -> getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE));
    }

    @Override
    public void onDestroy() {
        CySyncService.appInForeground = false;
        stopNativeRingtone();
        stopNativeScreenShareInternal();
        super.onDestroy();
    }

    private void requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    this,
                    new String[] { Manifest.permission.POST_NOTIFICATIONS },
                    REQ_POST_NOTIF
                );
            }
        }
    }

    private void createNotificationChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        Uri msgSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        AudioAttributes msgAttrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();

        NotificationChannel msgChannel = new NotificationChannel(
            CHANNEL_MESSAGES,
            "Encrypted Messages",
            NotificationManager.IMPORTANCE_HIGH
        );
        msgChannel.setDescription("WhatsApp-style encrypted message alerts");
        msgChannel.enableVibration(true);
        msgChannel.setVibrationPattern(new long[] { 0, 220, 120, 220 });
        msgChannel.setSound(msgSound, msgAttrs);
        nm.createNotificationChannel(msgChannel);

        Uri callSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        AudioAttributes callAttrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();

        NotificationChannel callChannel = new NotificationChannel(
            CHANNEL_CALLS,
            "Encrypted Calls",
            NotificationManager.IMPORTANCE_HIGH
        );
        callChannel.setDescription("Incoming encrypted voice & video call ringtones");
        callChannel.enableVibration(true);
        callChannel.setVibrationPattern(new long[] { 0, 500, 300, 500 });
        callChannel.setSound(callSound, callAttrs);
        nm.createNotificationChannel(callChannel);
    }

    private PendingIntent createOpenAppIntent() {
        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(this, 0, intent, flags);
    }

    private void stopNativeRingtone() {
        try {
            if (activeCallRingtone != null && activeCallRingtone.isPlaying()) {
                activeCallRingtone.stop();
            }
            activeCallRingtone = null;
        } catch (Exception ignored) {
        }
        try {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null) v.cancel();
        } catch (Exception ignored) {
        }
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(NOTIF_ID_CALL);
        } catch (Exception ignored) {
        }
    }

    /* ============== AndroidKeyStore AES-256-GCM + BiometricPrompt ============== */
    private SecretKey getOrCreateBiometricAesKey() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(BIO_KEY_ALIAS)) {
            return (SecretKey) ks.getKey(BIO_KEY_ALIAS, null);
        }
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
            BIO_KEY_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build();
        kg.init(spec);
        return kg.generateKey();
    }

    private void dispatchBiometricJsResult(JSONObject payload) {
        runOnUiThread(() -> {
            if (this.bridge == null || this.bridge.getWebView() == null) return;
            String js = "window.__cyBiometricCallback && window.__cyBiometricCallback(" + payload.toString() + ");";
            this.bridge.getWebView().evaluateJavascript(js, null);
        });
    }

    private void sendBioError(String action, String errorMsg) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("ok", false);
            obj.put("action", action);
            obj.put("error", errorMsg);
            dispatchBiometricJsResult(obj);
        } catch (Exception ignored) {
        }
    }

    private boolean canUseBiometrics() {
        BiometricManager bm = BiometricManager.from(this);
        int res = bm.canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.BIOMETRIC_WEAK
        );
        return res == BiometricManager.BIOMETRIC_SUCCESS;
    }

    private class CyAndroidBridge {

        @JavascriptInterface
        public boolean isBiometricAvailable() {
            return canUseBiometrics();
        }

        @JavascriptInterface
        public boolean hasBiometricEnrollment(final String userId) {
            if (userId == null || userId.trim().isEmpty()) return false;
            String key = userId.trim().toLowerCase();
            SharedPreferences sp = getSharedPreferences(BIO_PREFS, MODE_PRIVATE);
            return sp.contains("ct_" + key) && sp.contains("iv_" + key);
        }

        @JavascriptInterface
        public void clearBiometric(final String userId) {
            if (userId == null || userId.trim().isEmpty()) return;
            String key = userId.trim().toLowerCase();
            getSharedPreferences(BIO_PREFS, MODE_PRIVATE)
                .edit()
                .remove("ct_" + key)
                .remove("iv_" + key)
                .apply();
        }

        @JavascriptInterface
        public void enrollBiometric(final String userId, final String passphrase) {
            runOnUiThread(() -> {
                if (!canUseBiometrics()) {
                    sendBioError("enroll", "No fingerprint or biometric enrolled in Android Settings.");
                    return;
                }
                if (userId == null || userId.trim().isEmpty() || passphrase == null || passphrase.isEmpty()) {
                    sendBioError("enroll", "Unlock your chats first before setting up biometrics.");
                    return;
                }
                final String uidKey = userId.trim().toLowerCase();

                BiometricPrompt prompt = new BiometricPrompt(
                    MainActivity.this,
                    ContextCompat.getMainExecutor(MainActivity.this),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            try {
                                SecretKey key = getOrCreateBiometricAesKey();
                                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                                cipher.init(Cipher.ENCRYPT_MODE, key);
                                byte[] ct = cipher.doFinal(passphrase.getBytes(StandardCharsets.UTF_8));
                                byte[] iv = cipher.getIV();

                                getSharedPreferences(BIO_PREFS, MODE_PRIVATE)
                                    .edit()
                                    .putString("ct_" + uidKey, Base64.encodeToString(ct, Base64.NO_WRAP))
                                    .putString("iv_" + uidKey, Base64.encodeToString(iv, Base64.NO_WRAP))
                                    .apply();

                                JSONObject obj = new JSONObject();
                                obj.put("ok", true);
                                obj.put("action", "enroll");
                                dispatchBiometricJsResult(obj);
                            } catch (Exception ex) {
                                sendBioError("enroll", "Could not secure biometric key on this device.");
                            }
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            sendBioError("enroll", errString.toString());
                        }

                        @Override
                        public void onAuthenticationFailed() {
                            // User can retry fingerprint
                        }
                    }
                );

                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Set up Biometric Unlock")
                    .setSubtitle("Verify your fingerprint to unlock CY-CHATS without typing your passphrase")
                    .setNegativeButtonText("Cancel")
                    .setAllowedAuthenticators(
                        BiometricManager.Authenticators.BIOMETRIC_STRONG
                            | BiometricManager.Authenticators.BIOMETRIC_WEAK
                    )
                    .build();

                prompt.authenticate(info);
            });
        }

        @JavascriptInterface
        public void unlockWithBiometric(final String userId) {
            runOnUiThread(() -> {
                if (!canUseBiometrics()) {
                    sendBioError("unlock", "Biometric sensor unavailable.");
                    return;
                }
                if (userId == null || userId.trim().isEmpty()) {
                    sendBioError("unlock", "Sign in first.");
                    return;
                }
                final String uidKey = userId.trim().toLowerCase();
                SharedPreferences sp = getSharedPreferences(BIO_PREFS, MODE_PRIVATE);
                final String ctB64 = sp.getString("ct_" + uidKey, null);
                final String ivB64 = sp.getString("iv_" + uidKey, null);
                if (ctB64 == null || ivB64 == null) {
                    sendBioError("unlock", "Biometric unlock is not set up yet.");
                    return;
                }

                BiometricPrompt prompt = new BiometricPrompt(
                    MainActivity.this,
                    ContextCompat.getMainExecutor(MainActivity.this),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            try {
                                SecretKey key = getOrCreateBiometricAesKey();
                                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                                byte[] iv = Base64.decode(ivB64, Base64.NO_WRAP);
                                byte[] ct = Base64.decode(ctB64, Base64.NO_WRAP);
                                cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
                                byte[] plain = cipher.doFinal(ct);
                                String passphrase = new String(plain, StandardCharsets.UTF_8);

                                JSONObject obj = new JSONObject();
                                obj.put("ok", true);
                                obj.put("action", "unlock");
                                obj.put("passphrase", passphrase);
                                dispatchBiometricJsResult(obj);
                            } catch (Exception ex) {
                                sendBioError("unlock", "Biometric key reset — enter passphrase once to re-enable.");
                            }
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            sendBioError("unlock", errString.toString());
                        }

                        @Override
                        public void onAuthenticationFailed() {
                            // User can retry fingerprint
                        }
                    }
                );

                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Unlock CY-CHATS")
                    .setSubtitle("Touch the fingerprint sensor to decrypt your chats")
                    .setNegativeButtonText("Use passphrase")
                    .setAllowedAuthenticators(
                        BiometricManager.Authenticators.BIOMETRIC_STRONG
                            | BiometricManager.Authenticators.BIOMETRIC_WEAK
                    )
                    .build();

                prompt.authenticate(info);
            });
        }

        @JavascriptInterface
        public void openBatterySettings() {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    i.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void startBackgroundSync(final String userId) {
            runOnUiThread(() -> {
                try {
                    if (userId == null || userId.trim().isEmpty()) return;
                    CookieManager.getInstance().flush();
                    String cookie = CookieManager.getInstance().getCookie("https://" + API_HOST);
                    Intent svc = new Intent(MainActivity.this, CySyncService.class);
                    svc.setAction(CySyncService.ACTION_START);
                    svc.putExtra(CySyncService.EXTRA_USER_ID, userId.trim());
                    svc.putExtra(CySyncService.EXTRA_COOKIE, cookie != null ? cookie : "");
                    ContextCompat.startForegroundService(MainActivity.this, svc);
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void stopBackgroundSync() {
            runOnUiThread(() -> {
                try {
                    Intent svc = new Intent(MainActivity.this, CySyncService.class);
                    svc.setAction(CySyncService.ACTION_STOP);
                    startService(svc);
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void notifyMessage(final String senderHandle, final boolean playSound) {
            runOnUiThread(() -> {
                try {
                    String safeSender = (senderHandle == null || senderHandle.trim().isEmpty())
                        ? "contact"
                        : senderHandle.trim().replaceAll("^@+", "");

                    if (playSound) {
                        try {
                            Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                            Ringtone r = RingtoneManager.getRingtone(getApplicationContext(), uri);
                            if (r != null) r.play();
                        } catch (Exception ignored) {
                        }
                    }

                    NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                    if (nm == null) return;

                    NotificationCompat.Builder builder = new NotificationCompat.Builder(MainActivity.this, CHANNEL_MESSAGES)
                        .setSmallIcon(R.mipmap.ic_launcher)
                        .setContentTitle("CY-CHATS · @" + safeSender)
                        .setContentText("New encrypted message — tap to open")
                        .setPriority(NotificationCompat.PRIORITY_HIGH)
                        .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                        .setAutoCancel(true)
                        .setDefaults(playSound ? NotificationCompat.DEFAULT_ALL : NotificationCompat.DEFAULT_VIBRATE)
                        .setContentIntent(createOpenAppIntent());

                    nm.notify(++msgNotifSeq, builder.build());
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void playMessageTone() {
            runOnUiThread(() -> {
                try {
                    Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                    Ringtone r = RingtoneManager.getRingtone(getApplicationContext(), uri);
                    if (r != null) r.play();
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void startIncomingCallAlert(final String callerName, final String kind, final boolean playSound) {
            runOnUiThread(() -> {
                try {
                    stopNativeRingtone();
                    String safeCaller = (callerName == null || callerName.trim().isEmpty()) ? "Contact" : callerName.trim();
                    String label = "video".equalsIgnoreCase(kind) ? "Incoming encrypted video call" : "Incoming encrypted voice call";

                    if (playSound) {
                        try {
                            Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
                            activeCallRingtone = RingtoneManager.getRingtone(getApplicationContext(), uri);
                            if (activeCallRingtone != null) {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                                    activeCallRingtone.setLooping(true);
                                }
                                activeCallRingtone.play();
                            }
                        } catch (Exception ignored) {
                        }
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

                    PendingIntent openIntent = createOpenAppIntent();
                    NotificationCompat.Builder builder = new NotificationCompat.Builder(MainActivity.this, CHANNEL_CALLS)
                        .setSmallIcon(R.mipmap.ic_launcher)
                        .setContentTitle(safeCaller)
                        .setContentText(label + " · Tap to answer")
                        .setPriority(NotificationCompat.PRIORITY_MAX)
                        .setCategory(NotificationCompat.CATEGORY_CALL)
                        .setOngoing(true)
                        .setAutoCancel(false)
                        .setContentIntent(openIntent)
                        .setFullScreenIntent(openIntent, true);

                    nm.notify(NOTIF_ID_CALL, builder.build());
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public void stopIncomingCallAlert() {
            runOnUiThread(() -> stopNativeRingtone());
        }

        @JavascriptInterface
        public boolean hasAudioPermission() {
            return ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO)
                == PackageManager.PERMISSION_GRANTED;
        }

        @JavascriptInterface
        public boolean supportsNativeScreenShare() {
            return true;
        }

        @JavascriptInterface
        public void startScreenShare() {
            runOnUiThread(() -> {
                try {
                    MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
                    if (mpm == null) {
                        notifyScreenShareJs("error");
                        return;
                    }
                    Intent captureIntent = mpm.createScreenCaptureIntent();
                    startActivityForResult(captureIntent, REQ_SCREEN_CAPTURE);
                } catch (Exception e) {
                    notifyScreenShareJs("error");
                }
            });
        }

        @JavascriptInterface
        public void stopScreenShare() {
            stopNativeScreenShareInternal();
        }

        @JavascriptInterface
        public String getAppIconDisguise() {
            try {
                SharedPreferences prefs = getSharedPreferences(BIO_PREFS, Context.MODE_PRIVATE);
                return prefs.getString("app_icon_disguise", "default");
            } catch (Exception e) {
                return "default";
            }
        }

        @JavascriptInterface
        public boolean setAppIconDisguise(String mode) {
            final String target = (mode == null || mode.isEmpty()) ? "default" : mode;
            try {
                PackageManager pm = getPackageManager();
                String pkg = getPackageName();
                String[][] aliases = new String[][] {
                    { "default", pkg + ".LauncherDefault" },
                    { "calc", pkg + ".LauncherCalc" },
                    { "notes", pkg + ".LauncherNotes" },
                    { "weather", pkg + ".LauncherWeather" }
                };
                // Enable target first so launcher never loses entry
                for (String[] pair : aliases) {
                    if (pair[0].equals(target)) {
                        pm.setComponentEnabledSetting(
                            new ComponentName(pkg, pair[1]),
                            PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                            PackageManager.DONT_KILL_APP
                        );
                    }
                }
                for (String[] pair : aliases) {
                    if (!pair[0].equals(target)) {
                        pm.setComponentEnabledSetting(
                            new ComponentName(pkg, pair[1]),
                            PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                            PackageManager.DONT_KILL_APP
                        );
                    }
                }
                SharedPreferences prefs = getSharedPreferences(BIO_PREFS, Context.MODE_PRIVATE);
                prefs.edit().putString("app_icon_disguise", target).apply();
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }

    private class CyChatsWebChromeClient extends BridgeWebChromeClient {

        CyChatsWebChromeClient(Bridge bridge) {
            super(bridge);
        }

        @Override
        public void onPermissionRequest(final PermissionRequest request) {
            runOnUiThread(() -> {
                try {
                    String[] resources = request.getResources();
                    List<String> neededAndroidPerms = new ArrayList<>();
                    for (String res : resources) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                            if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO)
                                != PackageManager.PERMISSION_GRANTED) {
                                neededAndroidPerms.add(Manifest.permission.RECORD_AUDIO);
                            }
                        } else if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                            if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA)
                                != PackageManager.PERMISSION_GRANTED) {
                                neededAndroidPerms.add(Manifest.permission.CAMERA);
                            }
                        }
                    }

                    if (neededAndroidPerms.isEmpty()) {
                        request.grant(resources);
                    } else {
                        if (pendingWebPermissionRequest != null) {
                            try {
                                pendingWebPermissionRequest.deny();
                            } catch (Exception ignored) {
                            }
                        }
                        pendingWebPermissionRequest = request;
                        ActivityCompat.requestPermissions(
                            MainActivity.this,
                            neededAndroidPerms.toArray(new String[0]),
                            REQ_WEB_MEDIA_PERM
                        );
                    }
                } catch (Exception e) {
                    try {
                        request.deny();
                    } catch (Exception ignored) {
                    }
                }
            });
        }
    }

    private static class CyChatsWebViewClient extends BridgeWebViewClient {

        CyChatsWebViewClient(Bridge bridge) {
            super(bridge);
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri != null
                && API_HOST.equalsIgnoreCase(uri.getHost())
                && uri.getPath() != null
                && uri.getPath().startsWith("/api/")) {
                return null;
            }
            return super.shouldInterceptRequest(view, request);
        }
    }
}
