import React from 'react'
import FastImage from '../image/FastImage'
import { TouchableOpacity, View } from 'react-native';
import { scale } from 'react-native-size-matters';
import { color } from '../../styles/Styles';

function SocialIcon({image, onPress}) {
  return (
    <View>
      <TouchableOpacity
        style={[{backgroundColor: color.white_primary, padding: 10, borderRadius:5}]}
        onPress={onPress}>
        <FastImage image={image} width={scale(20)} height={scale(20)} />
      </TouchableOpacity>
    </View>
  );
}

export default SocialIcon