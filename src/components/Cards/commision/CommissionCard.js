import React, { useContext } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { PreferenceContext } from '../../../Hooks/useContext/Preference';
import { color, textStyles } from '../../../styles/Styles';
import AntDesign from 'react-native-vector-icons/AntDesign';
import { scale } from 'react-native-size-matters';
import FastImage from '../../image/FastImage';

function CommissionCard({status, amount, date, reference, onPress,id,customer,image}) {
  const {translate} = useContext(PreferenceContext);
  return (
    <TouchableOpacity
      onPress={() => onPress(id)}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 5,
        },
      ]}>
      <View
        style={[
          {
            height: scale(55),
            width: scale(55),
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: 5,
          },
        ]}>
        <View style={[{flexDirection: 'row', alignItems: 'center', gap: 10}]}>
          <FastImage image={image} width={scale(45)} height={scale(45)} />
        </View>
     
      </View>
      <View
        style={[
          {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            flex: 1,
          },
        ]}>
        <View style={[{flex:1, paddingRight:20}]}>
          <Text style={[textStyles.text_Bold, {textTransform: 'capitalize'}]}>
            {customer}
          </Text>
          <Text
            style={[
              textStyles.text_Bold,
              {
                textTransform: 'capitalize',
                color: status == 'deposit' ? color.green : color.red,
                // fontSize: scale(16),
              },
            ]}>
            {translate(status)}
          </Text>
          <Text
            style={[
              textStyles.text_regular_gray,
              {textTransform: 'capitalize'},
            ]}>
            {date}
          </Text>
        </View>
        <View style={[{flexDirection: 'row', gap: 5, alignItems: 'center'}]}>
          <Text style={[textStyles.text_regular, {fontSize: scale(16)}]}>
            {amount} Br
          </Text>
          <View
            style={[
              {
                backgroundColor:
                  status == 'deposit' ? color.light_green : color.light_red,
                height: scale(20),
                width: scale(20),
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 5,
              },
            ]}>
            <AntDesign
              name={status == 'deposit' ? 'arrowdown' : 'arrowup'}
              size={15}
              color={status == 'deposit' ? color.green : color.red}
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default CommissionCard