import React, {useContext, useState} from 'react';
import {
  View,
  Image,
  ScrollView,
  TextInput,
  Dimensions,
  TouchableOpacity,
  Text,
  TouchableWithoutFeedback,
} from 'react-native';

import {useNavigation} from '@react-navigation/native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import Button from '../../../components/Button/Button';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import FastImage from '../../../components/image/FastImage';
import TopFilterDrop from '../../../components/Menu/TopFilterDrop';


export default function JobDetails({navigation, route}) {
  const job = route.params.job;

  const [showVacancy, setshowVacancy] = useState(true);
  
  const [filter, setFilter] = useState('');
  const candidates = [
    {
      first_name: 'abebe',
      last_name: 'abebe',
      phome_number: '',
      gender: {id: 1, name: 'male'},
      region: '',
      city: '',
      education_level: {id: 8, name: '10+'},
      education: '',
      id_type: {id: 1, name: 'kebele'},
      id_num: '',
      photo: {
        uri: 'https://t4.ftcdn.net/jpg/03/64/21/11/360_F_364211147_1qgLVxv1Tcq0Ohz3FawUfrtONzz8nq3e.jpg',
      },
      cv: '',
      has_point: '',
      job_catagory: '',
      job_title: '',
      experience: {id: 8, name: '0-2'},
      professional_skills: '',
      personal_skills: '',
      payment_time: {id: 8, name: 'when_hired'},
      payment_method: {id: 8, name: 'telebirr', image: ''},
      added_date: '',
    },
    {
      first_name: 'abebe',
      last_name: 'abebe',
      phome_number: '',
      gender: {id: 1, name: 'male'},
      region: '',
      city: '',
      education_level: {id: 8, name: '10+'},
      education: '',
      id_type: {id: 1, name: 'kebele'},
      id_num: '',
      photo: {
        uri: 'https://t4.ftcdn.net/jpg/03/64/21/11/360_F_364211147_1qgLVxv1Tcq0Ohz3FawUfrtONzz8nq3e.jpg',
      },
      cv: '',
      has_point: '',
      job_catagory: '',
      job_title: '',
      experience: {id: 8, name: '0-2'},
      professional_skills: '',
      personal_skills: '',
      payment_time: {id: 8, name: 'when_hired'},
      payment_method: {id: 8, name: 'telebirr', image: ''},
      added_date: '',
    },
    {
      first_name: 'abebe',
      last_name: 'abebe',
      phome_number: '',
      gender: {id: 1, name: 'male'},
      region: '',
      city: '',
      education_level: {id: 8, name: '10+'},
      education: '',
      id_type: {id: 1, name: 'kebele'},
      id_num: '',
      photo: {
        uri: 'https://t4.ftcdn.net/jpg/03/64/21/11/360_F_364211147_1qgLVxv1Tcq0Ohz3FawUfrtONzz8nq3e.jpg',
      },
      cv: '',
      has_point: '',
      job_catagory: '',
      job_title: '',
      experience: {id: 8, name: '0-2'},
      professional_skills: '',
      personal_skills: '',
      payment_time: {id: 8, name: 'when_hired'},
      payment_method: {id: 8, name: 'telebirr', image: ''},
      added_date: '',
    },
    {
      first_name: 'abebe',
      last_name: 'abebe',
      phome_number: '',
      gender: {id: 1, name: 'male'},
      region: '',
      city: '',
      education_level: {id: 8, name: '10+'},
      education: '',
      id_type: {id: 1, name: 'kebele'},
      id_num: '',
      photo: {
        uri: 'https://t4.ftcdn.net/jpg/03/64/21/11/360_F_364211147_1qgLVxv1Tcq0Ohz3FawUfrtONzz8nq3e.jpg',
      },
      cv: '',
      has_point: '',
      job_catagory: '',
      job_title: '',
      experience: {id: 8, name: '0-2'},
      professional_skills: '',
      personal_skills: '',
      payment_time: {id: 8, name: 'when_hired'},
      payment_method: {id: 8, name: 'telebirr', image: ''},
      added_date: '',
    },
  ];

  const {translate} = useContext(PreferenceContext);
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav
        back={true}
        backLabel={'job_details'}
        rightBtns={
          <View style={[{flexDirection: 'row', gap: 10}]}>
            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {}}>
              <Feather name="filter" size={20} color={color.primary} />
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.primary, textTransform: 'capitalize'},
                ]}>
                {translate('filter')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {}}>
              <FontAwesome5 name="question" size={20} color={color.primary} />
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.primary, textTransform: 'capitalize'},
                ]}>
                {translate('interview')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {}}>
              <MaterialCommunityIcons
                name="certificate"
                size={20}
                color={color.textGray}
              />
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.textGray, textTransform: 'capitalize'},
                ]}>
                {translate('KSA')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
      <ScrollView
        contentContainerStyle={{flexGrow: 1}}
        style={{backgroundColor: 'white'}}>
        <TouchableOpacity
          onPress={() => setshowVacancy(!showVacancy)}
          style={[
            {
              backgroundColor: color.white_primary,
              padding: 10,
              paddingHorizontal: 20,
              flexDirection: 'row',
              justifyContent: 'space-between',
            },
          ]}>
          <Text
            style={[
              textStyles.text_regular,
              {
                textTransform: 'capitalize',
                color: color.blue_black,
              },
            ]}>
            {translate('vacancy_details')}
          </Text>
          <FontAwesome
            name={showVacancy ? 'angle-up' : 'angle-down'}
            size={24}
            color="black"
          />
        </TouchableOpacity>

        {showVacancy ? (
          <View style={[{paddingHorizontal: 20, paddingTop: 10}]}>
            <Text
              style={[
                textStyles.text_regular,
                {
                  fontSize: scale(16),
                  textTransform: 'capitalize',
                  color: color.blue_black,
                },
              ]}>
              {translate('vacancy_title : ')}
              {job.job_title}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', color: color.blue_black},
              ]}>
              {translate('job_location')} : {job.working_location}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', color: color.blue_black},
              ]}>
              {translate('employment_type')} : {job.job_type}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', color: color.blue_black},
              ]}>
              {translate('education')} : 10+
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {textTransform: 'capitalize', color: color.blue_black},
              ]}>
              {translate('dead_line')} : NOv
            </Text>
            {/* <Text style={[textStyles.text_Bold, {}]}>{job.company}</Text> */}
            {job.description ? (
              <Text
                style={[
                  textStyles.text_Bold,
                  {textTransform: 'capitalize', paddingTop: 5},
                ]}>
                {translate('job_description')}
              </Text>
            ) : (
              ''
            )}
            <Text style={[textStyles.text_regular, {fontSize: scale(14)}]}>
              {/* {job.description} */}
              We are seeking a dedicated and organized individual to join our
              team as an Assistant. In this role, you will provide
              administrative support to various departments, manage office
              tasks, and assist with day-to-day operations. The ideal candidate
              should be detail-oriented, possess excellent communication skills,
              and be proficient in office software.
            </Text>

            {/* <View
              style={[
                {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 20,
                },
              ]}>
              <Text
                style={[
                  textStyles.text_regular,
                  {
                    textTransform: 'capitalize',
                    color: color.blue_black,
                    fontSize: scale(16),
                  },
                ]}>
                {translate('evaluation_criteria')}
              </Text>
              <View style={[{flexDirection: 'row', gap: 10}]}>
                <View style={[{width: scale(60)}]}>
                  <Button
                    label={'filter'}
                    height={35}
                    // theme={'primary'}
                    paddingHorizontal={1}
                    btnBG={color.yellow}
                    fontSize={12}
                  />
                </View>
                <View style={[{width: scale(80)}]}>
                  <Button
                    label={'interview'}
                    height={35}
                    // theme={'primary'}
                    btnBG={color.yellow}
                    paddingHorizontal={1}
                    fontSize={12}
                  />
                </View>
              </View>
            </View> */}

            {/* <Text
            style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
            {job.appplicants_needed} {translate('available_positions')}
          </Text>
          <Text style={[textStyles.text_regular, {}]}>
            {job.min_experience}{' '}
            {job.max_experience ? '-' + job.max_experience + ' years' : 'years'}{' '}
            {translate('experince')}
          </Text>
          <View style={[{flexDirection: 'row'}]}>
            <Text style={[textStyles.text_Bold, {}]}>
              {job.min_salary} {job.max_salary ? '-' + job.max_salary : ''}{' '}
            </Text>
            <Text style={[textStyles.text_Bold, {}]}>
              {job.currency} / {job.payment_type}
            </Text>
          </View>
          {job.contact ? (
            <View style={[{flexDirection: 'row'}]}>
              <Text style={[textStyles.text_Bold, {}]}>Contact:</Text>
              <Text style={[textStyles.text_Bold, {}]}>{job.contact}</Text>
            </View>
          ) : null} */}
          </View>
        ) : null}

        <View
          style={[
            {
              backgroundColor: color.white_primary,
              padding: 10,
              paddingHorizontal: 20,
              flexDirection: 'row',
              justifyContent: 'space-between',
            },
          ]}>
          <Text
            style={[
              textStyles.text_regular,
              {
                textTransform: 'capitalize',
                color: color.blue_black,
              },
            ]}>
            {translate('applicants')}
          </Text>
          {/* <TouchableOpacity>
            <FontAwesome5 name="filter" size={20} color={color.primary} />
          </TouchableOpacity> */}
        </View>
        <View style={[{paddingVertical: 10}]}>
          <TopFilterDrop
            items={['experience', 'status', 'age', 'gender']}
            itemDetails={[
              {experience: ['0 - 2', '2 - 4', '4 - 6']},
              {status: []},
              {age: ['18 - 20', '20 - 25', '25 - 30']},
              {gender: ['male', 'female']},
            ]}
            onSelect={val => setFilter(val)}
            onSort={val => {console.log({'hhhhhhhh':val})}}
          />
        </View>
        <View style={[{paddingHorizontal: 20, gap: 10}]}>
          {candidates &&
            candidates.map(item => {
              return (
                <TouchableOpacity
                  style={[
                    {
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      backgroundColor: color.white_primary,
                      borderRadius: 10,
                      padding: 10,
                    },
                  ]}>
                  <View
                    style={[
                      {flexDirection: 'row', alignItems: 'center', gap: 10},
                    ]}>
                    <View
                      style={[
                        {
                          borderRadius: 40,
                          backgroundColor: color.textGray,
                          width: scale(40),
                        },
                      ]}>
                      <FastImage
                        image={item.photo}
                        width={scale(40)}
                        height={scale(40)}
                        avatar={true}
                      />
                    </View>

                    <Text
                      style={[
                        textStyles.text_regular,
                        {textTransform: 'capitalize'},
                      ]}>
                      {item.first_name} {item.last_name}
                    </Text>
                  </View>
                  <View
                    style={[
                      {
                        borderRadius: 40,
                        backgroundColor: color.primary,
                        width: scale(40),
                        textAlign: 'center',
                        justifyContent: 'center',
                        alignItems: 'center',
                      },
                    ]}>
                    <Text
                      style={[
                        {color: color.white, textTransform: 'capitalize'},
                      ]}>
                      a
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
        </View>
      </ScrollView>
      <View
        onPress={() => navigation.navigate('interview')}
        style={[
          {padding: 20, backgroundColor: color.white, paddingVertical: 10},
        ]}>
        <Button
          // onPress={() => navigation.navigate('interview')}
          label={'filter_results'}
          theme={'primary'}
        />
      </View>
    </View>
  );
}
