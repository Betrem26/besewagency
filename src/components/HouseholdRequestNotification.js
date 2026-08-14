import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { useLocalization } from '../Hooks/useContext/Preference';

const { width: screenWidth } = Dimensions.get('window');

const HouseholdRequestNotification = ({ 
  requests = [],
  onRequestPress,
  onViewAll,
  style,
  compact = false
}) => {
  const { translate, isRTL } = useLocalization();
  const [isExpanded, setIsExpanded] = useState(false);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  const toggleExpanded = () => {
    const newValue = isExpanded ? 0 : 1;
    setIsExpanded(!isExpanded);
    
    Animated.timing(rotateAnim, {
      toValue: newValue,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now - time) / (1000 * 60));
    
    if (diffInMinutes < 1) return translate('just_now', { defaultValue: 'Just now' });
    if (diffInMinutes < 60) return `${diffInMinutes}${translate('min_ago', { defaultValue: 'm ago' })}`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}${translate('hour_ago', { defaultValue: 'h ago' })}`;
    return `${Math.floor(diffInMinutes / 1440)}${translate('day_ago', { defaultValue: 'd ago' })}`;
  };

  const getRequestTypeIcon = (type) => {
    const icons = {
      housekeeping: '🏠',
      childcare: '👶',
      eldercare: '👴',
      cooking: '👩‍🍳',
      cleaning: '🧽',
      gardening: '🌱',
      security: '🔒',
      driver: '🚗',
      general: '💼'
    };
    return icons[type] || icons.general;
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'urgent': return '#ef4444';
      case 'high': return '#f59e0b';
      case 'medium': return '#3b82f6';
      default: return '#10b981';
    }
  };

  if (!requests || requests.length === 0) {
    return null;
  }

  const visibleRequests = isExpanded ? requests : requests.slice(0, 3);
  const hasMoreRequests = requests.length > 3;

  const rotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <Animated.View 
      style={[
        styles.container,
        { 
          transform: [{ translateY: slideAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [50, 0],
          })}],
          opacity: slideAnim,
        },
        style,
        isRTL && styles.containerRTL
      ]}
    >
      {/* Header */}
      <View style={[styles.header, isRTL && styles.headerRTL]}>
        <View style={styles.headerLeft}>
          <View style={styles.iconContainer}>
            <Text style={styles.headerIcon}>🏠</Text>
          </View>
          <View>
            <Text style={[styles.headerTitle, isRTL && styles.textRTL]}>
              {translate('household_requests')}
            </Text>
            <Text style={[styles.headerSubtitle, isRTL && styles.textRTL]}>
              {requests.length} {translate('new_requests', { defaultValue: 'new requests' })}
            </Text>
          </View>
        </View>
        
        <View style={styles.headerRight}>
          {requests.length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{requests.length}</Text>
            </View>
          )}
          
          {hasMoreRequests && (
            <TouchableOpacity 
              style={styles.expandButton}
              onPress={toggleExpanded}
            >
              <Animated.Text 
                style={[
                  styles.expandIcon, 
                  { transform: [{ rotate }] }
                ]}
              >
                ▼
              </Animated.Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Request List */}
      <View style={styles.requestList}>
        {visibleRequests.map((request, index) => (
          <TouchableOpacity
            key={request.id || index}
            style={[
              styles.requestItem,
              index === visibleRequests.length - 1 && styles.lastRequestItem,
              isRTL && styles.requestItemRTL
            ]}
            onPress={() => onRequestPress?.(request)}
            activeOpacity={0.7}
          >
            <View style={styles.requestContent}>
              <View style={styles.requestLeft}>
                <Text style={styles.requestTypeIcon}>
                  {getRequestTypeIcon(request.type)}
                </Text>
                <View style={styles.requestInfo}>
                  <Text style={[
                    styles.requestTitle, 
                    isRTL && styles.textRTL
                  ]}>
                    {request.title || translate(`job_categories.${request.type}`, { 
                      defaultValue: request.type?.replace('_', ' ') || 'Job Request' 
                    })}
                  </Text>
                  <Text style={[
                    styles.requestLocation, 
                    isRTL && styles.textRTL
                  ]}>
                    📍 {request.location || translate('location_not_specified', { defaultValue: 'Location not specified' })}
                  </Text>
                  <Text style={[
                    styles.requestBudget, 
                    isRTL && styles.textRTL
                  ]}>
                    💰 {request.budget || translate('budget_negotiable', { defaultValue: 'Budget negotiable' })}
                  </Text>
                </View>
              </View>
              
              <View style={styles.requestRight}>
                <Text style={[styles.requestTime, isRTL && styles.textRTL]}>
                  {formatTimeAgo(request.timestamp || Date.now())}
                </Text>
                
                {request.urgency && (
                  <View style={[
                    styles.urgencyBadge,
                    { backgroundColor: getUrgencyColor(request.urgency) }
                  ]}>
                    <Text style={styles.urgencyText}>
                      {translate(`urgency.${request.urgency}`, { defaultValue: request.urgency })}
                    </Text>
                  </View>
                )}
                
                <Text style={[styles.arrowIcon, { color: '#6366f1' }]}>
                  {isRTL ? '←' : '→'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* View All Button */}
      {requests.length > 0 && (
        <TouchableOpacity 
          style={[styles.viewAllButton, isRTL && styles.viewAllButtonRTL]}
          onPress={onViewAll}
        >
          <Text style={[styles.viewAllText, isRTL && styles.textRTL]}>
            {translate('view_all_requests', { defaultValue: 'View All Requests' })}
          </Text>
          <Text style={styles.viewAllIcon}>
            {isRTL ? '←' : '→'}
          </Text>
        </TouchableOpacity>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: 'hidden',
  },
  containerRTL: {
    direction: 'rtl',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerRTL: {
    flexDirection: 'row-reverse',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerIcon: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  textRTL: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  expandButton: {
    padding: 4,
  },
  expandIcon: {
    fontSize: 12,
    color: '#64748b',
  },
  requestList: {
    paddingHorizontal: 16,
  },
  requestItem: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  lastRequestItem: {
    borderBottomWidth: 0,
  },
  requestItemRTL: {
    direction: 'rtl',
  },
  requestContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requestLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  requestTypeIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  requestInfo: {
    flex: 1,
  },
  requestTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  requestLocation: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 2,
  },
  requestBudget: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '500',
  },
  requestRight: {
    alignItems: 'flex-end',
  },
  requestTime: {
    fontSize: 10,
    color: '#94a3b8',
    marginBottom: 4,
  },
  urgencyBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 4,
  },
  urgencyText: {
    fontSize: 8,
    color: '#ffffff',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  arrowIcon: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  viewAllButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  viewAllButtonRTL: {
    flexDirection: 'row-reverse',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6366f1',
    marginRight: 8,
  },
  viewAllIcon: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: 'bold',
  },
});

export default HouseholdRequestNotification;