// frontend/js/i18n.js
// Dynamic Language Translation Engine (Bangla <-> English)

class I18nEngine {
  constructor() {
    this.currentLang = localStorage.getItem('uniride_lang') || 'en';
    this.translations = { en: {}, bn: {} };
    this.loaded = false;
  }

  async init() {
    try {
      const [enRes, bnRes] = await Promise.all([
        fetch('./i18n/en.json'),
        fetch('./i18n/bn.json')
      ]);
      this.translations.en = await enRes.json();
      this.translations.bn = await bnRes.json();
      this.loaded = true;
      this.applyTranslations();
    } catch (err) {
      console.warn('[i18n] Failed to load JSON files, using in-memory defaults:', err);
    }
  }

  setLanguage(lang) {
    if (lang !== 'en' && lang !== 'bn') return;
    this.currentLang = lang;
    localStorage.setItem('uniride_lang', lang);
    this.applyTranslations();

    // Update active state in toggle UI
    const toggleBtn = document.getElementById('langToggleBtn');
    if (toggleBtn) {
      toggleBtn.innerText = lang === 'en' ? 'বাংলা' : 'English';
      toggleBtn.setAttribute('data-current', lang);
    }

    const currentBadge = document.getElementById('currentLangBadge');
    if (currentBadge) {
      currentBadge.innerText = lang.toUpperCase();
    }

    // Dispatch global event for custom views & dynamic charts
    window.dispatchEvent(new CustomEvent('uniride_language_changed', { detail: { lang } }));
  }

  toggleLanguage() {
    this.setLanguage(this.currentLang === 'en' ? 'bn' : 'en');
  }

  t(path, fallback = '') {
    const keys = path.split('.');
    let obj = this.translations[this.currentLang] || {};
    for (const key of keys) {
      if (obj && obj[key] !== undefined) {
        obj = obj[key];
      } else {
        // Fallback to English if missing in target lang
        let enObj = this.translations.en || {};
        for (const k of keys) {
          if (enObj && enObj[k] !== undefined) {
            enObj = enObj[k];
          } else {
            return fallback || path;
          }
        }
        return enObj || fallback || path;
      }
    }
    return obj;
  }

  applyTranslations() {
    const elements = document.querySelectorAll('[data-i18n]');
    elements.forEach(el => {
      const key = el.getAttribute('data-i18n');
      const translation = this.t(key);
      if (translation && typeof translation === 'string') {
        el.innerText = translation;
      }
    });

    const placeholders = document.querySelectorAll('[data-i18n-placeholder]');
    placeholders.forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      const translation = this.t(key);
      if (translation && typeof translation === 'string') {
        el.setAttribute('placeholder', translation);
      }
    });

    const titles = document.querySelectorAll('[data-i18n-title]');
    titles.forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      const translation = this.t(key);
      if (translation && typeof translation === 'string') {
        el.setAttribute('title', translation);
      }
    });
  }
}

export const i18n = new I18nEngine();
