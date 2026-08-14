import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const LanguageSelector = ({ 
  visible, 
  onClose, 
  containerStyle,
  selectedLanguageStyle,
  modalStyle 
}) => {
  const { 
    currentLanguage, 
    getAvailableLanguages, 
    setLanguage, 
    translate,
    isRTL 
  } = useLocalization();
  
  const [selectedLang, setSelectedLang] = useState(currentLanguage.code);
  
  // Force get languages directly to debug
  const availableLanguages = React.useMemo(() => {
    const languages = getAvailableLanguages();
    console.log('Available languages:', languages); // Debug log
    return languages;
  }, [getAvailableLanguages]);

  React.useEffect(() => {
    console.log('LanguageSelector mounted with languages:', availableLanguages);
  }, [availableLanguages]);

  const handleLanguageSelect = useCallback(async (langCode) => {
    setSelectedLang(langCode);
    await setLanguage(langCode);
    onClose?.();
  }, [setLanguage, onClose]);

  const renderLanguageItem = useCallback(({ item }) => {
    const isSelected = selectedLang === item.code;
    
    return (
      <TouchableOpacity
        style={[
          styles.languageItem,
          isSelected && styles.selectedLanguageItem,
          isRTL && styles.languageItemRTL
        ]}
        onPress={() => handleLanguageSelect(item.code)}
        accessibilityRole="button"
        accessibilityLabel={`${translate('select')} ${item.nativeName}`}
        accessibilityState={{ selected: isSelected }}
      >
        <View style={styles.languageContent}>
          <Text style={styles.languageFlag}>{item.flag}</Text>
          <View style={styles.languageTextContainer}>
            <Text style={[
              styles.languageNativeName,
              isSelected && styles.selectedLanguageText,
              isRTL && styles.textRTL
            ]}>
              {item.nativeName}
            </Text>
            <Text style={[
              styles.languageName,
              isSelected && styles.selectedLanguageSubtext,
              isRTL && styles.textRTL
            ]}>
              {item.name}
            </Text>
          </View>
          {isSelected && (
            <View style={styles.checkmarkContainer}>
              <Text style={styles.checkmark}>✓</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }, [selectedLang, handleLanguageSelect, translate, isRTL]);

  const keyExtractor = useCallback((item) => item.code, []);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <StatusBar backgroundColor="rgba(0,0,0,0.5)" barStyle="light-content" />
      <View style={[styles.modalOverlay, modalStyle]}>
        <View style={[styles.modalContainer, containerStyle, isRTL && styles.containerRTL]}>
          {/* Header */}
          <View style={[styles.header, isRTL && styles.headerRTL]}>
            <Text style={[styles.title, isRTL && styles.textRTL]}>
              {translate('language_settings')}
            </Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={translate('common.close')}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          {/* Language List */}
          <FlatList
            data={availableLanguages}
            renderItem={renderLanguageItem}
            keyExtractor={keyExtractor}
            style={styles.languageList}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={{ paddingVertical: 8 }}
            removeClippedSubviews={false}
            initialNumToRender={availableLanguages.length}
            maxToRenderPerBatch={availableLanguages.length}
          />

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, isRTL && styles.textRTL]}>
              {translate('language')} • {currentLanguage.nativeName}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default LanguageSelector;
const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
    maxHeight: screenHeight * 0.7,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  containerRTL: {
    direction: 'rtl',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerRTL: {
    flexDirection: 'row-reverse',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'left',
  },
  textRTL: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#666666',
    fontWeight: '300',
  },
  languageList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  languageItem: {
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginVertical: 4,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: 'transparent',
    transition: 'all 0.2s ease',
  },
  languageItemRTL: {
    direction: 'rtl',
  },
  selectedLanguageItem: {
    backgroundColor: '#e3f2fd',
    borderColor: '#2196f3',
    elevation: 2,
    shadowColor: '#2196f3',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  languageContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  languageFlag: {
    fontSize: 28,
    marginRight: 16,
    width: 40,
    textAlign: 'center',
  },
  languageTextContainer: {
    flex: 1,
  },
  languageNativeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  languageName: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '400',
  },
  selectedLanguageText: {
    color: '#1976d2',
  },
  selectedLanguageSubtext: {
    color: '#1565c0',
  },
  checkmarkContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#4caf50',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  separator: {
    height: 1,
    backgroundColor: '#eeeeee',
    marginHorizontal: 16,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    backgroundColor: '#fafafa',
  },
  footerText: {
    fontSize: 12,
    color: '#888888',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});