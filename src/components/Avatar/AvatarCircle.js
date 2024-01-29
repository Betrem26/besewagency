import {View, Text, TouchableOpacity} from 'react-native';
import React from 'react';
import FastImage from 'react-native-fast-image';
import {color} from '../../styles/Styles';

const AvatarCircle = ({source, size, borderColor, borderSize, onPress}) => {
  return (
    <TouchableOpacity //User Avatar
      style={{
        width: size,
        height: size,
        borderRadius: 50,
        overflow: 'hidden',
     
      
      }}
      onPress={onPress}>
      <FastImage
        source={source}
        style={{width: '100%', height: '100%'}}
        resizeMode="cover"
      />
    </TouchableOpacity>
  );
};

export default AvatarCircle;
