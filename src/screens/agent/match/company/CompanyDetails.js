import React, { useContext } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, View} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';

import { PreferenceContext } from '../../../../Hooks/useContext/Preference';
import FastImage from '../../../../components/image/FastImage';
import { color, textStyles } from '../../../../styles/Styles';
import AntDesign from 'react-native-vector-icons/AntDesign';
import CompanyDetailCard from '../../../../components/Cards/CompanyDetailCard';


function CompanyDetails() {
    const {translate}=useContext(PreferenceContext)
    const width=Dimensions.get('window').width

    const company={
        company_rating:"4.5",
        city:"addis ababa",
        region:'addis ababa'
    }
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'company_details'} />
      <ScrollView style={[{paddingHorizontal: 20}]}>
        <View
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            },
          ]}>
          <FastImage
            image={require('../../../../assets/images/AirlinesLogo.png')}
            width={(width - 100) / 2}
            height={(width - 100) / 2}
          />
          <View style={[{width: (width - 40) / 4, alignItems: 'center'}]}>
            <Text style={[{}]}>20</Text>
            <Text
              style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
              {translate('new_jobs')}
            </Text>
          </View>
          <View style={[{width: width / 4, alignItems: 'center'}]}>
            <Text style={[{}]}>20</Text>
            <Text
              style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
              {translate('expired_jobs')}
            </Text>
          </View>
        </View>
        <View style={[{flexDirection: 'row', gap: 5}]}>
          <Text style={[textStyles.text_Bold, {}]}>Ethiopian Airlines</Text>
          <AntDesign name="checkcircle" size={20} color="green" />
        </View>

        <View>
          <View
            style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize'},
              ]}>
              company rating
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', color: 'green'},
              ]}>
              {company.company_rating}
            </Text>
          </View>
          <View
            style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize'},
              ]}>
              city
            </Text>
            <Text
              style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
              {company.city}
            </Text>
          </View>
          <View
            style={[{flexDirection: 'row', justifyContent: 'space-between'}]}>
            <Text
              style={[
                textStyles.text_regular_gray,
                {textTransform: 'capitalize'},
              ]}>
              region
            </Text>
            <Text
              style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
              {company.region}
            </Text>
          </View>
        </View>
        <Text
          style={[
            textStyles.text_regular,
            {backgroundColor: color.white_primary, padding: 5, fontSize: 20},
          ]}>
          Jobs
        </Text>
    
          <CompanyDetailCard />
    
      </ScrollView>
    </View>
  );
}
const styles=StyleSheet.create({

})
export default CompanyDetails;
