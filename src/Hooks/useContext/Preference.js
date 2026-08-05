import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {createContext, useState, useEffect, useContext} from 'react';
import i18n from '../../language/i18n';



export const PreferenceContext = createContext();

export const PreferenceProvider = ({children}) => {
  const [language, setLanguage] = useState(
    JSON.stringify({name: 'English', code: 'en'})
  );
  // console.log(JSON.parse(language).code);
 
   i18n.locale =   JSON.parse(language).code;
  //  i18n.locale = 'en'
  const translate = val => {
    try {
      const result = i18n.t(val);
      // i18n-js returns object if key is a nested object, or [missing...] string
      if (typeof result === 'string') {
        if (result.startsWith('[missing')) return val.replace(/_/g, ' ');
        return result;
      }
      return val.replace(/_/g, ' ');
    } catch {
      return val.replace(/_/g, ' ');
    }
  };

  const fetchLang = async () => {
    let language = await AsyncStorage.getItem('language');

    if (language) {
      setLanguage(language);
    }
  };
  useEffect(() => {
    // SetLanguage(JSON.stringify({name: 'English', code: 'en'}));
    // SetLanguage('en');

    fetchLang();
  }, []);

  const SetLanguage = async lang => {
    setLanguage(lang);
    await AsyncStorage.setItem('language', lang);
  };

  return (
    <PreferenceContext.Provider
      value={{
        SetLanguage,
        language,
        translate,
      }}>
      {children}
    </PreferenceContext.Provider>
  );
};

// Convenience hook for components expecting a `useLocalization` hook
export const useLocalization = () => {
  const ctx = useContext(PreferenceContext);
  if (!ctx) return {translate: v => v.replace(/_/g, ' '), language: JSON.stringify({name: 'English', code: 'en'}), SetLanguage: async () => {}};
  return {
    translate: ctx.translate,
    language: ctx.language,
    SetLanguage: ctx.SetLanguage,
  };
};
