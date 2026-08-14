import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  Alert,
  KeyboardAvoidingView,
  StatusBar,
} from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const OTPVerification = ({ 
  visible, 
  onClose, 
  phoneNumber = "+251 9XX XXX XXX",
  onVerify,
  onResend,
  otpLength = 6,
  autoFocus = true,
  containerStyle,
  theme = 'modern'
}) => {
  const { translate, isRTL } = useLocalization();
  const [otp, setOtp] = useState(new Array(otpLength).fill(''));
  const [isLoading, setIsLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  
  // Animations
  const slideAnim = useRef(new Animated.Value(screenHeight)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // OTP Input Refs
  const otpRefs = useRef(Array(otpLength).fill(0).map(() => React.createRef()));

  // Theme configurations
  const themes = {
    modern: {
      primaryColor: '#6366f1',
      secondaryColor: '#f1f5f9',
      accentColor: '#10b981',
      errorColor: '#ef4444',
      backgroundColor: '#ffffff',
      cardBackground: '#ffffff',
      textColor: '#1e293b',
      subtitleColor: '#64748b',
      borderColor: '#e2e8f0',
      shadowColor: '#000000',
    },
    gradient: {
      primaryColor: '#667eea',
      secondaryColor: '#764ba2',
      accentColor: '#f093fb',
      errorColor: '#ff6b6b',
      backgroundColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      cardBackground: '#ffffff',
      textColor: '#2d3748',
      subtitleColor: '#4a5568',
      borderColor: '#e2e8f0',
      shadowColor: '#667eea',
    },
    dark: {
      primaryColor: '#3b82f6',
      secondaryColor: '#1f2937',
      accentColor: '#10b981',
      errorColor: '#ef4444',
      backgroundColor: '#111827',
      cardBackground: '#1f2937',
      textColor: '#f9fafb',
      subtitleColor: '#9ca3af',
      borderColor: '#374151',
      shadowColor: '#000000',
    }
  };

  const currentTheme = themes[theme];

  useEffect(() => {
    if (visible) {
      showModal();
      startTimer();
    }
  }, [visible]);

  useEffect(() => {
    let interval = null;
    if (timer > 0 && !canResend) {
      interval = setInterval(() => {
        setTimer(timer => timer - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [timer, canResend]);

  const showModal = () => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const hideModal = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: screenHeight,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => onClose?.());
  };

  const startTimer = () => {
    setTimer(60);
    setCanResend(false);
  };

  const handleOtpChange = (value, index) => {
    if (isNaN(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto focus next input
    if (value && index < otpLength - 1) {
      otpRefs.current[index + 1].current?.focus();
    }

    // Auto submit when complete
    if (value && index === otpLength - 1) {
      const otpCode = newOtp.join('');
      if (otpCode.length === otpLength) {
        handleVerify(otpCode);
      }
    }
  };

  const handleKeyPress = (key, index) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1].current?.focus();
    }
  };

  const handleVerify = async (otpCode = otp.join('')) => {
    if (otpCode.length !== otpLength) {
      Alert.alert(
        translate('error'),
        translate('otp_incomplete', { defaultValue: 'Please enter complete OTP' })
      );
      return;
    }

    setIsLoading(true);
    try {
      await onVerify?.(otpCode);
      hideModal();
    } catch (error) {
      Alert.alert(
        translate('error'),
        translate('otp_invalid', { defaultValue: 'Invalid OTP. Please try again.' })
      );
      // Clear OTP on error
      setOtp(new Array(otpLength).fill(''));
      otpRefs.current[0].current?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    
    try {
      await onResend?.();
      startTimer();
      setOtp(new Array(otpLength).fill(''));
      Alert.alert(
        translate('success'),
        translate('otp_resent', { defaultValue: 'OTP sent successfully!' })
      );
    } catch (error) {
      Alert.alert(
        translate('error'),
        translate('otp_resend_failed', { defaultValue: 'Failed to resend OTP' })
      );
    }
  };

  if (!visible) return null;

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <StatusBar backgroundColor="rgba(0,0,0,0.5)" barStyle="light-content" />
      
      <Animated.View 
        style={[
          styles.overlay, 
          { opacity: fadeAnim }
        ]}
      >
        <TouchableOpacity 
          style={styles.overlayTouch} 
          activeOpacity={1} 
          onPress={hideModal}
        />
        
        <Animated.View
          style={[
            styles.modalContainer,
            {
              backgroundColor: currentTheme.cardBackground,
              shadowColor: currentTheme.shadowColor,
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim }
              ]
            },
            containerStyle,
            isRTL && styles.containerRTL
          ]}
        >
          {/* Handle Bar */}
          <View style={[styles.handleBar, { backgroundColor: currentTheme.borderColor }]} />
          
          {/* Header */}
          <View style={[styles.header, isRTL && styles.headerRTL]}>
            <View style={[styles.iconContainer, { backgroundColor: `${currentTheme.primaryColor}15` }]}>
              <Text style={[styles.iconText, { color: currentTheme.primaryColor }]}>🔐</Text>
            </View>
            
            <Text style={[styles.title, { color: currentTheme.textColor }, isRTL && styles.textRTL]}>
              {translate('verify_phone_number', { defaultValue: 'Verify Phone Number' })}
            </Text>
            
            <Text style={[styles.subtitle, { color: currentTheme.subtitleColor }, isRTL && styles.textRTL]}>
              {translate('otp_sent_to', { defaultValue: 'Enter the 6-digit code sent to' })}
            </Text>
            
            <Text style={[styles.phoneNumber, { color: currentTheme.textColor }, isRTL && styles.textRTL]}>
              {phoneNumber}
            </Text>
          </View>

          {/* OTP Input */}
          <View style={[styles.otpContainer, isRTL && styles.otpContainerRTL]}>
            <Text style={[styles.otpLabel, { color: currentTheme.textColor }, isRTL && styles.textRTL]}>
              {translate('enter_verification_code', { defaultValue: 'Enter Verification Code' })}
            </Text>
            <View style={styles.otpInputRow}>
              {otp.map((digit, index) => (
                <View key={index} style={styles.otpInputWrapper}>
                  <TextInput
                    ref={otpRefs.current[index]}
                    style={[
                      styles.otpInput,
                      {
                        borderColor: digit 
                          ? currentTheme.primaryColor 
                          : currentTheme.borderColor,
                        backgroundColor: digit 
                          ? `${currentTheme.primaryColor}05` 
                          : currentTheme.backgroundColor,
                        color: currentTheme.textColor,
                      },
                      digit && styles.otpInputFilled
                    ]}
                    value={digit}
                    onChangeText={(value) => handleOtpChange(value, index)}
                    onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                    keyboardType="numeric"
                    maxLength={1}
                    selectTextOnFocus
                    autoFocus={index === 0 && autoFocus}
                    textAlign="center"
                    editable={!isLoading}
                    placeholder="•"
                    placeholderTextColor={currentTheme.borderColor}
                  />
                  {digit && (
                    <View style={[styles.inputCheckmark, { backgroundColor: currentTheme.primaryColor }]}>
                      <Text style={styles.checkmarkText}>✓</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* Timer and Resend */}
          <View style={[styles.timerContainer, isRTL && styles.timerContainerRTL]}>
            {!canResend ? (
              <Text style={[styles.timerText, { color: currentTheme.subtitleColor }]}>
                {translate('resend_otp_in', { defaultValue: 'Resend OTP in' })} {timer}s
              </Text>
            ) : (
              <TouchableOpacity 
                onPress={handleResend}
                style={[styles.resendButton, { borderColor: currentTheme.primaryColor }]}
                disabled={isLoading}
              >
                <Text style={[styles.resendText, { color: currentTheme.primaryColor }]}>
                  {translate('resend_otp', { defaultValue: 'Resend OTP' })}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Verify Button */}
          <TouchableOpacity
            style={[
              styles.verifyButton,
              {
                backgroundColor: otp.join('').length === otpLength 
                  ? currentTheme.primaryColor 
                  : currentTheme.borderColor,
                shadowColor: currentTheme.primaryColor,
              },
              otp.join('').length === otpLength && styles.verifyButtonActive
            ]}
            onPress={() => handleVerify()}
            disabled={otp.join('').length !== otpLength || isLoading}
          >
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>●●●</Text>
              </View>
            ) : (
              <Text style={[
                styles.verifyButtonText,
                { 
                  color: otp.join('').length === otpLength 
                    ? '#ffffff' 
                    : currentTheme.subtitleColor 
                }
              ]}>
                {translate('verify_and_continue', { defaultValue: 'Verify & Continue' })}
              </Text>
            )}
          </TouchableOpacity>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: currentTheme.subtitleColor }, isRTL && styles.textRTL]}>
              {translate('otp_security_notice', { 
                defaultValue: 'Never share your OTP with anyone for security reasons' 
              })}
            </Text>
          </View>
        </Animated.View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
};

export default OTPVerification;
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  overlayTouch: {
    flex: 1,
  },
  modalContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    minHeight: screenHeight * 0.65,
    elevation: 20,
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  containerRTL: {
    direction: 'rtl',
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 24,
    opacity: 0.3,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  headerRTL: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconText: {
    fontSize: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 4,
    lineHeight: 22,
  },
  phoneNumber: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 1,
  },
  textRTL: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  otpContainer: {
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  otpContainerRTL: {
    alignItems: 'center',
  },
  otpLabel: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 0.2,
  },
  otpInputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  otpInputWrapper: {
    position: 'relative',
    marginHorizontal: 4,
  },
  otpInput: {
    width: 52,
    height: 60,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    backgroundColor: '#ffffff',
    elevation: 2,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    ...Platform.select({
      ios: {
        paddingTop: 4,
      },
    }),
  },
  otpInputFilled: {
    borderWidth: 2,
    elevation: 4,
    shadowOpacity: 0.15,
    transform: [{ scale: 1.02 }],
  },
  inputCheckmark: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  checkmarkText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  timerContainerRTL: {
    alignItems: 'center',
  },
  timerText: {
    fontSize: 14,
    fontWeight: '500',
  },
  resendButton: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  resendText: {
    fontSize: 14,
    fontWeight: '600',
  },
  verifyButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    elevation: 4,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    minHeight: 56,
  },
  verifyButtonActive: {
    shadowOpacity: 0.3,
    elevation: 6,
  },
  verifyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  footer: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
    opacity: 0.7,
  },
});