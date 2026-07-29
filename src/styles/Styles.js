import { scale } from "react-native-size-matters";

export const color = {
  white:         'white',
  black:         '#111827',
  primary:       '#3680E1',
  dark_primary:  '#1B4F9C',
  light_primary: '#CDDFF7',
  white_primary: '#E3EFFB',
  outline:       '#C4C6D0',
  textGray:      '#939094',
  textBlack:     '#555555',

  // Status colours
  red:           '#C90202',
  light_red:     '#FEBBBB',
  green:         '#00A36C',
  light_green:   '#C9E7A4',
  yellow:        '#FFC300',
  light_yellow:  '#FFE080',
  orange:        '#FF9800',
  light_orange:  '#FFF3E0',

  // Brand extras
  purple:        '#9C27B0',
  light_purple:  '#F3E5F5',
  blue_black:    '#273469',
  darkTransparent: 'rgba(0,0,0,0.2)',

  // Aliases used by screens
  light_pink:    '#FFcfe7',
  bg:            '#F4F6FB',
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