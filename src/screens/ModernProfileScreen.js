import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Animated,
  Alert,
} from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';
import PhoneVerificationCard from '../components/PhoneVerificationCard';
import FloatingLanguageButton from '../components/FloatingLanguageButton';

const ModernProfileScreen = ({ navigation, route }) => {
  const { translate, isRTL, currentLanguage } = useLocalization();
  const [userProfile, setUserProfile] = useState({
    name: 'Broker Joseph',
    initials: 'BJ',
    phoneNumber: '+251912345678',
    isPhoneVerified: false,
    placements: 0,
    rating: 0,
    commission: '10%',
    accountType: 'broker',
    verificationStatus: 'pending',
  });
  
  const [isRefreshing, setIsRefreshing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleSendOTP = async (phoneNumber) => {
    // Simulate API call
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        console.log('OTP sent to:', phoneNumber);
        resolve();
      }, 1000);
    });
  };

  const handleVerificationComplete = async (otp) => {
    // Simulate OTP verification
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (otp === '123456') {
          setUserProfile(prev => ({ ...prev, isPhoneVerified: true }));
          Alert.alert(
            translate('success'),
            translate('phone_verification_successful', {
              defaultValue: 'Phone number verified successfully!'
            })
          );
          resolve();
        } else {
          reject(new Error('Invalid OTP'));
        }
      }, 1500);
    });
  };

  const StatCard = ({ icon, value, label, color = '#6366f1' }) => (
    <Animated.View 
      style={[
        styles.statCard, 
        { shadowColor: color },
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
      ]}
    >
      <View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
        <Text style={[styles.statIcon, { color }]}>{icon}</Text>
      </View>
      <Text style={[styles.statValue, isRTL && styles.textRTL]}>{value}</Text>
      <Text style={[styles.statLabel, isRTL && styles.textRTL]}>{label}</Text>
    </Animated.View>
  );

  const ActionCard = ({ icon, title, subtitle, onPress, color = '#3b82f6' }) => (
    <TouchableOpacity 
      style={[styles.actionCard, { borderLeftColor: color }]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.actionContent, isRTL && styles.actionContentRTL]}>
        <View style={[styles.actionIcon, { backgroundColor: `${color}15` }]}>
          <Text style={[styles.actionIconText, { color }]}>{icon}</Text>
        </View>
        <View style={[styles.actionTextContainer, isRTL && styles.actionTextRTL]}>
          <Text style={[styles.actionTitle, isRTL && styles.textRTL]}>{title}</Text>
          <Text style={[styles.actionSubtitle, isRTL && styles.textRTL]}>{subtitle}</Text>
        </View>
        <Text style={[styles.actionArrow, { color }]}>{isRTL ? '←' : '→'}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6366f1" />
      
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshing={isRefreshing}
        onRefresh={() => {
          setIsRefreshing(true);
          setTimeout(() => setIsRefreshing(false), 1000);
        }}
      >
        {/* Header Section */}
        <View style={styles.header}>
          <View style={[styles.headerContent, isRTL && styles.headerContentRTL]}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Text style={styles.backButtonText}>{isRTL ? '→' : '←'}</Text>
            </TouchableOpacity>
            
            <Text style={[styles.headerTitle, isRTL && styles.textRTL]}>
              {translate('my_profile')}
            </Text>
            
            <TouchableOpacity style={styles.editButton}>
              <Text style={styles.editButtonText}>✏️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile Card */}
        <Animated.View 
          style={[
            styles.profileCard,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
          ]}
        >
          <View style={[styles.profileContent, isRTL && styles.profileContentRTL]}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{userProfile.initials}</Text>
              </View>
              <View style={[
                styles.verificationBadge,
                { backgroundColor: userProfile.isPhoneVerified ? '#10b981' : '#f59e0b' }
              ]}>
                <Text style={styles.badgeIcon}>
                  {userProfile.isPhoneVerified ? '✓' : '⏱'}
                </Text>
              </View>
            </View>
            
            <View style={[styles.profileInfo, isRTL && styles.profileInfoRTL]}>
              <Text style={[styles.profileName, isRTL && styles.textRTL]}>
                {userProfile.name}
              </Text>
              <View style={[styles.statusBadge, isRTL && styles.statusBadgeRTL]}>
                <Text style={styles.statusText}>
                  {translate(userProfile.verificationStatus === 'pending' 
                    ? 'pending_verification' 
                    : 'verified'
                  )}
                </Text>
              </View>
            </View>
          </View>

          {/* Stats Row */}
          <View style={[styles.statsContainer, isRTL && styles.statsContainerRTL]}>
            <StatCard 
              icon="📋" 
              value={userProfile.placements.toString()} 
              label={translate('navigation.candidates')}
              color="#6366f1"
            />
            <StatCard 
              icon="⭐" 
              value="—" 
              label={translate('rating', { defaultValue: 'Rating' })}
              color="#f59e0b"
            />
            <StatCard 
              icon="💰" 
              value={userProfile.commission} 
              label={translate('commission')}
              color="#10b981"
            />
          </View>
        </Animated.View>

        {/* Phone Verification Section - Only show if not verified */}
        {!userProfile.isPhoneVerified && (
          <Animated.View 
            style={[
              styles.sectionContainer,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
            ]}
          >
            <Text style={[styles.sectionTitle, isRTL && styles.textRTL]}>
              {translate('account_security', { defaultValue: 'Account Security' })}
            </Text>
            
            <PhoneVerificationCard
              phoneNumber={userProfile.phoneNumber}
              isVerified={userProfile.isPhoneVerified}
              onVerificationComplete={handleVerificationComplete}
              onSendOTP={handleSendOTP}
              theme="gradient"
            />
          </Animated.View>
        )}

        {/* Show verification success message if recently verified */}
        {userProfile.isPhoneVerified && (
          <Animated.View 
            style={[
              styles.sectionContainer,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
            ]}
          >
            <View style={styles.successCard}>
              <Text style={styles.successIcon}>✅</Text>
              <Text style={[styles.successTitle, isRTL && styles.textRTL]}>
                {translate('phone_verification_complete')}
              </Text>
              <Text style={[styles.successSubtitle, isRTL && styles.textRTL]}>
                {translate('account_fully_verified', { 
                  defaultValue: 'Your account has been fully verified and activated' 
                })}
              </Text>
            </View>
          </Animated.View>
        )}

        {/* Quick Actions */}
        <Animated.View 
          style={[
            styles.sectionContainer,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
          ]}
        >
          <Text style={[styles.sectionTitle, isRTL && styles.textRTL]}>
            {translate('quick_actions', { defaultValue: 'Quick Actions' })}
          </Text>
          
          <ActionCard
            icon="⚙️"
            title={translate('settings')}
            subtitle={translate('manage_account_settings', { defaultValue: 'Manage your account preferences' })}
            onPress={() => navigation.navigate('Settings')}
            color="#6366f1"
          />
          
          <ActionCard
            icon="💼"
            title={translate('manage_employees')}
            subtitle={translate('view_employee_list', { defaultValue: 'View and manage your employees' })}
            onPress={() => navigation.navigate('Employees')}
            color="#10b981"
          />
          
          <ActionCard
            icon="📊"
            title={translate('reports')}
            subtitle={translate('view_analytics', { defaultValue: 'View your performance analytics' })}
            onPress={() => navigation.navigate('Reports')}
            color="#f59e0b"
          />
        </Animated.View>

        {/* Language Demo Card */}
        <Animated.View 
          style={[
            styles.sectionContainer,
            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
          ]}
        >
          <Text style={[styles.sectionTitle, isRTL && styles.textRTL]}>
            {translate('language_settings')}
          </Text>
          
          <ActionCard
            icon="🌍"
            title={translate('current_language', { defaultValue: 'Current Language' })}
            subtitle={`${currentLanguage.nativeName} - ${translate('tap_to_change', { defaultValue: 'Tap to change' })}`}
            onPress={() => navigation.navigate('LocalizationDemo')}
            color="#8b5cf6"
          />
        </Animated.View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Floating Language Button */}
      <FloatingLanguageButton
        position="bottom-right"
        theme="primary"
        size="medium"
      />
    </SafeAreaView>
  );
};

export default ModernProfileScreen;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: '#6366f1',
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  headerContentRTL: {
    flexDirection: 'row-reverse',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButtonText: {
    fontSize: 16,
  },
  textRTL: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  
  // Profile Card
  profileCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: -8,
    borderRadius: 16,
    padding: 16,
    elevation: 6,
    shadowColor: '#6366f1',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileContentRTL: {
    flexDirection: 'row-reverse',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#a855f7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
  },
  verificationBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  badgeIcon: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  profileInfo: {
    flex: 1,
  },
  profileInfoRTL: {
    alignItems: 'flex-end',
    marginRight: 16,
    marginLeft: 0,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  statusBadge: {
    backgroundColor: '#fbbf24',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  statusBadgeRTL: {
    alignSelf: 'flex-end',
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  
  // Stats Container
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsContainerRTL: {
    flexDirection: 'row-reverse',
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 4,
    alignItems: 'center',
    elevation: 2,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statIcon: {
    fontSize: 20,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    fontWeight: '500',
  },
  
  // Sections
  sectionContainer: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginHorizontal: 20,
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  
  // Action Cards
  actionCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  actionContentRTL: {
    flexDirection: 'row-reverse',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionIconText: {
    fontSize: 20,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionTextRTL: {
    alignItems: 'flex-end',
    marginRight: 16,
    marginLeft: 0,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 18,
  },
  actionArrow: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  
  bottomSpacer: {
    height: 100,
  },

  // Success card styles
  successCard: {
    backgroundColor: '#10b981',
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#10b981',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  successIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  successTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  successSubtitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});