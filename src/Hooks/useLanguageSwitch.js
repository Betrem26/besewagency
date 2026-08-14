import { useState, useCallback, useEffect } from 'react';
import { I18nManager, Alert } from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';
import * as RNRestart from 'react-native-restart'; // You'll need to install this

/**
 * Enhanced hook for language switching with RTL support and app restart capabilities
 */
export const useLanguageSwitch = () => {
  const { 
    currentLanguage, 
    getAvailableLanguages, 
    setLanguage, 
    translate,
    isRTL 
  } = useLocalization();

  const [isChangingLanguage, setIsChangingLanguage] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  // Check if RTL restart is needed
  const needsRestart = useCallback((newLanguageCode) => {
    const availableLanguages = getAvailableLanguages();
    const newLanguage = availableLanguages.find(lang => lang.code === newLanguageCode);
    
    if (!newLanguage) return false;
    
    const currentIsRTL = I18nManager.isRTL;
    const newIsRTL = newLanguage.rtl || false;
    
    return currentIsRTL !== newIsRTL;
  }, [getAvailableLanguages]);

  // Switch language with optional restart
  const switchLanguage = useCallback(async (languageCode, forceRestart = false) => {
    if (isChangingLanguage) return;
    
    setIsChangingLanguage(true);
    
    try {
      const shouldRestart = forceRestart || needsRestart(languageCode);
      
      if (shouldRestart) {
        // Show confirmation dialog for RTL change
        Alert.alert(
          translate('common.confirm'),
          translate('language_change_restart_required', {
            defaultValue: 'The app will restart to apply the new language settings. Continue?'
          }),
          [
            {
              text: translate('common.cancel'),
              style: 'cancel',
              onPress: () => setIsChangingLanguage(false)
            },
            {
              text: translate('common.confirm'),
              onPress: async () => {
                await setLanguage(languageCode);
                
                // Update RTL settings
                const availableLanguages = getAvailableLanguages();
                const newLanguage = availableLanguages.find(lang => lang.code === languageCode);
                
                if (newLanguage?.rtl) {
                  I18nManager.allowRTL(true);
                  I18nManager.forceRTL(true);
                } else {
                  I18nManager.allowRTL(false);
                  I18nManager.forceRTL(false);
                }
                
                // Restart the app if RNRestart is available
                if (RNRestart && RNRestart.Restart) {
                  RNRestart.Restart();
                } else {
                  // Fallback: show message to manually restart
                  Alert.alert(
                    translate('common.info'),
                    translate('please_restart_app_manually', {
                      defaultValue: 'Please restart the app manually to see the changes.'
                    })
                  );
                }
              }
            }
          ]
        );
      } else {
        // Simple language change without restart
        await setLanguage(languageCode);
        setIsChangingLanguage(false);
      }
    } catch (error) {
      console.error('Error switching language:', error);
      Alert.alert(
        translate('common.error'),
        translate('error_messages.unknown_error')
      );
      setIsChangingLanguage(false);
    }
  }, [isChangingLanguage, needsRestart, setLanguage, translate, getAvailableLanguages]);

  // Quick language switcher for common languages
  const switchToLanguage = useCallback({
    english: () => switchLanguage('en'),
    amharic: () => switchLanguage('am'),
    oromo: () => switchLanguage('om'),
    tigrinya: () => switchLanguage('ti'),
    arabic: () => switchLanguage('ar'),
    somali: () => switchLanguage('so'),
  }, [switchLanguage]);

  // Get language display info
  const getLanguageDisplayInfo = useCallback((languageCode) => {
    const availableLanguages = getAvailableLanguages();
    return availableLanguages.find(lang => lang.code === languageCode) || null;
  }, [getAvailableLanguages]);

  // Format language name for display
  const formatLanguageName = useCallback((languageCode, includeNative = true) => {
    const langInfo = getLanguageDisplayInfo(languageCode);
    if (!langInfo) return languageCode;
    
    if (includeNative && langInfo.nativeName !== langInfo.name) {
      return `${langInfo.nativeName} (${langInfo.name})`;
    }
    
    return langInfo.nativeName || langInfo.name;
  }, [getLanguageDisplayInfo]);

  // Auto-detect and suggest language based on device locale
  const suggestLanguageFromDevice = useCallback(() => {
    const deviceLocales = require('react-native-localize').getLocales();
    const availableLanguages = getAvailableLanguages();
    
    for (const locale of deviceLocales) {
      const matchedLanguage = availableLanguages.find(
        lang => lang.code === locale.languageCode
      );
      if (matchedLanguage) {
        return matchedLanguage;
      }
    }
    
    return null;
  }, [getAvailableLanguages]);

  return {
    // State
    currentLanguage,
    isRTL,
    isChangingLanguage,
    showLanguageModal,
    setShowLanguageModal,
    
    // Functions
    switchLanguage,
    switchToLanguage,
    getAvailableLanguages,
    getLanguageDisplayInfo,
    formatLanguageName,
    suggestLanguageFromDevice,
    needsRestart,
    
    // Utilities
    translate,
  };
};

export default useLanguageSwitch;