import React from 'react'
import {View, Image, StyleSheet} from 'react-native';

function FastImage({image,width, height, avatar}) {

  return (
    <View>
      <Image
        style={[
          {
            width: width ? width : '100%',
            height: height ? height : '100%',
            resizeMode:avatar?'cover': 'contain',
            borderRadius: avatar ? 100 : 0,
          },
        ]}
        source={image}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  image: {
    resizeMode: 'contain',
  },
});
export default FastImage;