export const isInstalledOrNativeApp = (): boolean => {
    if (typeof window === 'undefined') return false;
    const ua = (navigator.userAgent || '').toLowerCase();

    // Electron desktop
    const isElectron = ua.includes('electron') || ua.includes('voteraction') || !!(window as any).electronAPI || !!(window as any).process?.versions?.electron;

    // Capacitor (Android / iOS native app)
    const isCapacitor = !!(window as any).Capacitor?.isNativePlatform?.() || !!(window as any).Capacitor;

    // Standalone installed PWA / TWA on Android/Windows/iOS
    const isPwaStandalone = (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches)
        || (window.navigator as any).standalone === true
        || document.referrer.includes('android-app://');

    // Android WebView wrapper
    const isAndroidApp = ua.includes('wv') || ua.includes('voteractionapp') || (ua.includes('android') && isPwaStandalone);

    return isElectron || isCapacitor || isPwaStandalone || isAndroidApp;
};

export const getAppEnvironment = (): 'WEB' | 'ELECTRON' | 'CAPACITOR' | 'PWA' => {
    if (typeof window === 'undefined') return 'WEB';
    const ua = (navigator.userAgent || '').toLowerCase();
    if (ua.includes('electron') || !!(window as any).electronAPI || !!(window as any).process?.versions?.electron) return 'ELECTRON';
    if (!!(window as any).Capacitor?.isNativePlatform?.() || !!(window as any).Capacitor) return 'CAPACITOR';
    if ((typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) || (window.navigator as any).standalone === true) return 'PWA';
    return 'WEB';
};

export const launchSocialWindow = (url: string, name: string) => {
    const env = getAppEnvironment();

    if (env === 'ELECTRON') {
        window.open(url, name, 'width=1200,height=900');
    } else if (env === 'CAPACITOR') {
        window.open(url, '_blank');
    } else {
        window.open(url, name, 'width=1200,height=900');
    }
};
