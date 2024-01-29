import React, {useContext, useState} from 'react';
import {Alert, Image, Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import Button from '../Button/Button';

function CandidateCard({showRequest, Transfer,edit, items}) {
  const {translate} = useContext(PreferenceContext);
  const [showDetails, setshowDetails] = useState(false);
  console.log({items:items});
  
  return (
    <View>
      {items && items.map((item)=>{
return (
  <View
    style={[
      {
        backgroundColor: color.white_primary,
        borderRadius: scale(15),
        padding: 10,
        marginVertical: 10,
      },
    ]}>
    <TouchableOpacity
      onPress={() => setshowDetails(!showDetails)}
      style={[
        {
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
      ]}>
      <View style={[{}]}>
        <View style={[{flexDirection: 'row'}]}>
          <Image
            style={{width: scale(50), height: scale(50)}}
            // source={require('../../assets/images/profile10.png')}
            source={items.photo}
          />
          <View style={[{paddingLeft: 10}]}>
            <Text
              style={[
                textStyles.text_regular,
                {color: color.blue_black, fontSize: scale(16)},
              ]}>
              {item.first_name} {item.last_name}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {color: color.textBlack, fontSize: scale(16)},
              ]}>
              {item.education}
            </Text>
          </View>
        </View>
        <Text
          style={[
            textStyles.text_regular,
            {color: color.textGray, textTransform: 'capitalize'},
          ]}>
          added on oct 21/2023 2:30PM
        </Text>
      </View>
      {showDetails ? (
        <View style={[{paddingRight: 10}]}>
          <FontAwesome name="angle-up" size={35} color="black" />
        </View>
      ) : (
        <View
          style={[{alignItems: 'flex-end', justifyContent: 'space-between'}]}>
          <View
            style={[
              {
                backgroundColor: 'blue',
                color: color.white,
                borderRadius: scale(40),
                width: scale(40),
                height: scale(40),
                alignItems: 'center',
                justifyContent: 'center',
              },
            ]}>
            <Text
              style={[{color: color.white, padding: 0, fontSize: scale(16)}]}>
              A
            </Text>
          </View>
          <Text
            style={[
              textStyles.text_regular,
              {
                color: color.red,
                padding: 0,
                fontSize: scale(12),
                textTransform: 'capitalize',
              },
            ]}>
            {translate('requested')}
          </Text>
        </View>
      )}
    </TouchableOpacity>
    {showDetails ? (
      <View>
        <View style={[{flexDirection: 'row', paddingVertical: 10}]}>
          <Text style={[textStyles.text_regular]}>Skills: </Text>
          <Text
            style={[textStyles.text_regular, {color: color.blue_black}]}
            numberOfLines={1}>
            {items.personal_skills}
          </Text>
        </View>
        <View style={[{flexDirection: 'row', gap: 10}]}>
          <View style={[{width: '30%'}]}>
            <Button
              borderRadius={30}
              btnBG={color.light_pink}
              label={'Transfer'}
              height={40}
              onPress={Transfer}
            />
          </View>
          <View style={[{width: '45%'}]}>
            <Button
              borderRadius={30}
              btnBG={color.light_pink}
              label={'show_request'}
              height={40}
              onPress={showRequest}
            />
          </View>
          <View style={[{width: '25%'}]}>
            <Button
              borderRadius={30}
              btnBG={'transparent'}
              label={'edit'}
              height={40}
              onPress={edit}
            />
          </View>
        </View>
      </View>
    ) : null}
  </View>
);
      })}
     
    </View>
  );
}

export default CandidateCard;
