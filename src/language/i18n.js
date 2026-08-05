import {I18n} from 'i18n-js';
import en from '../locales/en.json';
import am from '../locales/am.json';
import ar from '../locales/ar.json';
import om from '../locales/om.json';
import so from '../locales/so.json';
import ti from '../locales/ti.json';
import * as RNLocalize from 'react-native-localize';

const i18n = new I18n({
  en,
  am,
  ar,
  om,
  so,
  ti,
});

i18n.defaultLocale = 'en';
i18n.enableFallback = true; // always fall back to English if key missing

// Use device locale if supported, otherwise default to English
const supportedLocales = ['en', 'am', 'ar', 'om', 'so', 'ti'];
const deviceLocale = RNLocalize.getLocales()[0]?.languageCode || 'en';
i18n.locale = supportedLocales.includes(deviceLocale) ? deviceLocale : 'en';

export default i18n;
