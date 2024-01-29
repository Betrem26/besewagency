import React, {useContext} from 'react';
import {Dimensions, ScrollView, StyleSheet, Text, View} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';

import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import FastImage from '../../../../components/image/FastImage';
import {color, textStyles} from '../../../../styles/Styles';
import AntDesign from 'react-native-vector-icons/AntDesign';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import SimpleLineIcons from 'react-native-vector-icons/SimpleLineIcons';
import CompanyDetailCard from '../../../../components/Cards/CompanyDetailCard';
import Button from '../../../../components/Button/Button';
import { scale } from 'react-native-size-matters';
import MatchedCandidateCard from '../../../../components/Cards/match/MatchedCandidateCard';

function MatchDetails({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const width = Dimensions.get('window').width;

  const company = {
    company_rating: '4.5',
    city: 'addis ababa',
    region: 'addis ababa',
  };
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'company_details'} />
      <ScrollView style={[{paddingHorizontal: 20}]}>
        <View
          style={[
            {
              borderWidth: 1,
              padding: 10,
              borderColor: color.light_primary,
              borderRadius: 10,
              marginTop: 10,
            },
          ]}>
          <View
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                //   justifyContent: 'space-between',
              },
            ]}>
            <FastImage
              image={require('../../../../assets/images/AirlinesLogo.png')}
              width={(width - 100) / 4}
              height={(width - 100) / 4}
            />
            <View style={[{}]}>
              <View style={[{flexDirection: 'row', gap: 5}]}>
                <Text style={[textStyles.text_Bold, {color: color.primary}]}>
                  Ethiopian Airlines
                </Text>
                <AntDesign name="checkcircle" size={20} color="green" />
              </View>
              <Text
                style={[
                  textStyles.text_regular,
                  {textTransform: 'capitalize', color: color.primary},
                ]}>
                {translate('store_keeper')}
              </Text>
            </View>
          </View>

          <View>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize'},
              ]}>
              {translate('contact')}
            </Text>
            <View
              style={[
                {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                },
              ]}>
              <View
                style={[{flexDirection: 'row', gap: 5, alignItems: 'center'}]}>
                <FontAwesome
                  name="map-marker"
                  size={20}
                  color={color.primary}
                />
                <Text style={[textStyles.text_regular, {color: color.primary}]}>
                  Bole, Addis Ababa
                </Text>
              </View>
              <View
                style={[{flexDirection: 'row', gap: 5, alignItems: 'center'}]}>
                <SimpleLineIcons name="phone" size={18} color={color.primary} />
                <Text style={[textStyles.text_regular, {color: color.primary}]}>
                  +251 965 52 44 66
                </Text>
              </View>
            </View>
            <View
              style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
              <Text
                style={[
                  textStyles.text_regular,
                  {textTransform: 'capitalize'},
                ]}>
                10 {translate('vacancies')}
              </Text>
              <Text
                style={[
                  textStyles.text_regular,
                  {textTransform: 'capitalize'},
                ]}>
                {translate('matched')}: 3
              </Text>
              <Text
                style={[
                  textStyles.text_regular,
                  {textTransform: 'capitalize'},
                ]}>
                {translate('date_matched')}: 3
              </Text>
            </View>
            <View style={[{width: scale(150), paddingVertical: 10}]}>
              <Button
                theme={'primary'}
                fontSize={14}
                height={40}
                icon={
                  <FontAwesome name="map-o" size={20} color={color.white} />
                }
                label={'show_on_map'}
              />
            </View>
          </View>
        </View>
        <View>
          <Text
            style={[
              textStyles.text_regular,
              {textTransform: 'capitalize', color: color.primary, fontSize: 18},
            ]}>
            candidates
          </Text>
          <MatchedCandidateCard navigation={navigation} />
          <MatchedCandidateCard navigation={navigation} />
          <MatchedCandidateCard navigation={navigation} />
          <MatchedCandidateCard navigation={navigation} />
        </View>
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({});
export default MatchDetails;
