import React, { useContext } from 'react';
import {Image, ScrollView, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {scale} from 'react-native-size-matters';
import { PreferenceContext } from '../../Hooks/useContext/Preference';

function JobTable({JobDetail, navigation, filter}) {
const {translate}=useContext(PreferenceContext)

  return (
    <ScrollView
      horizontal={true}
      contentContainerStyle={[{flexDirection: 'column'}]}>
      <View
        style={[{flexDirection: 'row', backgroundColor: color.light_primary}]}>
        <Text style={[styles.col]}>{translate('job_title')}</Text>
        {/* <Text style={[styles.col]}>{translate('company')}</Text> */}
        {/* <Text style={[styles.col]}>{currency}</Text> */}

        {/* <Text style={[styles.col]}>{description}</Text> */}
        <Text style={[styles.col]}>
          {translate('experience')} ({translate('year')})
        </Text>
        {/* {<Text style={[styles.col]}>{translate('isInterviewd')}</Text>} */}
        {<Text style={[styles.col]}>{translate('location')}</Text>}
        {
          <Text style={[styles.col]}>
            {translate('salary')} ({translate('br')})
          </Text>
        }
        <Text style={[styles.col]}>{translate('deadline')}</Text>
        {/* <Text style={[styles.col]}>{location}</Text> */}
        {/* <Text style={[styles.col]}>{payment_type}</Text> */}
        {/* <Text style={[styles.col]}>{posted}</Text> */}
        {/* <Text style={[styles.col]}>{salary}</Text> */}
        {/* <Text style={[styles.col]}>{time}</Text> */}
        {/* <Text style={[styles.col]}>{vacancies}</Text> */}
        {/* <Text style={[styles.col]}>{verified}</Text> */}
      </View>

      {/* {JobDetail &&
        JobDetail.map(item => {
          return <Text></Text>;
        })} */}
      {JobDetail &&
        JobDetail.map((item, index) => {
          const {
            company,
            currency,
            deadline,
            description,
            experience,
            isInterviewd,
            job_title,
            location,
            payment_type,
            posted,
            salary,
            time,
            vacancies,
            verified,
            min_experience,
            max_experience,
            job_location,
            working_location,
            min_salary,
            max_salary,
          } = item;
          return (
            <View>
              <View style={[{flexDirection: 'row'}]} key={index}>
                <Text style={[styles.col]}>{job_title}</Text>
                {/* <Text style={[styles.col]}>{company}</Text> */}
                {/* <Text style={[styles.col]}>{currency}</Text> */}

                {/* <Text style={[styles.col]}>{description}</Text> */}
                <Text style={[styles.col]}>
                  {min_experience}
                  {max_experience ? ' - ' + max_experience : ''}
                </Text>
                {/* {isInterviewd && isInterviewd != '' ? (
                  <Text style={[styles.col]}>{isInterviewd}</Text>
                ) : null} */}

                <Text style={[styles.col]}>{working_location}</Text>
                {/* <Text style={[styles.col]}>{payment_type}</Text> */}
                {/* <Text style={[styles.col]}>{posted}</Text> */}
                <Text style={[styles.col]}>
                  {min_salary}
                  {max_salary ? ' - ' + max_salary : ''}
                </Text>
                <Text style={[styles.col]}>{deadline}</Text>
                {/* <Text style={[styles.col]}>{time}</Text> */}
                {/* <Text style={[styles.col]}>{vacancies}</Text> */}
                {/* <Text style={[styles.col]}>{verified}</Text> */}
              </View>
            </View>
          );
        })}
    </ScrollView>
  );
}
styles=StyleSheet.create({
    col:{
        width:'20%',
        padding:5,
        borderWidth:1,
        textTransform:'capitalize'
    }
})

export default JobTable;
