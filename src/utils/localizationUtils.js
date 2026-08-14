import { I18n } from 'i18n-js';
import * as RNLocalize from 'react-native-localize';

/**
 * Localization utilities for advanced formatting and cultural adaptation
 */

// Ethiopian calendar months in Amharic
const ETHIOPIAN_MONTHS = [
  'መስከረም', 'ጥቅምት', 'ሕዳር', 'ታሕሳስ', 'ጥር', 'የካቲት',
  'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'
];

// Ethiopian regions for location formatting
const ETHIOPIAN_REGIONS = {
  'addis_ababa': { am: 'አዲስ አበባ', om: 'Finfinnee', en: 'Addis Ababa' },
  'oromia': { am: 'ኦሮሚያ', om: 'Oromiyaa', en: 'Oromia' },
  'amhara': { am: 'አማራ', om: 'Amaaraa', en: 'Amhara' },
  'tigray': { am: 'ትግራይ', om: 'Tigraay', en: 'Tigray' },
  'afar': { am: 'አፋር', om: 'Afar', en: 'Afar' },
  'somali': { am: 'ሶማሌ', om: 'Somaalee', en: 'Somali' },
  'benishangul_gumuz': { am: 'በንሽንጉል ጉሙዝ', om: 'Benishangul-Gumuz', en: 'Benishangul-Gumuz' },
  'snnpr': { am: 'ደቡብ ብሔሮች', om: 'Naannoo Ummatoota Kibba', en: 'Southern Nations' },
  'gambela': { am: 'ጋምቤላ', om: 'Gambellaa', en: 'Gambela' },
  'harari': { am: 'ሐረሪ', om: 'Hararii', en: 'Harari' },
  'dire_dawa': { am: 'ድሬዳዋ', om: 'Dirree Dhawaa', en: 'Dire Dawa' },
  'sidama': { am: 'ሲዳማ', om: 'Sidaama', en: 'Sidama' }
};

// Common Ethiopian industries for job categories
const ETHIOPIAN_INDUSTRIES = {
  'agriculture': { am: 'ግብርና', om: 'Qonnaa', en: 'Agriculture' },
  'manufacturing': { am: 'ማምረት', om: 'Oomishaa', en: 'Manufacturing' },
  'construction': { am: 'ኮንስትራክሽን', om: 'Ijaarsa', en: 'Construction' },
  'services': { am: 'አገልግሎት', om: 'Tajaajila', en: 'Services' },
  'healthcare': { am: 'ጤና አገልግሎት', om: 'Tajaajila Fayyaa', en: 'Healthcare' },
  'education': { am: 'ትምህርት', om: 'Barnoota', en: 'Education' },
  'finance': { am: 'ፋይናንስ', om: 'Maallaqaa', en: 'Finance' },
  'technology': { am: 'ቴክኖሎጂ', om: 'Teeknooloojii', en: 'Technology' },
  'hospitality': { am: 'እንግዳ መቀበል', om: 'Keessummaa', en: 'Hospitality' },
  'mining': { am: 'ማዕድን', om: 'Qodaa', en: 'Mining' }
};

/**
 * Format numbers according to Ethiopian/local conventions
 */
export const formatNumber = (number, locale = 'en') => {
  try {
    const options = {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    };

    switch (locale) {
      case 'am':
      case 'om':
      case 'ti':
        // Ethiopian number formatting
        return new Intl.NumberFormat('en-ET', options).format(number);
      case 'ar':
        return new Intl.NumberFormat('ar-SA', options).format(number);
      case 'so':
        return new Intl.NumberFormat('so-SO', options).format(number);
      default:
        return new Intl.NumberFormat('en-US', options).format(number);
    }
  } catch (error) {
    return number.toString();
  }
};

/**
 * Format currency with proper Ethiopian Birr or other currencies
 */
export const formatCurrency = (amount, currency = 'ETB', locale = 'en') => {
  try {
    const options = {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
    };

    switch (locale) {
      case 'am':
      case 'om':
      case 'ti':
        // Ethiopian locale with Birr
        if (currency === 'ETB') {
          return `${formatNumber(amount, locale)} ብር`;
        }
        return new Intl.NumberFormat('en-ET', options).format(amount);
      case 'ar':
        return new Intl.NumberFormat('ar-SA', options).format(amount);
      case 'so':
        return new Intl.NumberFormat('so-SO', options).format(amount);
      default:
        return new Intl.NumberFormat('en-US', options).format(amount);
    }
  } catch (error) {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

/**
 * Format dates with Ethiopian calendar awareness
 */
export const formatDate = (date, locale = 'en', options = {}) => {
  const dateObj = new Date(date);
  
  const defaultOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options
  };

  try {
    switch (locale) {
      case 'am':
        // Amharic date with Ethiopian context
        const amOptions = { ...defaultOptions, calendar: 'gregory' };
        return new Intl.DateTimeFormat('am-ET', amOptions).format(dateObj);
      case 'om':
        // Oromo date formatting
        return new Intl.DateTimeFormat('en-ET', defaultOptions).format(dateObj);
      case 'ti':
        // Tigrinya date formatting
        return new Intl.DateTimeFormat('ti-ET', defaultOptions).format(dateObj);
      case 'ar':
        return new Intl.DateTimeFormat('ar-SA', defaultOptions).format(dateObj);
      case 'so':
        return new Intl.DateTimeFormat('so-SO', defaultOptions).format(dateObj);
      default:
        return new Intl.DateTimeFormat('en-US', defaultOptions).format(dateObj);
    }
  } catch (error) {
    return dateObj.toLocaleDateString();
  }
};

/**
 * Get localized region name
 */
export const getLocalizedRegion = (regionKey, locale = 'en') => {
  const region = ETHIOPIAN_REGIONS[regionKey];
  if (!region) return regionKey;
  
  return region[locale] || region.en || regionKey;
};

/**
 * Get localized industry name
 */
export const getLocalizedIndustry = (industryKey, locale = 'en') => {
  const industry = ETHIOPIAN_INDUSTRIES[industryKey];
  if (!industry) return industryKey;
  
  return industry[locale] || industry.en || industryKey;
};

/**
 * Format phone numbers according to Ethiopian format
 */
export const formatPhoneNumber = (phoneNumber, locale = 'en') => {
  // Remove all non-digits
  const digits = phoneNumber.replace(/\D/g, '');
  
  // Ethiopian phone number formatting
  if (digits.startsWith('251')) {
    // International format: +251 XX XXX XXXX
    const formatted = digits.replace(/^251(\d{2})(\d{3})(\d{4})$/, '+251 $1 $2 $3');
    return formatted;
  } else if (digits.startsWith('0') && digits.length === 10) {
    // Local format: 0XX XXX XXXX
    const formatted = digits.replace(/^0(\d{2})(\d{3})(\d{4})$/, '0$1 $2 $3');
    return formatted;
  }
  
  return phoneNumber; // Return original if doesn't match Ethiopian format
};

/**
 * Get relative time in localized format
 */
export const getRelativeTime = (date, locale = 'en') => {
  const now = new Date();
  const targetDate = new Date(date);
  const diffInSeconds = (now - targetDate) / 1000;
  
  const timeUnits = {
    year: 365 * 24 * 60 * 60,
    month: 30 * 24 * 60 * 60,
    week: 7 * 24 * 60 * 60,
    day: 24 * 60 * 60,
    hour: 60 * 60,
    minute: 60,
    second: 1
  };

  for (const [unit, seconds] of Object.entries(timeUnits)) {
    const interval = Math.floor(diffInSeconds / seconds);
    
    if (interval >= 1) {
      try {
        const rtf = new Intl.RelativeTimeFormat(locale === 'am' ? 'am-ET' : locale, {
          numeric: 'auto'
        });
        return rtf.format(-interval, unit);
      } catch (error) {
        // Fallback for unsupported locales
        const suffix = locale === 'am' ? 'በፊት' : 'ago';
        return `${interval} ${unit}${interval > 1 ? 's' : ''} ${suffix}`;
      }
    }
  }
  
  return locale === 'am' ? 'አሁን' : 'just now';
};

/**
 * Pluralization helper for different languages
 */
export const pluralize = (count, singular, plural, locale = 'en') => {
  // Ethiopian languages generally don't have complex pluralization rules like English
  switch (locale) {
    case 'am':
    case 'om':
    case 'ti':
      // Most Ethiopian languages use the same form or simple suffix
      return count === 1 ? singular : (plural || singular);
    case 'ar':
      // Arabic has dual and plural forms
      if (count === 1) return singular;
      if (count === 2) return plural || singular; // Would need dual form
      return plural || singular;
    default:
      return count === 1 ? singular : plural;
  }
};

/**
 * Get text direction for RTL languages
 */
export const getTextDirection = (locale) => {
  const rtlLanguages = ['ar'];
  return rtlLanguages.includes(locale) ? 'rtl' : 'ltr';
};

/**
 * Get device locale preferences
 */
export const getDeviceLocales = () => {
  return RNLocalize.getLocales();
};

/**
 * Check if a locale is supported
 */
export const isSupportedLocale = (locale) => {
  const supportedLocales = ['en', 'am', 'om', 'ti', 'ar', 'so'];
  return supportedLocales.includes(locale);
};

/**
 * Get fallback locale chain
 */
export const getFallbackLocales = (primaryLocale) => {
  const fallbacks = {
    'am': ['am', 'en'],
    'om': ['om', 'am', 'en'],
    'ti': ['ti', 'am', 'en'],
    'ar': ['ar', 'en'],
    'so': ['so', 'en'],
    'en': ['en']
  };
  
  return fallbacks[primaryLocale] || ['en'];
};

/**
 * Validate translation key format
 */
export const isValidTranslationKey = (key) => {
  return typeof key === 'string' && /^[a-z][a-z0-9_]*$/i.test(key);
};

/**
 * Ethiopian calendar utilities (basic conversion)
 */
export const getEthiopianDate = (gregorianDate = new Date()) => {
  // Basic Ethiopian calendar conversion
  // This is a simplified version - a full implementation would require a proper calendar library
  const year = gregorianDate.getFullYear() - 7; // Ethiopian calendar is ~7-8 years behind
  const month = gregorianDate.getMonth();
  const day = gregorianDate.getDate();
  
  return {
    year: year,
    month: ETHIOPIAN_MONTHS[month] || ETHIOPIAN_MONTHS[0],
    day: day
  };
};

export default {
  formatNumber,
  formatCurrency,
  formatDate,
  getLocalizedRegion,
  getLocalizedIndustry,
  formatPhoneNumber,
  getRelativeTime,
  pluralize,
  getTextDirection,
  getDeviceLocales,
  isSupportedLocale,
  getFallbackLocales,
  isValidTranslationKey,
  getEthiopianDate,
  ETHIOPIAN_REGIONS,
  ETHIOPIAN_INDUSTRIES,
  ETHIOPIAN_MONTHS
};