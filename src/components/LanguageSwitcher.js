import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  Dimensions,
  StatusBar,
  Pressable
} from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';

const { width, height } = Dimensions.get('window');

const LanguageSwitcher = ({ 
  style, 
  buttonStyle, 
  textStyle, 
  modalStyle,
  showFlag = true,
  showNativeName = true,
  compact = false 
}) => {
  const {
    currentLanguage,
    getAvailableLanguages,
    setLanguage,
    translate,
    isInitialized
  } = useLocalization();
  
  const [modalVisible, setModalVisible] = useState(false);
  const languages = getAvailableLanguages();

  if (!isInitialized) {
    return null; // Don't render until initialized
  }

  const handleLanguageSelect = async (langCode) => {
    await setLanguage(langCode);
    setModalVisible(false);
  };

  const renderLanguageOption = ({ item }) => {
    const isSelected = item.code === currentLanguage.code;
    
    return (
      <TouchableOpacity
        style={[
          styles.languageOption,
          isSelected && styles.selectedLanguageOption
        ]}
        onPress={() => handleLanguageSelect(item.code)}
        activeOpacity={0.7}
      >
        <View style={styles.languageOptionContent}>
          <View style={styles.languageInfo}>
            {showFlag && (
              <Text style={styles.flagEmoji}>{item.flag}</Text>
            )}
            <View style={styles.languageNames}>
              <Text style={[
                styles.languageName,
                isSelected && styles.selectedLanguageName
              ]}>
                {item.name}
              </Text>
              {showNativeName && item.nativeName !== item.name && (
                <Text style={[
                  styles.nativeLanguageName,
                  isSelected && styles.selectedNativeLanguageName
                ]}>
                  {item.nativeName}
                </Text>
              )}
            </View>
          </View>
          {isSelected && (
            <View style={styles.checkMark}>
              <Text style={styles.checkMarkText}>✓</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, style]}>
      {/* Language Switcher Button */}
      <TouchableOpacity
        style={[
          compact ? styles.compactButton : styles.languageButton,
          buttonStyle
        ]}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.8}
      >
        {showFlag && !compact && (
          <Text style={styles.buttonFlag}>{currentLanguage.flag}</Text>
        )}
        <Text style={[
          compact ? styles.compactButtonText : styles.buttonText,
          textStyle
        ]}>
          {compact 
            ? currentLanguage.code?.toUpperCase() 
            : (showNativeName ? currentLanguage.nativeName : currentLanguage.name)
          }
        </Text>
        <Text style={styles.dropdownIcon}>▼</Text>
      </TouchableOpacity>

      {/* Language Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
        statusBarTranslucent={true}
      >
        <Pressable 
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
        >
          <View style={[styles.modalContent, modalStyle]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {translate('language_settings', 'Select Language')}
              </Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={languages}
              renderItem={renderLanguageOption}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              style={styles.languagesList}
            />
            
            <View style={styles.modalFooter}>
              <Text style={styles.footerText}>
                {translate('restart_app_message', 'Some changes may require app restart')}
              </Text>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    minWidth: 140,
  },
  compactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    minWidth: 60,
  },
  buttonFlag: {
    fontSize: 20,
    marginRight: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  compactButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    flex: 1,
  },
  dropdownIcon: {
    fontSize: 12,
    color: '#9CA3AF',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.7,
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#6B7280',
    fontWeight: 'bold',
  },
  languagesList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  languageOption: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },
  selectedLanguageOption: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    marginVertical: 2,
    paddingHorizontal: 16,
    borderBottomWidth: 0,
  },
  languageOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  languageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  flagEmoji: {
    fontSize: 24,
    marginRight: 16,
  },
  languageNames: {
    flex: 1,
  },
  languageName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  selectedLanguageName: {
    color: '#2563EB',
  },
  nativeLanguageName: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  selectedNativeLanguageName: {
    color: '#3B82F6',
  },
  checkMark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMarkText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default LanguageSwitcher;