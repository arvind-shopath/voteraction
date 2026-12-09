// Language persistence & live synchronization helper
export type AppLanguage = 'hi' | 'en';

export const getActiveLanguage = (): AppLanguage => {
  if (typeof window !== 'undefined') {
    const val = localStorage.getItem('app_lang') || localStorage.getItem('va_lang');
    if (val === 'en' || val === 'hi') return val;
  }
  return 'hi';
};

export const setActiveLanguage = (lang: AppLanguage) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('app_lang', lang);
    localStorage.setItem('va_lang', lang);
    window.dispatchEvent(new Event('app_language_change'));
  }
};
