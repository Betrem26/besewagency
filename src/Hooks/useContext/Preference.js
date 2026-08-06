import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {createContext, useState, useEffect, useContext} from 'react';
import i18n from '../../language/i18n';
import * as RNLocalize from 'react-native-localize';

// Language configuration with flags and RTL support
const SUPPORTED_LANGUAGES = {
  en: { 
    name: 'English', 
    nativeName: 'English',
    flag: '🇺🇸', 
    rtl: false 
  },
  am: { 
    name: 'Amharic', 
    nativeName: 'አማርኛ',
    flag: '🇪🇹', 
    rtl: false 
  },
  om: { 
    name: 'Oromo', 
    nativeName: 'Afaan Oromoo',
    flag: '🇪🇹', 
    rtl: false 
  },
  ti: { 
    name: 'Tigrinya', 
    nativeName: 'ትግርኛ',
    flag: '🇪🇹', 
    rtl: false 
  },
  ar: { 
    name: 'Arabic', 
    nativeName: 'العربية',
    flag: '🇸🇦', 
    rtl: true 
  },
  so: { 
    name: 'Somali', 
    nativeName: 'Soomaali',
    flag: '🇸🇴', 
    rtl: false 
  }
};

export const PreferenceContext = createContext();

export const PreferenceProvider = ({children}) => {
  const [language, setLanguage] = useState(
    JSON.stringify({name: 'English', code: 'en'})
  );
  const [isRTL, setIsRTL] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  // locale drives re-renders when language changes — critical for translations to update
  const [locale, setLocale] = useState('en');

  // Get current language info
  const getCurrentLanguage = () => {
    try {
      return JSON.parse(language);
    } catch {
      return {name: 'English', code: 'en'};
    }
  };

  // Set i18n locale and RTL direction
  const updateLocale = (langCode) => {
    i18n.locale = langCode;
    const langInfo = SUPPORTED_LANGUAGES[langCode];
    setIsRTL(langInfo?.rtl || false);
    setLocale(langCode); // triggers re-render of all consumers
  };

  // Enhanced translation function with fallbacks
  const translate = (key, options = {}) => {
    try {
      let translation = i18n.t(key, options);
      
      // Check if translation is missing (returns key wrapped in brackets)
      if (translation.startsWith('[') && translation.endsWith(']')) {
        // Fallback to key formatted as readable text
        return key.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim();
      }
      
      return translation;
    } catch (error) {
      console.warn('Translation error for key:', key, error);
      return key.replace(/_/g, ' ');
    }
  };

  // Get translation with pluralization support
  const translatePlural = (key, count = 1, options = {}) => {
    return translate(key, { count, ...options });
  };

  // Format currency based on locale
  const formatCurrency = (amount, currency = 'ETB') => {
    const currentLang = getCurrentLanguage();
    try {
      return new Intl.NumberFormat(currentLang.code === 'am' ? 'am-ET' : 'en-ET', {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 2
      }).format(amount);
    } catch {
      return `${currency} ${amount.toFixed(2)}`;
    }
  };

  // Format date based on locale
  const formatDate = (date, options = {}) => {
    const currentLang = getCurrentLanguage();
    try {
      return new Intl.DateTimeFormat(currentLang.code === 'am' ? 'am-ET' : 'en-ET', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        ...options
      }).format(new Date(date));
    } catch {
      return new Date(date).toLocaleDateString();
    }
  };

  // Fetch saved language from storage
  const fetchLanguage = async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem('besew_language');
      
      if (savedLanguage) {
        const parsed = JSON.parse(savedLanguage);
        setLanguage(savedLanguage);
        updateLocale(parsed.code);
      } else {
        // Auto-detect device language
        const deviceLocales = RNLocalize.getLocales();
        const deviceLang = deviceLocales[0]?.languageCode || 'en';
        
        if (SUPPORTED_LANGUAGES[deviceLang]) {
          const langInfo = SUPPORTED_LANGUAGES[deviceLang];
          const langString = JSON.stringify({
            name: langInfo.name,
            code: deviceLang,
            nativeName: langInfo.nativeName,
            flag: langInfo.flag
          });
          setLanguage(langString);
          updateLocale(deviceLang);
        }
      }
    } catch (error) {
      console.warn('Error fetching language:', error);
    } finally {
      setIsInitialized(true);
    }
  };

  useEffect(() => {
    fetchLanguage();
  }, []);

  useEffect(() => {
    if (isInitialized) {
      const currentLang = getCurrentLanguage();
      updateLocale(currentLang.code);
    }
  }, [language, isInitialized]);

  // Set language with persistence
  const setLanguagePreference = async (langCode) => {
    try {
      const langInfo = SUPPORTED_LANGUAGES[langCode];
      
      if (!langInfo) {
        console.warn('Unsupported language:', langCode);
        return;
      }

      const langString = JSON.stringify({
        name: langInfo.name,
        code: langCode,
        nativeName: langInfo.nativeName,
        flag: langInfo.flag
      });

      setLanguage(langString);
      await AsyncStorage.setItem('besew_language', langString);
      updateLocale(langCode);
    } catch (error) {
      console.error('Error setting language:', error);
    }
  };

  // Get available languages
  const getAvailableLanguages = () => {
    return Object.entries(SUPPORTED_LANGUAGES).map(([code, info]) => ({
      code,
      ...info
    }));
  };

  const contextValue = {
    // Language state
    language,
    currentLanguage: getCurrentLanguage(),
    isRTL,
    isInitialized,
    locale, // exposes locale so consumers re-render when language switches
    
    // Language management
    setLanguage: setLanguagePreference,
    getAvailableLanguages,
    
    // Translation functions
    translate,
    t: translate,
    translatePlural,
    tp: translatePlural,
    
    // Formatting functions
    formatCurrency,
    formatDate,
    
    // Utility
    getSupportedLanguages: () => SUPPORTED_LANGUAGES
  };

  return (
    <PreferenceContext.Provider value={contextValue}>
      {children}
    </PreferenceContext.Provider>
  );
};

// Custom hook for using localization
export const useLocalization = () => {
  const context = useContext(PreferenceContext);
  if (!context) {
    throw new Error('useLocalization must be used within PreferenceProvider');
  }
  return context;
};
