import React, {useContext, useState} from 'react';
import {ScrollView, Text, View} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import {color, textStyles} from '../../../../styles/Styles';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import MatchedCandidateCard from '../../../../components/Cards/match/MatchedCandidateCard';
import Button from '../../../../components/Button/Button';
import { scale } from 'react-native-size-matters';

function FilteredCandidates({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [candidateFilter, setcandidateFilter] = useState('');
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'filtered_candidates'} />
      <View
        style={[
          {
            backgroundColor: color.white,
            flex: 1,
            padding: 20,
            paddingVertical: 10,
          },
        ]}>
        <ScrollView style={[{flex: 1}]} showsVerticalScrollIndicator={false}>
          <View
            style={[
              {
                backgroundColor: color.white_primary,
                padding: 10,
                borderRadius: 15,
                marginVertical: 5,
              },
            ]}>
            <View
              style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
              <View>
                <Text style={[textStyles.text_regular, {fontSize: scale(18)}]}>
                  Abebe Abebe
                </Text>
                <Text style={[textStyles.text_regular, {}]}>sales</Text>
              </View>
              <View
                style={[
                  {
                    backgroundColor: 'purple',
                    width: 40,
                    height: 40,
                    borderRadius: 40,
                    justifyContent: 'center',
                    alignItems: 'center',
                  },
                ]}>
                <Text
                  style={[
                    textStyles.text_regular,
                    {color: color.white, fontSize: 20},
                  ]}>
                  I
                </Text>
              </View>
            </View>
            <View
              style={[
                {
                  backgroundColor: '#FFF2CA',
                  alignItems: 'flex-start',
                  flexDirection: 'row',
                  justifyContent: 'flex-start',
                  width: 'auto',
                  paddingVertical: 5,
                  paddingHorizontal: 20,
                  borderRadius: 15,
                  marginVertical: 10,
                },
              ]}>
              <Text style={[textStyles.text_regular, {}]}>
                {translate('interview_result')}: 4/10
              </Text>
            </View>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize', fontSize: scale(12)},
              ]}>
              added on oct 20/2023 2:30PM
            </Text>
          </View>

          <View
            style={[
              {
                backgroundColor: color.white_primary,
                padding: 10,
                borderRadius: 15,
                marginVertical: 5,
              },
            ]}>
            <View
              style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
              <View>
                <Text style={[textStyles.text_regular, {fontSize: scale(18)}]}>
                  Abebe Abebe
                </Text>
                <Text style={[textStyles.text_regular, {}]}>sales</Text>
              </View>
              <View
                style={[
                  {
                    backgroundColor: 'purple',
                    width: 40,
                    height: 40,
                    borderRadius: 40,
                    justifyContent: 'center',
                    alignItems: 'center',
                  },
                ]}>
                <Text
                  style={[
                    textStyles.text_regular,
                    {color: color.white, fontSize: 20},
                  ]}>
                  I
                </Text>
              </View>
            </View>
            <View
              style={[
                {
                  backgroundColor: '#FFF2CA',
                  alignItems: 'flex-start',
                  flexDirection: 'row',
                  justifyContent: 'flex-start',
                  width: 'auto',
                  paddingVertical: 5,
                  paddingHorizontal: 20,
                  borderRadius: 15,
                  marginVertical: 10,
                },
              ]}>
              <Text style={[textStyles.text_regular, {}]}>
                {translate('interview_result')}: 4/10
              </Text>
            </View>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize', fontSize: scale(12)},
              ]}>
              added on oct 20/2023 2:30PM
            </Text>
          </View>

          <View
            style={[
              {
                backgroundColor: color.white_primary,
                padding: 10,
                borderRadius: 15,
                marginVertical: 5,
              },
            ]}>
            <View
              style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
              <View>
                <Text style={[textStyles.text_regular, {fontSize: scale(18)}]}>
                  Abebe Abebe
                </Text>
                <Text style={[textStyles.text_regular, {}]}>sales</Text>
              </View>
              <View
                style={[
                  {
                    backgroundColor: 'purple',
                    width: 40,
                    height: 40,
                    borderRadius: 40,
                    justifyContent: 'center',
                    alignItems: 'center',
                  },
                ]}>
                <Text
                  style={[
                    textStyles.text_regular,
                    {color: color.white, fontSize: 20},
                  ]}>
                  I
                </Text>
              </View>
            </View>
            <View
              style={[
                {
                  backgroundColor: '#FFF2CA',
                  alignItems: 'flex-start',
                  flexDirection: 'row',
                  justifyContent: 'flex-start',
                  width: 'auto',
                  paddingVertical: 5,
                  paddingHorizontal: 20,
                  borderRadius: 15,
                  marginVertical: 10,
                },
              ]}>
              <Text style={[textStyles.text_regular, {}]}>
                {translate('interview_result')}: 4/10
              </Text>
            </View>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize', fontSize: scale(12)},
              ]}>
              added on oct 20/2023 2:30PM
            </Text>
          </View>
        </ScrollView>
        <View style={[{flexDirection:"row", justifyContent:"space-between"}]}>
          <View style={[{width: '48%'}]}>
            <Button
              label={'finish'}
              theme={'secondary'}
              onPress={() => {
                navigation.navigate('filtred-candidates');
              }}
            />
          </View>
          <View style={[{width: '48%'}]}>
            <Button
              label={'match_KSA'}
              theme={'primary'}
              onPress={() => {
                navigation.navigate('match-ksa');
              }}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

export default FilteredCandidates;
