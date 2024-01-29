import React, { useContext } from 'react';
import {View, Image, ImageBackground, Text, Dimensions} from 'react-native';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import { color, textStyles } from '../../styles/Styles';

function IntroScreen({data}) {

    const {translate}=useContext(PreferenceContext)
  return (
    <View style={[{backgroundColor: color.light_primary}]}>
      <View style={[{width: '100%', padding: 20}]}>
        <Image
          style={{
            width: '100%',
            height: Dimensions.get('window').height / 2,
            resizeMode: 'contain',
          }}
          source={data.image}
        />
        <View style={[{paddingVertical: 20}]}>
          <Text
            style={[
              textStyles.heading_blue,
              {textTransform: 'capitalize', textAlign: 'center'},
            ]}>
            {translate(data.title)}
          </Text>
          <Text style={[textStyles.text_regular, {textAlign: 'center'}]}>
            {translate(data.text)}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default IntroScreen;
