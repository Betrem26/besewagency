import React, { useContext } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import FastImage from '../../image/FastImage'
import { scale } from 'react-native-size-matters';
import { color, textStyles } from '../../../styles/Styles';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { PreferenceContext } from '../../../Hooks/useContext/Preference';

function CompanyCard({address,status,vacancies,image, company, onPress}) {
  const {translate} =useContext(PreferenceContext)
  return (
    <TouchableOpacity onPress={onPress}
      style={[
        {
          flex: 1,
          backgroundColor: color.white,
          padding: 20,
          borderBottomWidth: 1,
          borderBottomColor: color.light_primary,
        },
      ]}>
      <View style={[{flexDirection: 'row', alignItems: 'center', gap: 20}]}>
        <FastImage
          image={{uri:image}}
          width={scale(80)}
          height={scale(60)}
        />
        <Text style={[textStyles.text_Bold, {flex: 1, fontSize: scale(16), textTransform:'capitalize'}]}>
          {company}
        </Text>
      </View>
      <View
        style={[
          {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flex: 1,
          },
        ]}>
        <View style={[{gap: 10, flex: 1}]}>
          <View style={[{flexDirection: 'row', gap: 10, flex: 1}]}>
            <FontAwesome5
              name="map-marker-alt"
              size={20}
              color={color.light_primary}
            />
            <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', flex: 1.3, fontSize:scale(12)},
              ]}>
              {address}
            </Text>
          </View>
          <View style={[{flexDirection: 'row', gap: 10}]}>
            <FontAwesome
              name="suitcase"
              size={scale(16)}
              color={color.light_primary}
            />
            <Text
              style={[textStyles.text_regular, {textTransform: 'capitalize', fontSize:scale(12)}]}>
              {vacancies} {translate('vacancies')}
            </Text>
          </View>
        </View>

        <Text
          style={[
            textStyles.text_regular,
            {
              textTransform: 'capitalize',
              color: color.green,
              backgroundColor: color.light_green,
              padding: 5,
              paddingHorizontal: 10,
              borderRadius: 10,
              flex: 0.7,
              textAlign: 'center',
              // fontSize:scale(14)
            },
          ]}>
          {translate(status)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default CompanyCard