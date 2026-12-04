import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Keyboard } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

export async function syncAndroidStatusBar(theme: 'light' | 'dark'): Promise<void> {
  const bg = theme === 'dark' ? '#0D110E' : '#F5F5ED';
  const metaLight = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaLight) {
    metaLight.content = bg;
  }
  if (!isNativeAndroid()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: bg });
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
  } catch {
    // StatusBar plugin unavailable
  }
}

export function hapticFeedback(kind: 'tap' | 'success' | 'warning' = 'tap'): void {
  if (!isNativePlatform()) return;
  try {
    if (kind === 'success') {
      void Haptics.notification({ type: NotificationType.Success });
    } else if (kind === 'warning') {
      void Haptics.notification({ type: NotificationType.Warning });
    } else {
      void Haptics.impact({ style: ImpactStyle.Light });
    }
  } catch {
    // Haptics unavailable
  }
}

export function initAndroidShell(options: {
  onHardwareBack: () => boolean;
  onResume?: () => void;
}): void {
  const platform = Capacitor.getPlatform();
  document.documentElement.dataset.platform = platform;

  if (!isNativePlatform()) return;

  void SplashScreen.hide().catch(() => {});

  void App.addListener('backButton', () => {
    const handled = options.onHardwareBack();
    if (!handled) {
      void App.minimizeApp();
    }
  });

  void App.addListener('appStateChange', ({ isActive }) => {
    if (isActive && options.onResume) {
      options.onResume();
    }
  });

  if (isNativeAndroid()) {
    void Keyboard.addListener('keyboardWillShow', () => {
      document.body.classList.add('android-kbd-open');
    }).catch(() => {});

    void Keyboard.addListener('keyboardWillHide', () => {
      document.body.classList.remove('android-kbd-open');
    }).catch(() => {});
  }
}
