package app.arcada.cychats;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.PixelFormat;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.Image;
import android.media.ImageReader;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.view.WindowManager;
import androidx.core.app.NotificationCompat;
import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;

/**
 * Native Android MediaProjection foreground service for live E2EE Screen Sharing
 * during CY-CHATS voice/video calls. Captures scaled frames and streams them to
 * the WebView WebRTC canvas track, then releases MediaProjection cleanly on stop.
 */
public class CyScreenShareService extends Service {

    public interface FrameListener {
        void onScreenFrame(String dataUrl, int width, int height);
        void onScreenShareStopped();
    }

    public static final String ACTION_START = "app.arcada.cychats.SCREEN_SHARE_START";
    public static final String ACTION_STOP = "app.arcada.cychats.SCREEN_SHARE_STOP";
    public static final String EXTRA_RESULT_CODE = "result_code";
    public static final String EXTRA_RESULT_DATA = "result_data";

    private static final String CHANNEL_SCREEN = "cychats_screen_share_v1";
    private static final int NOTIF_ID_SCREEN = 9009;
    private static final long MIN_FRAME_INTERVAL_MS = 125L; // ~8 fps smooth low-latency WebRTC stream

    public static volatile FrameListener frameListener = null;
    public static volatile boolean isCapturing = false;

    private MediaProjection mediaProjection = null;
    private VirtualDisplay virtualDisplay = null;
    private ImageReader imageReader = null;
    private HandlerThread captureThread = null;
    private Handler captureHandler = null;
    private long lastFrameSentMs = 0L;
    private int captureWidth = 540;
    private int captureHeight = 960;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || ACTION_STOP.equals(intent.getAction())) {
            stopCaptureAndSelf();
            return START_NOT_STICKY;
        }

        if (ACTION_START.equals(intent.getAction())) {
            int resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, Activity.RESULT_CANCELED);
            Intent resultData = intent.getParcelableExtra(EXTRA_RESULT_DATA);
            if (resultCode != Activity.RESULT_OK || resultData == null) {
                stopCaptureAndSelf();
                return START_NOT_STICKY;
            }

            ensureChannel();
            Notification notif = buildNotification();
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIF_ID_SCREEN, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
            } else {
                startForeground(NOTIF_ID_SCREEN, notif);
            }

            startProjection(resultCode, resultData);
        }

        return START_NOT_STICKY;
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_SCREEN,
                "CY-CHATS Screen Sharing",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setDescription("Active while sharing your screen during an encrypted call");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent pi = PendingIntent.getActivity(this, 9010, openIntent, piFlags);

        return new NotificationCompat.Builder(this, CHANNEL_SCREEN)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("CY-CHATS · Sharing your screen")
            .setContentText("Your screen is streaming in an end-to-end encrypted call.")
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .setContentIntent(pi)
            .build();
    }

    private void startProjection(int resultCode, Intent resultData) {
        releaseProjectionResources();

        try {
            MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
            if (mpm == null) {
                stopCaptureAndSelf();
                return;
            }
            mediaProjection = mpm.getMediaProjection(resultCode, resultData);
            if (mediaProjection == null) {
                stopCaptureAndSelf();
                return;
            }

            DisplayMetrics dm = new DisplayMetrics();
            WindowManager wm = (WindowManager) getSystemService(Context.WINDOW_SERVICE);
            int screenW = 1080;
            int screenH = 1920;
            int density = DisplayMetrics.DENSITY_HIGH;
            if (wm != null && wm.getDefaultDisplay() != null) {
                wm.getDefaultDisplay().getRealMetrics(dm);
                if (dm.widthPixels > 0 && dm.heightPixels > 0) {
                    screenW = dm.widthPixels;
                    screenH = dm.heightPixels;
                }
                if (dm.densityDpi > 0) density = dm.densityDpi;
            }

            // Scale longest side to max 720px while preserving aspect ratio (even dimensions for video encoder)
            float scale = Math.min(1f, 720f / Math.max(screenW, screenH));
            captureWidth = Math.max(240, ((int) (screenW * scale)) & ~1);
            captureHeight = Math.max(240, ((int) (screenH * scale)) & ~1);

            captureThread = new HandlerThread("CyScreenShareThread");
            captureThread.start();
            captureHandler = new Handler(captureThread.getLooper());

            mediaProjection.registerCallback(new MediaProjection.Callback() {
                @Override
                public void onStop() {
                    stopCaptureAndSelf();
                }
            }, captureHandler);

            imageReader = ImageReader.newInstance(captureWidth, captureHeight, PixelFormat.RGBA_8888, 2);
            imageReader.setOnImageAvailableListener(reader -> {
                Image img = null;
                try {
                    img = reader.acquireLatestImage();
                    if (img == null) return;
                    long now = System.currentTimeMillis();
                    if (now - lastFrameSentMs < MIN_FRAME_INTERVAL_MS) {
                        return;
                    }
                    lastFrameSentMs = now;

                    Image.Plane[] planes = img.getPlanes();
                    if (planes == null || planes.length == 0) return;
                    ByteBuffer buffer = planes[0].getBuffer();
                    int pixelStride = planes[0].getPixelStride();
                    int rowStride = planes[0].getRowStride();
                    int rowPadding = rowStride - pixelStride * captureWidth;

                    Bitmap padded = Bitmap.createBitmap(
                        captureWidth + (pixelStride > 0 ? rowPadding / pixelStride : 0),
                        captureHeight,
                        Bitmap.Config.ARGB_8888
                    );
                    padded.copyPixelsFromBuffer(buffer);
                    Bitmap frameBmp = (padded.getWidth() == captureWidth)
                        ? padded
                        : Bitmap.createBitmap(padded, 0, 0, captureWidth, captureHeight);
                    if (frameBmp != padded) {
                        padded.recycle();
                    }

                    ByteArrayOutputStream baos = new ByteArrayOutputStream();
                    frameBmp.compress(Bitmap.CompressFormat.JPEG, 58, baos);
                    frameBmp.recycle();

                    String b64 = Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
                    FrameListener listener = frameListener;
                    if (listener != null) {
                        listener.onScreenFrame("data:image/jpeg;base64," + b64, captureWidth, captureHeight);
                    }
                } catch (Throwable ignored) {
                } finally {
                    if (img != null) {
                        try {
                            img.close();
                        } catch (Exception ignored) {
                        }
                    }
                }
            }, captureHandler);

            virtualDisplay = mediaProjection.createVirtualDisplay(
                "CyChatsScreenShare",
                captureWidth,
                captureHeight,
                density,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                imageReader.getSurface(),
                null,
                captureHandler
            );
            isCapturing = true;
        } catch (Throwable t) {
            stopCaptureAndSelf();
        }
    }

    private void releaseProjectionResources() {
        isCapturing = false;
        if (virtualDisplay != null) {
            try {
                virtualDisplay.release();
            } catch (Exception ignored) {
            }
            virtualDisplay = null;
        }
        if (imageReader != null) {
            try {
                imageReader.setOnImageAvailableListener(null, null);
                imageReader.close();
            } catch (Exception ignored) {
            }
            imageReader = null;
        }
        if (mediaProjection != null) {
            try {
                mediaProjection.stop();
            } catch (Exception ignored) {
            }
            mediaProjection = null;
        }
        if (captureThread != null) {
            try {
                captureThread.quitSafely();
            } catch (Exception ignored) {
            }
            captureThread = null;
            captureHandler = null;
        }
    }

    private void stopCaptureAndSelf() {
        boolean wasActive = isCapturing;
        releaseProjectionResources();
        try {
            stopForeground(true);
        } catch (Exception ignored) {
        }
        stopSelf();
        if (wasActive && frameListener != null) {
            frameListener.onScreenShareStopped();
        }
    }

    @Override
    public void onDestroy() {
        releaseProjectionResources();
        super.onDestroy();
    }
}
