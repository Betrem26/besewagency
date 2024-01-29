import { scale } from "react-native-size-matters";

export const color = {
  white: 'white',
  primary: '#3680E1',
  light_primary: '#CDDFF7',
  white_primary: '#e3effb',
  light_pink: '#ffcfe7',
  outline: '#C4C6D0',
  textGray: '#939094',
  textBlack: '#555555',
  red: '#C90202',
  light_red: '#FEBBBB',

  green: '#00A36C',
  light_green: '#C9E7A4',

  yellow: '#FFC300',
  light_yellow:"#FFE080",
  blue_black: '#273469',
  darkTransparent: 'rgba(0,0,0,0.2)',
  yellow: '#ffa64d',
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