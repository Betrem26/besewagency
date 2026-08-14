import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';
import FloatingLanguageButton from '../components/FloatingLanguageButton';

const LocalizationDemoScreen = () => {
  const { 
    translate, 
    currentLanguage, 
    formatCurrency, 
    formatDate, 
    isRTL,
    getAvailableLanguages,
    setLanguage 
  } = useLocalization();
  
  const [selectedCategory, setSelectedCategory] = useState('navigation');

  const demoCategories = [
    'navigation',
    'common', 
    'user',
    'job',
    'financial',
    'ethiopian_context'
  ];

  const demoKeys = {
    navigation: ['home', 'jobs', 'candidates', 'settings'],
    common: ['save', 'cancel', 'loading', 'success', 'error'],
    user: ['name', 'email', 'phone', 'gender'],
    job: ['job_title', 'salary', 'experience', 'location'],
    financial: ['amount', 'payment', 'commission', 'invoice'],
    ethiopian_context: ['regions.addis_ababa', 'regions.oromia', 'industries.agriculture', 'industries.technology']
  };

  const quickLanguageSwitcher = async (langCode) => {
    try {
      await setLanguage(langCode);
      Alert.alert(
        translate('success'),
        translate('success_messages.settings_saved')
      );
    } catch (error) {
      Alert.alert(
        translate('error'),
        translate('error_messages.unknown_error')
      );
    }
  };

  const renderDemoSection = (category) => {
    const keys = demoKeys[category] || [];
    
    return (
      <View style={[styles.demoSection, isRTL && styles.sectionRTL]}>
        <Text style={[styles.sectionTitle, isRTL && styles.textRTL]}>
          {category.toUpperCase()}
        </Text>
        {keys.map((key, index) => {
          const fullKey = category === 'ethiopian_context' ? key : `${category}.${key}`;
          const translatedText = translate(fullKey);
          
          return (
            <View key={index} style={[styles.translationRow, isRTL && styles.rowRTL]}>
              <Text style={[styles.keyText, isRTL && styles.textRTL]}>
                {key}:
              </Text>
              <Text style={[styles.translationText, isRTL && styles.textRTL]}>
                {translatedText}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, isRTL && styles.containerRTL]}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      
      {/* Header */}
      <View style={[styles.header, isRTL && styles.headerRTL]}>
        <Text style={[styles.title, isRTL && styles.textRTL]}>
          {translate('language_settings')} - {translate('demo', { defaultValue: 'Demo' })}
        </Text>
        <Text style={[styles.subtitle, isRTL && styles.textRTL]}>
          {translate('current_language', { defaultValue: 'Current' })}: {currentLanguage.nativeName}
        </Text>
      </View>

      {/* Quick Language Switcher */}
      <View style={styles.quickSwitcher}>
        <Text style={[styles.sectionTitle, isRTL && styles.textRTL]}>
          {translate('quick_switch', { defaultValue: 'Quick Switch' })}
        </Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.languageButtonsContainer}
        >
          {getAvailableLanguages().map((lang) => (
            <TouchableOpacity
              key={lang.code}
              style={[
                styles.languageButton,
                currentLanguage.code === lang.code && styles.activeLanguageButton
              ]}
              onPress={() => quickLanguageSwitcher(lang.code)}
            >
              <Text style={styles.languageFlag}>{lang.flag}</Text>
              <Text style={[
                styles.languageButtonText,
                currentLanguage.code === lang.code && styles.activeLanguageButtonText
              ]}>
                {lang.nativeName}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Format Examples */}
      <View style={[styles.formatSection, isRTL && styles.sectionRTL]}>
        <Text style={[styles.sectionTitle, isRTL && styles.textRTL]}>
          {translate('formatting_examples', { defaultValue: 'Formatting Examples' })}
        </Text>
        <Text style={[styles.formatExample, isRTL && styles.textRTL]}>
          {translate('currency')}: {formatCurrency(15000, 'ETB')}
        </Text>
        <Text style={[styles.formatExample, isRTL && styles.textRTL]}>
          {translate('date')}: {formatDate(new Date())}
        </Text>
        <Text style={[styles.formatExample, isRTL && styles.textRTL]}>
          RTL Layout: {isRTL ? translate('yes') : translate('no')}
        </Text>
      </View>

      {/* Category Selector */}
      <View style={styles.categorySelector}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
        >
          {demoCategories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryButton,
                selectedCategory === category && styles.activeCategoryButton
              ]}
              onPress={() => setSelectedCategory(category)}
            >
              <Text style={[
                styles.categoryButtonText,
                selectedCategory === category && styles.activeCategoryButtonText
              ]}>
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Demo Content */}
      <ScrollView style={styles.demoContent} showsVerticalScrollIndicator={false}>
        {renderDemoSection(selectedCategory)}
      </ScrollView>

      {/* Floating Language Button */}
      <FloatingLanguageButton
        position="bottom-left"
        theme="accent"
        size="large"
      />
    </SafeAreaView>
  );
};

export default LocalizationDemoScreen;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  containerRTL: {
    direction: 'rtl',
  },
  header: {
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerRTL: {
    alignItems: 'flex-end',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    fontWeight: '500',
  },
  textRTL: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  quickSwitcher: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  languageButtonsContainer: {
    marginTop: 12,
  },
  languageButton: {
    flexDirection: 'column',
    alignItems: 'center',
    padding: 12,
    marginRight: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    minWidth: 80,
  },
  activeLanguageButton: {
    backgroundColor: '#e3f2fd',
    borderColor: '#2196f3',
  },
  languageFlag: {
    fontSize: 24,
    marginBottom: 4,
  },
  languageButtonText: {
    fontSize: 12,
    color: '#666666',
    fontWeight: '500',
    textAlign: 'center',
  },
  activeLanguageButtonText: {
    color: '#1976d2',
    fontWeight: '600',
  },
  formatSection: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginTop: 8,
  },
  sectionRTL: {
    alignItems: 'flex-end',
  },
  formatExample: {
    fontSize: 14,
    color: '#555555',
    marginTop: 8,
    padding: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
  },
  categorySelector: {
    backgroundColor: '#ffffff',
    padding: 16,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  activeCategoryButton: {
    backgroundColor: '#2196f3',
    borderColor: '#2196f3',
  },
  categoryButtonText: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  activeCategoryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  demoContent: {
    flex: 1,
    padding: 16,
  },
  demoSection: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  translationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  rowRTL: {
    flexDirection: 'row-reverse',
  },
  keyText: {
    fontSize: 14,
    color: '#666666',
    fontWeight: '500',
    flex: 1,
  },
  translationText: {
    fontSize: 14,
    color: '#333333',
    fontWeight: '600',
    flex: 2,
    textAlign: 'right',
  },
});