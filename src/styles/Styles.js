import { scale } from "react-native-size-matters";

/**
 * Design system — matches besewonline.com household web platform
 *
 * Web primary gradient: #1E2A5E → #3730A3 (deep indigo)
 * Web accent button:    #3B5BDB (bright blue)
 * Web background:       #F1F5F9 (light blue-gray)
 */
export const color = {
  white:         '#FFFFFF',

  // Primary — deep indigo (matches web header gradient end)
  primary:       '#3730A3',
  primary_mid:   '#4F46E5',   // mid indigo for gradients
  primary_light: '#6D5FFA',   // lighter indigo for gradient end
  primary_dark:  '#1E2A5E',   // darker indigo for deep gradients
  // Slightly lighter for hover/active states
  light_primary: '#EEF2FF',   // very light indigo tint (was white_primary)
  white_primary: '#EEF2FF',

  // Header gradient — used in broker dashboard banner etc.
  headerGradientStart: '#1E2A5E',
  headerGradientEnd:   '#3730A3',

  // Accent — bright blue (web CTA buttons)
  accent:        '#3B5BDB',

  // Backgrounds
  background:    '#F1F5F9',   // page background
  surface:       '#FFFFFF',   // card surface

  // Borders
  border:        '#E2E8F0',
  outline:       '#CBD5E1',

  // Text
  textBlack:     '#0F172A',
  textGray:      '#64748B',
  textLight:     '#94A3B8',

  // Status colors — matches web badges
  green:         '#16A34A',   // active / success
  light_green:   '#DCFCE7',
  yellow:        '#D97706',   // pending / warning (amber)
  light_yellow:  '#FEF3C7',
  red:           '#DC2626',
  light_red:     '#FEE2E2',
  blue:          '#2563EB',
  light_blue:    '#DBEAFE',

  // Legacy aliases (keep so existing code doesn't break)
  light_pink:    '#FCE7F3',
  blue_black:    '#1E2A5E',
  darkTransparent: 'rgba(0,0,0,0.2)',
};

export const textStyles = {
  heading_main: {
    fontFamily: 'JosefinSans-Bold',
    fontSize: scale(60),
  },
  heading_blue: {
    fontFamily: 'JosefinSans-Bold',
    fontSize: scale(24),
    color: color.primary,
  },
  text_regular: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(14),
    color: color.textBlack,
  },
  text_regular_gray: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(14),
    color: color.textGray,
  },
  text_Bold: {
    fontFamily: 'Nunito-Bold',
    fontSize: 16,
    color: color.textBlack,
  },
};
