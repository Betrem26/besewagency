/**
 * Household design system — Besew household surfaces
 * Primary blue brand · Nunito titles · Kanit body
 */
import {StyleSheet} from 'react-native';
import {scale} from 'react-native-size-matters';
import {color} from './Styles';

export const hh = {
  bg: '#EEF2F8',
  bgDeep: '#E2EAF6',
  card: '#FFFFFF',
  cardMuted: '#F7F9FC',

  primary: color.primary, // #3680E1
  primaryDeep: '#1B4F9C',
  primaryMid: '#2A6FD0',
  primarySoft: '#E8F1FC',
  primaryWash: '#D4E5F9',

  ink: '#0B1220',
  inkSoft: '#2C3A4F',
  muted: '#6B7A90',
  faint: '#9AA8BC',
  line: '#E4EAF3',
  lineSoft: '#F0F4FA',

  success: '#0E9F6E',
  successSoft: '#E6F8F1',
  warning: '#D97706',
  warningSoft: '#FFF6E8',
  danger: '#C62828',
  dangerSoft: '#FDECEC',
  accent: '#3D5AFE',
  accentSoft: '#EEF0FF',

  rSm: 12,
  rMd: 16,
  rLg: 20,
  rXl: 28,
  rPill: 999,

  pad: 18,
  gap: 12,

  headerGradient: ['#1B4F9C', '#3680E1', '#4B8FE8'],
  ctaGradient: ['#2A6FD0', '#3680E1'],
};

export const hhShadow = {
  soft: {
    shadowColor: '#0B1F3A',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  card: {
    shadowColor: '#0B1F3A',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  glow: {
    shadowColor: '#3680E1',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 6,
  },
};

export const hhStyles = StyleSheet.create({
  root: {flex: 1, backgroundColor: hh.bg},
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: hh.bg,
    padding: 24,
  },
  header: {
    paddingTop: 52,
    paddingBottom: 26,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  hBack: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(19),
    color: '#fff',
    letterSpacing: 0.2,
  },
  hSub: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
  },
  card: {
    backgroundColor: hh.card,
    borderRadius: hh.rLg,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(226,234,243,0.9)',
    ...hhShadow.card,
  },
  section: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(16),
    color: hh.ink,
    marginBottom: 12,
    letterSpacing: 0.2,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  link: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: hh.primary,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: hh.primary,
    borderRadius: hh.rMd,
    paddingVertical: 15,
    paddingHorizontal: 20,
    ...hhShadow.glow,
  },
  primaryText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(15),
    color: '#fff',
  },
  scroll: {padding: 18, paddingBottom: 48},
});
