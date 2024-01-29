import React, { useContext, useState } from 'react';
import {Image, Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import Entypo from 'react-native-vector-icons/Entypo';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import {scale} from 'react-native-size-matters';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import FastImage from '../image/FastImage';
function JobCard({JobDetail, navigation, filter,match}) {
  const {translate}=useContext(PreferenceContext)
  const [showMore, setshowMore]=useState(false)


  // const convert=(val)=>{
  //   return "require('../../assets/images/"+val.toString()+"')"
  // }
  // console.log(convert("zz"));
  function getMonthAndDateOnly(dateString) {
    const date = new Date(dateString);
    const month = date.toLocaleString('default', {month: 'long'});
    const day = date.getDate();
    return `${month} ${day}`;
  }
  return (
    <View>
      {JobDetail.map((j, index) => {
console.log(j);
        return (
          <View key={index}>
            {filter ? (
              filter != [] &&
              filter != null &&
              Object.keys(filter).length != 0 ? (
                <TouchableOpacity
                  onPress={() => {
                    // navigation.navigate('match-filter', {job: JobDetail[index]});
                    navigation.navigate('jobdetail', {job: JobDetail[index]});
                  }}
                  style={[
                    textStyles.text_Bold,
                    {
                      padding: 10,
                      backgroundColor: '#F4F0FF',
                      borderRadius: 10,
                      marginBottom: 20,
                    },
                  ]}>
                  <View
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      paddingBottom: 5,
                    }}>
                    <View style={[{}]}>
                      <View style={[{flexDirection: 'row', gap: 5}]}>
                        {filter.includes('verified') ? (
                          j.verified ? (
                            <MaterialIcons
                              name="verified"
                              size={scale(18)}
                              color={'green'}
                            />
                          ) : null
                        ) : null}

                        {filter.includes('job_title') ? (
                          <Text
                            style={[
                              textStyles.text_Bold,
                              {
                                fontSize: 16,
                                color: color.blue_black,
                                textTransform: 'capitalize',
                              },
                            ]}>
                            {j.job_title}
                          </Text>
                        ) : null}
                      </View>

                      {/* {filter.includes('company') ? (
                        <Text
                          style={[
                            textStyles.text_regular,
                            {
                              fontSize: 14,
                              color: color.blue_black,
                            },
                          ]}>
                          {j.employerName}
                        </Text>
                      ) : null} */}
                    </View>
                  </View>
                  <View
                    style={[
                      {
                        flexDirection: 'row',
                        width: '100%',
                        alignItems: 'center',
                        gap: 10,
                      },
                    ]}>
                    <View style={[{flex: 1}]}>
                      <View
                        style={{
                          flexDirection: 'row',
                          paddingVertical: 5,
                          justifyContent: 'space-between',
                          width: '100%',
                        }}>
                        {filter.includes('working_location') ? (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                            }}>
                            <FontAwesome5
                              name="map-marker-alt"
                              size={20}
                              color={color.textGray}
                            />
                            <Text
                              style={[
                                textStyles.text_regular,
                                {
                                  fontSize: 12,
                                  color: color.textGray,
                                  marginLeft: 5,
                                },
                              ]}>
                              {j.jobLocation}
                            </Text>
                          </View>
                        ) : null}

                        {filter.includes('min_experience') ? (
                          j.min_experience ? (
                            <View style={{flexDirection: 'row'}}>
                              <Image
                                style={{width: 16, height: 16}}
                                source={require('../../assets/images/case.png')}
                              />
                              <Text
                                style={[
                                  textStyles.text_regular,
                                  {
                                    fontSize: 12,
                                    color: '#D1462F',
                                    marginLeft: 5,
                                  },
                                ]}>
                                {/* {j.min_experience}
                                {j.max_experience != ''
                                  ? ' - ' + j.max_experience
                                  : ''}
                                {' Years '} */}
                                min experience- max experience years
                              </Text>
                            </View>
                          ) : null
                        ) : null}
                      </View>

                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        {filter.includes('vacantPosition') ? (
                          j.vacantPosition ? (
                            <Text
                              style={[textStyles.text_regular, {fontSize: 14}]}>
                              {j.vacantPosition} Vacancies{' '}
                            </Text>
                          ) : null
                        ) : null}

                        {/* <Image
                style={{
                  width: 24,
                  height: 24,
                  marginLeft: 20,
                  bottom: 3,
                  marginRight: 5,
                }}
                source={require('../../assets/images/banknote.png')}
              /> */}
                        {filter.includes('min_salary') ? (
                          j.min_salary ? (
                            <View style={[{flexDirection: 'row', gap: 3}]}>
                              <Text
                                style={[
                                  textStyles.text_regular,
                                  {fontSize: 14, textTransform: 'capitalize'},
                                ]}>
                                {j.min_salary}
                                {j.min_salary && j.max_salary != ''
                                  ? ' - ' + j.max_salary
                                  : ''}
                                {j.min_salary ? '/' + j.payment_type : ''}
                              </Text>
                              <Text
                                style={[
                                  textStyles.text_regular,
                                  {fontSize: 14, color: color.textGray},
                                ]}>
                                {j.min_salary ? j.currency : ''}
                              </Text>
                            </View>
                          ) : null
                        ) : null}
                      </View>
                    </View>
                    {filter.includes('deadline') ? (
                      <Text
                        style={[
                          {
                            backgroundColor: 'orange',
                            paddingHorizontal: 10,
                            padding: 5,
                            borderRadius: 15,
                          },
                        ]}>
                        {getMonthAndDateOnly(j.deadline)}
                      </Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              ) : null
            ) : (
              <TouchableOpacity
                onPress={() => {
                  navigation.navigate('jobdetail', {job: JobDetail[index]});
                }}
                style={[
                  textStyles.text_Bold,
                  {
                    padding: 10,
                    backgroundColor: '#F4F0FF',
                    borderRadius: 10,
                    marginBottom: 20,
                  },
                ]}>
                <View
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingBottom: 5,
                    borderBottomWidth: 4,
                    borderColor: color.green,
                  }}>
                  <View style={[{}]}>
                    <View style={[{flexDirection: 'row', gap: 5}]}>
                      {j.verified == true ? (
                        <MaterialIcons
                          name="verified"
                          size={scale(18)}
                          color={'green'}
                        />
                      ) : null}

                      <Text
                        style={[
                          textStyles.text_Bold,
                          {
                            fontSize: 16,
                            color: color.blue_black,
                            textTransform: 'capitalize',
                          },
                        ]}>
                        {j.jobTitle}
                      </Text>
                    </View>
                    <View
                      style={[
                        {flexDirection: 'row', alignItems: 'center', gap: 10},
                      ]}>
                      <FastImage image={j.image} width={40} height={40} />
                      <Text
                        style={[
                          textStyles.text_regular,
                          {
                            fontSize: 14,
                            color: color.primary,
                          },
                        ]}>
                        {j.companyData?.companyName}
                      </Text>
                    </View>
                  </View>
                  {match ? (
                    <TouchableOpacity
                      onPress={() =>
                        showMore === index
                          ? setshowMore(false)
                          : setshowMore(index)
                      }
                      style={[{padding: 20, marginRight: -20, paddingTop: 0}]}>
                      <Entypo
                        name="dots-three-vertical"
                        size={20}
                        color={color.textGray}
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
                <View
                  style={[
                    {
                      flexDirection: 'row',
                      width: '100%',
                      alignItems: 'center',
                      gap: 10,
                    },
                  ]}>
                  <View style={[{flex: 1}]}>
                    <View
                      style={{
                        flexDirection: 'row',
                        paddingVertical: 5,
                        justifyContent: 'space-between',
                        width: '100%',
                      }}>
                      {j.jobLocation ? (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            flex: 1,
                          }}>
                          <FontAwesome5
                            name="map-marker-alt"
                            size={20}
                            color={color.textGray}
                          />

                          <Text
                            style={[
                              textStyles.text_regular,
                              {
                                fontSize: 12,
                                color: color.textGray,
                                marginLeft: 5,
                              },
                            ]}>
                            {j.jobLocation}
                          </Text>
                        </View>
                      ) : (
                        ''
                      )}

                      {/* {j.education_level ? ( */}
                      <View
                        style={{flexDirection: 'row', alignItems: 'center'}}>
                        <Entypo
                          name="graduation-cap"
                          size={24}
                          color={color.textGray}
                        />
                        <Text
                          style={[
                            textStyles.text_regular,
                            {
                              fontSize: 12,
                              color: color.textGray,
                              marginLeft: 5,
                              textTransform: 'capitalize',
                            },
                          ]}>
                          {j.educationLevel?.name}
                        </Text>
                      </View>
                      {/* ) : null} */}
                    </View>

                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                      }}>
                      {j.applicantsNeeded ? (
                        <Text style={[textStyles.text_regular, {fontSize: 14}]}>
                          {j.applicantsNeeded} Vacancies{' '}
                        </Text>
                      ) : (
                        ''
                      )}
                      {/* <Image
                style={{
                  width: 24,
                  height: 24,
                  marginLeft: 20,
                  bottom: 3,
                  marginRight: 5,
                }}
                source={require('../../assets/images/banknote.png')}
              /> */}
                      <View style={[{flexDirection: 'row', gap: 3}]}>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 14, textTransform: 'capitalize'},
                          ]}>
                          {j.minSalary}
                          {j.minSalary && j.maxSalary != ''
                            ? ' - ' + j.maxSalary
                            : ''}
                          {j.min_salary ? '/' : ''}
                          {/* {j.min_salary ? '/' + j.payment_type : ''} */}
                        </Text>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 14, color: color.textGray},
                          ]}>
                          {j.minSalary ? j.currency : ''}
                        </Text>
                      </View>
                    </View>
                  </View>
                  {j.deadline ? (
                    <Text
                      style={[
                        {
                          backgroundColor: 'orange',
                          paddingHorizontal: 10,
                          padding: 5,
                          borderRadius: 15,
                        },
                      ]}>
                      {getMonthAndDateOnly(j.deadline)}
                    </Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            )}
            <View
              style={[
                {
                  backgroundColor: color.white,
                  position: 'absolute',
                  right: scale(0),
                  top: 40,
                  display:
                    showMore !== false && index == showMore ? 'flex' : 'none',
                },
              ]}>
              <TouchableOpacity onPress={match} style={[{}]}>
                <Text
                  style={[
                    {
                      padding: 10,
                      paddingHorizontal: 20,
                      textAlign: 'center',
                      textTransform: 'capitalize',
                    },
                  ]}>
                  {translate('match')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={[{}]}>
                <Text
                  style={[
                    {
                      padding: 10,
                      paddingHorizontal: 20,
                      textAlign: 'center',
                      textTransform: 'capitalize',
                    },
                  ]}>
                  {translate('auto_match')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default JobCard;
