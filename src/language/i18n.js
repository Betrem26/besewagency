import { I18n } from 'i18n-js';
import en from '../locales/en.json';
import am from '../locales/am.json';
import om from '../locales/om.json';
import ti from '../locales/ti.json';
import ar from '../locales/ar.json';
import so from '../locales/so.json';
import * as RNLocalize from 'react-native-localize';

// Configure i18n with all supported languages
const i18n = new I18n({
  en,    // English
  am,    // Amharic (አማርኛ)
  om,    // Oromo (Afaan Oromoo)
  ti,    // Tigrinya (ትግርኛ)
  ar,    // Arabic (العربية)
  so,    // Somali (Soomaali)
});

// Set fallback configurations
i18n.defaultLocale = 'en';
i18n.enableFallback = true;
i18n.missingBehaviour = 'guess';

// Detect device language with fallback
const deviceLanguage = RNLocalize.getLocales()[0]?.languageCode || 'en';
const supportedLocales = ['en', 'am', 'om', 'ti', 'ar', 'so'];

// Set initial locale
i18n.locale = supportedLocales.includes(deviceLanguage) ? deviceLanguage : 'en';

// Enhanced translation function with error handling
const translate = (key, options = {}) => {
  try {
    return i18n.t(key, options);
  } catch (error) {
    console.warn('Translation error:', error);
    return key;
  }
};

export default i18n;
export { translate };
