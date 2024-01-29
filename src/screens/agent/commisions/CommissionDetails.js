import React, {useState, useCallback, useContext} from 'react';
import {View, ScrollView, Dimensions, Text} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import CommissionCard from '../../../components/Cards/commision/CommissionCard';
import BottomModal from '../../../components/modal/BottomModal';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

function CommissionDetails({navigation,route}) {
      const {translate} = useContext(PreferenceContext);
      const commission = route.params.commission;
    console.log(route.params);

    const DetailData=({label, data})=>{
return (
  <View style={[{flexDirection: 'row', justifyContent: 'space-between', paddingVertical:5}]}>
    <Text style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
      {translate(label)}
    </Text>
    <Text
      style={[
        textStyles.text_regular,
        {textTransform: 'capitalize', color: color.primary},
      ]}>
      {data}
    </Text>
  </View>
);
    }
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'commission_details'} />
      <ScrollView contentContainerStyle={[{}]}>
        <View style={[{padding: 20}]}>
          {<DetailData label={'invoice'} data={commission.invoice} />}
          {<DetailData label={'date'} data={commission.date} />}
          {<DetailData label={'employee'} data={commission.employee} />}
          {<DetailData label={'employer'} data={commission.customer} />}
        </View>
        <View>
          <Text
            style={[
              textStyles.text_regular,
              {
                padding: 10,
                paddingHorizontal: 20,
                backgroundColor: color.light_primary,
                textTransform: 'capitalize',
              },
            ]}>
            {translate('job_details')}
          </Text>
          <View style={[{padding: 20}]}>
            {<DetailData label={'customer_Serviece'} data={'10 vacancies'} />}
            {<DetailData label={'duty_free_sales'} data={'8 vacancies'} />}
            {<DetailData label={'branch_manager'} data={'3 vacancies'} />}
          </View>
        </View>
        <View>
          <Text
            style={[
              textStyles.text_regular,
              {
                padding: 10,
                paddingHorizontal: 20,
                backgroundColor: color.light_primary,
                textTransform: 'capitalize',
              },
            ]}>
            {translate('payment_details')}
          </Text>
          <View style={[{padding: 20}]}>
            {<DetailData label={'total'} data={commission.amount} />}
            {<DetailData label={'service_charge'} data={'2%'} />}
            {<DetailData label={'net_total'} data={'2000 birr'} />}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export default CommissionDetails;