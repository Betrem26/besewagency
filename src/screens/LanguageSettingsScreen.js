import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Switch,
  StatusBar,
} from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';
import LanguageSwitcher from '../components/LanguageSwitcher';

const LanguageSettingsScreen = ({ navigation }) => {
  const {
    translate,
    currentLanguage,
    getAvailableLanguages,
    setLanguage,
    formatDate,
    formatCurrency,
    isRTL
  } = useLocalization();

  const [autoDetect, setAutoDetect] = useState(false);
  const [showTranslationKeys, setShowTranslationKeys] = useState(false);

  const languages = getAvailableLanguages();

  const handleLanguageChange = async (langCode) => {
    Alert.alert(
      translate('confirm_language_change', 'Confirm Language Change'),
      translate('language_change_message', `Switch to ${languages.find(l => l.code === langCode)?.name}?`),
      [
        {
          text: translate('cancel', 'Cancel'),
          style: 'cancel',
        },
        {
          text: translate('confirm', 'Confirm'),
          onPress: async () => {
            await setLanguage(langCode);
            // Optional: Show success message
            Alert.alert(
              translate('success', 'Success'),
              translate('language_changed_successfully', 'Language changed successfully!')
            );
          },
        },
      ]
    );
  };

  const SettingsSection = ({ title, children }) => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>
        {children}
      </View>
    </View>
  );

  const SettingsItem = ({ 
    title, 
    subtitle, 
    rightComponent, 
    onPress, 
    showArrow = true 
  }) => (
    <TouchableOpacity
      style={styles.settingsItem}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={!onPress}
    >
      <View style={styles.settingsItemLeft}>
        <Text style={styles.settingsItemTitle}>{title}</Text>
        {subtitle && (
          <Text style={styles.settingsItemSubtitle}>{subtitle}</Text>
        )}
      </View>
      <View style={styles.settingsItemRight}>
        {rightComponent}
        {showArrow && onPress && (
          <Text style={[styles.arrow, isRTL && styles.arrowRTL]}>
            {isRTL ? '◀' : '▶'}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );

  const LanguageOption = ({ language, isSelected, onPress }) => (
    <TouchableOpacity
      style={[
        styles.languageOption,
        isSelected && styles.selectedLanguageOption
      ]}
      onPress={() => onPress(language.code)}
      activeOpacity={0.7}
    >
      <View style={styles.languageOptionLeft}>
        <Text style={styles.languageFlag}>{language.flag}</Text>
        <View style={styles.languageNames}>
          <Text style={[
            styles.languageName,
            isSelected && styles.selectedLanguageName
          ]}>
            {language.name}
          </Text>
          <Text style={[
            styles.nativeLanguageName,
            isSelected && styles.selectedNativeLanguageName
          ]}>
            {language.nativeName}
          </Text>
        </View>
      </View>
      {isSelected && (
        <View style={styles.selectedIndicator}>
          <Text style={styles.selectedIndicatorText}>✓</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar 
        barStyle="dark-content" 
        backgroundColor="#fff" 
        translucent={false}
      />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>
            {isRTL ? '→' : '←'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {translate('language_settings', 'Language Settings')}
        </Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Current Language Display */}
        <View style={styles.currentLanguageCard}>
          <Text style={styles.currentLanguageLabel}>
            {translate('current_language', 'Current Language')}
          </Text>
          <View style={styles.currentLanguageInfo}>
            <Text style={styles.currentLanguageFlag}>
              {currentLanguage.flag}
            </Text>
            <View>
              <Text style={styles.currentLanguageName}>
                {currentLanguage.name}
              </Text>
              <Text style={styles.currentLanguageNative}>
                {currentLanguage.nativeName}
              </Text>
            </View>
          </View>
        </View>

        {/* Language Selection */}
        <SettingsSection title={translate('available_languages', 'Available Languages')}>
          {languages.map((language) => (
            <LanguageOption
              key={language.code}
              language={language}
              isSelected={language.code === currentLanguage.code}
              onPress={handleLanguageChange}
            />
          ))}
        </SettingsSection>

        {/* Language Preferences */}
        <SettingsSection title={translate('preferences', 'Preferences')}>
          <SettingsItem
            title={translate('auto_detect_language', 'Auto-detect Language')}
            subtitle={translate('auto_detect_subtitle', 'Use device language setting')}
            rightComponent={
              <Switch
                value={autoDetect}
                onValueChange={setAutoDetect}
                trackColor={{ false: '#E5E7EB', true: '#3B82F6' }}
                thumbColor={autoDetect ? '#fff' : '#fff'}
              />
            }
            showArrow={false}
          />
          
          <SettingsItem
            title={translate('show_translation_keys', 'Developer Mode')}
            subtitle={translate('show_keys_subtitle', 'Show translation keys for debugging')}
            rightComponent={
              <Switch
                value={showTranslationKeys}
                onValueChange={setShowTranslationKeys}
                trackColor={{ false: '#E5E7EB', true: '#3B82F6' }}
                thumbColor={showTranslationKeys ? '#fff' : '#fff'}
              />
            }
            showArrow={false}
          />
        </SettingsSection>

        {/* Language Preview */}
        <SettingsSection title={translate('preview', 'Preview')}>
          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>
              {translate('sample_text', 'Sample Text:')}
            </Text>
            <Text style={styles.previewText}>
              {translate('wellcome_message', 'Simplify your job placement and manage your candidates')}
            </Text>
            <Text style={styles.previewDate}>
              {translate('date', 'Date')}: {formatDate(new Date())}
            </Text>
            <Text style={styles.previewCurrency}>
              {translate('amount', 'Amount')}: {formatCurrency(1500.75)}
            </Text>
          </View>
        </SettingsSection>

        {/* Help & Information */}
        <SettingsSection title={translate('help', 'Help')}>
          <SettingsItem
            title={translate('translation_help', 'Translation Help')}
            subtitle={translate('translation_help_subtitle', 'Learn about supported languages')}
            onPress={() => {
              Alert.alert(
                translate('supported_languages', 'Supported Languages'),
                translate('supported_languages_info', 'This app supports 6 languages with full Ethiopian context.')
              );
            }}
          />
          
          <SettingsItem
            title={translate('report_translation_issue', 'Report Translation Issue')}
            subtitle={translate('report_issue_subtitle', 'Help us improve translations')}
            onPress={() => {
              Alert.alert(
                translate('report_issue', 'Report Issue'),
                translate('report_issue_message', 'Please contact support for translation issues.')
              );
            }}
          />
        </SettingsSection>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={styles.appInfoText}>
            {translate('app_name', 'Besew Agency')} v1.0.0
          </Text>
          <Text style={styles.appInfoSubtext}>
            {translate('language_support_info', 'Supporting Ethiopian multilingual workforce')}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 20,
    color: '#374151',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  headerRight: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  currentLanguageCard: {
    margin: 20,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  currentLanguageLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  currentLanguageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currentLanguageFlag: {
    fontSize: 32,
    marginRight: 16,
  },
  currentLanguageName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  currentLanguageNative: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 2,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 12,
    marginHorizontal: 20,
  },
  sectionContent: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingsItemLeft: {
    flex: 1,
  },
  settingsItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  settingsItemSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  settingsItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  arrow: {
    fontSize: 14,
    color: '#9CA3AF',
    marginLeft: 8,
  },
  arrowRTL: {
    marginLeft: 0,
    marginRight: 8,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  selectedLanguageOption: {
    backgroundColor: '#EFF6FF',
  },
  languageOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  languageFlag: {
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
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIndicatorText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  previewCard: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    margin: 16,
    borderRadius: 8,
  },
  previewLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  previewText: {
    fontSize: 16,
    color: '#111827',
    marginBottom: 8,
  },
  previewDate: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  previewCurrency: {
    fontSize: 14,
    color: '#6B7280',
  },
  appInfo: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  appInfoText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  appInfoSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 4,
  },
});

export default LanguageSettingsScreen;