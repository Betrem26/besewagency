import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';
import OTPVerification from './OTPVerification';
import OTPVerification from './OTPVerification';

const { width: screenWidth } = Dimensions.get('window');

const PhoneVerificationCard = ({ 
  phoneNumber,
  isVerified = false,
  onVerificationComplete,
  onSendOTP,
  style,
  theme = 'gradient',
  compact = false
}) => {
  const { translate, isRTL } = useLocalization();
  const [showOTP, setShowOTP] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const scaleAnim = new Animated.Value(1);
  const glowAnim = new Animated.Value(0);

  // Theme configurations
  const themes = {
    gradient: {
      background: ['#ff6b6b', '#ff8e8e', '#ffa8a8'],
      textColor: '#ffffff',
      subtitleColor: 'rgba(255, 255, 255, 0.9)',
      iconColor: '#ffffff',
      buttonColor: 'rgba(255, 255, 255, 0.2)',
      buttonTextColor: '#ffffff',
      shadowColor: '#ff6b6b',
    },
    modern: {
      background: ['#667eea', '#764ba2'],
      textColor: '#ffffff',
      subtitleColor: 'rgba(255, 255, 255, 0.9)',
      iconColor: '#ffffff',
      buttonColor: 'rgba(255, 255, 255, 0.2)',
      buttonTextColor: '#ffffff',
      shadowColor: '#667eea',
    },
    success: {
      background: ['#10b981', '#34d399'],
      textColor: '#ffffff',
      subtitleColor: 'rgba(255, 255, 255, 0.9)',
      iconColor: '#ffffff',
      buttonColor: 'rgba(255, 255, 255, 0.2)',
      buttonTextColor: '#ffffff',
      shadowColor: '#10b981',
    },
    minimal: {
      background: ['#f8fafc', '#f1f5f9'],
      textColor: '#1e293b',
      subtitleColor: '#64748b',
      iconColor: '#3b82f6',
      buttonColor: '#3b82f6',
      buttonTextColor: '#ffffff',
      shadowColor: '#3b82f6',
    }
  };

  const currentTheme = themes[theme];

  const handlePress = () => {
    // Haptic feedback animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.98,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    if (isVerified) return;
    
    setShowOTP(true);
  };

  const handleSendOTP = async () => {
    setIsLoading(true);
    try {
      await onSendOTP?.(phoneNumber);
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerificationComplete = async (otp) => {
    try {
      await onVerificationComplete?.(otp);
      setShowOTP(false);
      // Success animation and hide card
      Animated.timing(glowAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: false,
      }).start();
    } catch (error) {
      throw error;
    }
  };

  // Don't render if phone is already verified
  if (isVerified && !compact) {
    return null; // Hide the entire card after verification
  }

  // For compact mode, show minimal verified state
  if (isVerified && compact) {
    return (
      <Animated.View
        style={[
          styles.compactCard,
          styles.verifiedCompactCard,
          { backgroundColor: themes.success.background[0] },
          style,
          isRTL && styles.cardRTL
        ]}
      >
        <View style={[styles.compactContent, isRTL && styles.contentRTL]}>
          <View style={styles.compactIcon}>
            <Text style={styles.compactIconText}>✅</Text>
          </View>
          <View style={[styles.compactTextContainer, isRTL && styles.textContainerRTL]}>
            <Text style={[styles.compactTitle, { color: themes.success.textColor }]}>
              {translate('phone_verified', { defaultValue: 'Phone Verified' })}
            </Text>
            <Text style={[styles.compactSubtitle, { color: themes.success.subtitleColor }]}>
              {formatPhoneNumber(phoneNumber)}
            </Text>
          </View>
        </View>
      </Animated.View>
    );
  }

  const formatPhoneNumber = (phone) => {
    if (!phone) return "+251 9XX XXX XXX";
    // Format Ethiopian phone number
    const cleaned = phone.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{3})(\d{2})(\d{3})(\d{3})$/);
    if (match) {
      return `+${match[1]} ${match[2]} ${match[3]} ${match[4]}`;
    }
    return phone;
  };

  const getVerificationIcon = () => {
    if (isVerified) return "✅";
    return "📱";
  };

  const getVerificationStatus = () => {
    if (isVerified) {
      return translate('phone_verified', { defaultValue: 'Phone Verified' });
    }
    return translate('verify_phone_number', { defaultValue: 'Verify Your Phone Number' });
  };

  const getVerificationSubtitle = () => {
    if (isVerified) {
      return translate('phone_verification_complete', { 
        defaultValue: 'Your phone number has been successfully verified' 
      });
    }
    return translate('tap_to_receive_otp', { 
      defaultValue: 'Tap to receive OTP and activate your account' 
    });
  };

  if (compact) {
    return (
      <>
        <Animated.View
          style={[
            styles.compactCard,
            {
              backgroundColor: currentTheme.background[0],
              shadowColor: currentTheme.shadowColor,
              transform: [{ scale: scaleAnim }],
            },
            style,
            isRTL && styles.cardRTL
          ]}
        >
          <TouchableOpacity
            style={[styles.compactContent, isRTL && styles.contentRTL]}
            onPress={handlePress}
            disabled={isVerified || isLoading}
            activeOpacity={0.8}
          >
            <View style={styles.compactIcon}>
              <Text style={styles.compactIconText}>{getVerificationIcon()}</Text>
            </View>
            
            <View style={[styles.compactTextContainer, isRTL && styles.textContainerRTL]}>
              <Text style={[styles.compactTitle, { color: currentTheme.textColor }]}>
                {getVerificationStatus()}
              </Text>
              <Text style={[styles.compactSubtitle, { color: currentTheme.subtitleColor }]}>
                {formatPhoneNumber(phoneNumber)}
              </Text>
            </View>
            
            {!isVerified && (
              <View style={[styles.compactArrow, { backgroundColor: currentTheme.buttonColor }]}>
                <Text style={[styles.arrowText, { color: currentTheme.buttonTextColor }]}>
                  {isRTL ? '←' : '→'}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </Animated.View>

        <OTPVerification
          visible={showOTP}
          onClose={() => setShowOTP(false)}
          phoneNumber={formatPhoneNumber(phoneNumber)}
          onVerify={handleVerificationComplete}
          onResend={handleSendOTP}
          theme="modern"
        />
      </>
    );
  }

  return (
    <>
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: currentTheme.background[0],
            shadowColor: currentTheme.shadowColor,
            transform: [{ scale: scaleAnim }],
          },
          style,
          isRTL && styles.cardRTL
        ]}
      >
        <TouchableOpacity
          style={[styles.content, isRTL && styles.contentRTL]}
          onPress={handlePress}
          disabled={isVerified || isLoading}
          activeOpacity={0.9}
        >
          {/* Background Gradient Effect */}
          <View style={[styles.gradientOverlay, { 
            backgroundColor: currentTheme.background[1],
            opacity: 0.3 
          }]} />
          
          {/* Icon */}
          <View style={[styles.iconContainer, isRTL && styles.iconContainerRTL]}>
            <Text style={styles.iconEmoji}>{getVerificationIcon()}</Text>
            {!isVerified && (
              <View style={[styles.badge, { backgroundColor: currentTheme.buttonColor }]}>
                <Text style={styles.badgeText}>!</Text>
              </View>
            )}
          </View>

          {/* Content */}
          <View style={[styles.textContainer, isRTL && styles.textContainerRTL]}>
            <Text style={[styles.title, { color: currentTheme.textColor }, isRTL && styles.textRTL]}>
              {getVerificationStatus()}
            </Text>
            
            <Text style={[styles.subtitle, { color: currentTheme.subtitleColor }, isRTL && styles.textRTL]}>
              {getVerificationSubtitle()}
            </Text>
            
            <Text style={[styles.phoneText, { color: currentTheme.textColor }, isRTL && styles.textRTL]}>
              {formatPhoneNumber(phoneNumber)}
            </Text>
          </View>

          {/* Action Button */}
          {!isVerified && (
            <View style={[styles.actionButton, isRTL && styles.actionButtonRTL]}>
              <View style={[styles.button, { backgroundColor: currentTheme.buttonColor }]}>
                <Text style={[styles.buttonText, { color: currentTheme.buttonTextColor }]}>
                  {isRTL ? '←' : '→'}
                </Text>
              </View>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>

      <OTPVerification
        visible={showOTP}
        onClose={() => setShowOTP(false)}
        phoneNumber={formatPhoneNumber(phoneNumber)}
        onVerify={handleVerificationComplete}
        onResend={handleSendOTP}
        theme="modern"
      />
    </>
  );
};

export default PhoneVerificationCard;
const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    marginHorizontal: 16,
    marginVertical: 8,
    overflow: 'hidden',
    elevation: 8,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  cardRTL: {
    direction: 'rtl',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    minHeight: 100,
    position: 'relative',
  },
  contentRTL: {
    flexDirection: 'row-reverse',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 20,
  },
  iconContainer: {
    marginRight: 16,
    position: 'relative',
  },
  iconContainerRTL: {
    marginRight: 0,
    marginLeft: 16,
  },
  iconEmoji: {
    fontSize: 40,
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  textContainerRTL: {
    alignItems: 'flex-end',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 18,
    marginBottom: 6,
    opacity: 0.9,
  },
  phoneText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  textRTL: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  actionButton: {
    marginLeft: 12,
  },
  actionButtonRTL: {
    marginLeft: 0,
    marginRight: 12,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  
  // Compact styles
  compactCard: {
    borderRadius: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    overflow: 'hidden',
    elevation: 4,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  compactContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  compactIcon: {
    marginRight: 12,
  },
  compactIconText: {
    fontSize: 24,
  },
  compactTextContainer: {
    flex: 1,
  },
  compactTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  compactSubtitle: {
    fontSize: 14,
    opacity: 0.8,
  },
  compactArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  arrowText: {
    fontSize: 16,
    fontWeight: 'bold',
  },

  // Verified compact card style
  verifiedCompactCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
});