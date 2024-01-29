import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {createContext, useState, useEffect} from 'react';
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
    if (i18n.t(val)[0] == '[') {
      return val.replace(/_/g, ' ');
    } else {
      return i18n.t(val);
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
