/**
 * Broker UI tokens — professional mobile layout on existing brand primary.
 */
import {scale} from 'react-native-size-matters';
import {color} from './Styles';

export const brokerTheme = {
  bg: '#F5F7FA',
  surface: '#FFFFFF',
  border: '#E6EAF0',
  borderSoft: '#EEF1F6',
  text: '#1F2937',
  textMuted: '#6B7280',
  textSoft: '#9CA3AF',
  primary: color.primary,
  primarySoft: '#E8F1FC',
  success: '#0F9F6E',
  successSoft: '#E6F7F0',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  radius: scale(14),
  radiusSm: scale(10),
  shadow: {
    shadowColor: '#0F172A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
};

export const JOB_ROLE_OPTIONS = [
  'Housemaid',
  'Nanny',
  'Cook',
  'Elderly Care',
  'Driver',
  'Gardener',
  'Security Guard',
  'Cleaner',
];
