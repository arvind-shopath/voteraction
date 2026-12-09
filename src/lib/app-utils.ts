export const isInstalledOrNativeApp = (): boolean => {
    if (typeof window === 'undefined') return false;

    // Query param override (e.g. ?app=true or ?app=1 or ?mode=app for testing / webview url)
    try {
        const searchParams = new URLSearchParams(window.location.search);
        const appParam = searchParams.get('app');
        const modeParam = searchParams.get('mode');
        if (appParam === 'true' || appParam === '1' || appParam === 'yes' || modeParam === 'app') {
            localStorage.setItem('va_app_mode', 'true');
            return true;
        }
        if (searchParams.get('web') === 'true' || searchParams.get('web') === '1') {
            localStorage.removeItem('va_app_mode');
            return false;
        }
        if (localStorage.getItem('va_app_mode') === 'true') {
            return true;
        }
    } catch (e) {}

    const ua = (navigator.userAgent || '').toLowerCase();

    // Electron desktop
    const isElectron = ua.includes('electron') || ua.includes('voteraction') || !!(window as any).electronAPI || !!(window as any).process?.versions?.electron;

    // Capacitor (Android / iOS native app)
    const isCapacitor = !!(window as any).Capacitor?.isNativePlatform?.() 
        || !!(window as any).Capacitor
        || !!(window as any).Android
        || !!(window as any).isNativeApp;

    // Standalone installed PWA / TWA on Android/Windows/iOS
    const isPwaStandalone = (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches)
        || (window.navigator as any).standalone === true
        || document.referrer.includes('android-app://');

    // Android WebView wrapper
    const isAndroidApp = ua.includes('wv') 
        || ua.includes('voteractionapp') 
        || (ua.includes('android') && isPwaStandalone)
        || (/android.*version\/[0-9.]+/i.test(ua) && ua.includes('chrome/'));

    return Boolean(isElectron || isCapacitor || isPwaStandalone || isAndroidApp);
};

export const getAppEnvironment = (): 'WEB' | 'ELECTRON' | 'CAPACITOR' | 'PWA' => {
    if (typeof window === 'undefined') return 'WEB';
    const ua = (navigator.userAgent || '').toLowerCase();
    if (ua.includes('electron') || !!(window as any).electronAPI || !!(window as any).process?.versions?.electron) return 'ELECTRON';
    if (!!(window as any).Capacitor?.isNativePlatform?.() || !!(window as any).Capacitor || !!(window as any).Android) return 'CAPACITOR';
    if ((typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) || (window.navigator as any).standalone === true) return 'PWA';
    try {
        if (localStorage.getItem('va_app_mode') === 'true') return 'PWA';
    } catch (e) {}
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
