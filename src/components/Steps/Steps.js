import React, { useContext } from 'react'
import { Dimensions, Text, View } from 'react-native'
import { color, textStyles } from '../../styles/Styles'
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import { scale } from 'react-native-size-matters';

function Steps({data, selected}) {

  const {translate} = useContext(PreferenceContext);
  width = Dimensions.get('window').width;
  return (
    <View style={[{}]}>
      <View
        style={[
          {
            borderWidth: 1,
            width: width - 40 - width / 4,
            marginBottom: -20,
            marginLeft: width / 8,
          },
        ]}></View>
      <View
        style={[
          {flexDirection: 'row', justifyContent: 'space-between', gap: 2},
        ]}>
        {data &&
          data.map((item, index) => {
            return (
              <View key={index} style={[{alignItems: 'center'}]}>
                <View
                  style={[
                    {
                      width: 40,
                      height: 40,
                      backgroundColor:
                        index <= selected ? color.yellow : color.outline,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 20,
                    },
                  ]}>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {color: 'black', fontSize: 18},
                    ]}>
                    {item.step}
                  </Text>
                </View>
                <Text
                  style={[
                    textStyles.text_regular,
                    {
                      color:
                        index <= selected ? color.blue_black : color.textGray,
                      fontSize: 18,
                      width: (Dimensions.get('window').width - 40) / 4,

                      textAlign: 'center',
                      fontSize: scale(12),
                      textTransform: 'capitalize',
                    },
                  ]}>
                  {translate(item.name)}
                </Text>
              </View>
            );
          })}
      </View>
    </View>
  );
}

export default Steps