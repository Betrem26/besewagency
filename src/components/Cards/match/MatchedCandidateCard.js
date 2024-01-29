import React, { useContext, useState } from 'react'
import { Image, Text, TouchableOpacity, View } from 'react-native'
import { scale } from 'react-native-size-matters';
import { PreferenceContext } from '../../../Hooks/useContext/Preference';
import { color, textStyles } from '../../../styles/Styles';
import Button from '../../Button/Button';
import Feather from 'react-native-vector-icons/Feather';

function MatchedCandidateCard({navigation, matchFilter}) {
  console.log(matchFilter);
  const {translate} = useContext(PreferenceContext);
  const [expanded,setExpanded]=useState(false)
  return (
    <View style={[{paddingVertical: 10}]}>
      <TouchableOpacity
        onPress={() => setExpanded(!expanded)}
        style={[
          {
            borderWidth: matchFilter ? 1 : 0,
            padding: matchFilter ? 10 : 0,
            borderRadius: 15,
            borderColor: color.light_primary,
          },
        ]}>
        <View
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
          ]}>
          <View style={[{flexDirection: 'row', gap: 10, alignItems: 'center'}]}>
            <Image
              style={{width: scale(50), height: scale(50)}}
              source={require('../../../assets/images/profile10.png')}
            />
            <View>
              <Text style={[textStyles.text_regular]}>Abebe Abebe</Text>

              {matchFilter && expanded ? (
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate('status')}{' : '}
                  {translate('registered')}
                </Text>
              ) : (
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate('store_keeper')}
                </Text>
              )}
            </View>
          </View>
          <View
            style={[
              {
                backgroundColor: 'purple',
                width: 50,
                height: 50,
                borderRadius: 40,
                alignItems: 'center',
                justifyContent: 'center',
              },
            ]}>
            <Text style={[{color: color.white, fontSize: 20}]}>I</Text>
          </View>
        </View>

        {expanded ? (
          <View>
            <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', fontSize: 18, paddingVertical: 5},
              ]}>
              store keeper
            </Text>
            <View style={[{flexDirection: 'row', flexWrap: 'wrap'}]}>
              <Text
                style={[
                  textStyles.text_regular,
                  {textTransform: 'capitalize'},
                ]}>
                skills:{' '}
              </Text>
              <Text
                style={[
                  textStyles.text_regular,
                  {
                    color: color.primary,
                    textTransform: 'capitalize',
                    paddingEnd: 5,
                  },
                ]}>
                communication
              </Text>
              <Text
                style={[
                  textStyles.text_regular,
                  {
                    color: color.primary,
                    textTransform: 'capitalize',
                    paddingEnd: 5,
                  },
                ]}>
                adaptability
              </Text>
              <Text
                style={[
                  textStyles.text_regular,
                  {
                    color: color.primary,
                    textTransform: 'capitalize',
                    paddingEnd: 5,
                  },
                ]}>
                time managment
              </Text>
            </View>
            <Text
              style={[
                textStyles.text_regular,
                {color: color.textGray, textTransform: 'capitalize'},
              ]}>
              added on oct 21/2023 2:30
            </Text>
          </View>
        ) : null}
      </TouchableOpacity>

      {matchFilter === true ? null : (
        <View
          style={[
            {
              flexDirection: 'row',
              paddingVertical: 10,
              justifyContent: 'space-between',
            },
          ]}>
          <View style={[{width: '50%'}]}>
            <Button
              onPress={() => navigation.navigate('candidate-profile')}
              theme={'primary'}
              fontSize={scale(14)}
              height={35}
              icon={<Feather name="file-text" size={20} color={color.white} />}
              label={'generate_letter'}
            />
          </View>
          <View style={[{width: '48%'}]}>
            <Button
              theme={'primary'}
              fontSize={scale(14)}
              height={35}
              icon={<Feather name="phone" size={20} color={color.white} />}
              label={'call'}
            />
          </View>
        </View>
      )}
    </View>
  );
}

export default MatchedCandidateCard