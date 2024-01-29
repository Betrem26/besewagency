import React from 'react';
import {Image, Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {scale} from 'react-native-size-matters';

function JobCardGrid({JobDetail, navigation, filter}) {


  return (
    <View style={[{width: '100%', flexDirection: 'row', flexWrap:'wrap', justifyContent:'space-between'}]}>
      {JobDetail.map((j, index) => {
        return (
          <View key={index} style={[{width: '48%'}]}>
            {filter ? (
              filter != [] &&
              filter != null &&
              Object.keys(filter).length != 0 ? (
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
                      height: scale(180),
                      justifyContent: 'space-between',
                    },
                  ]}>
                  <View
                    style={{
                      // paddingBottom: 5,
                    }}>
                    <View style={[{}]}>
                      <View style={[{gap: 5}]}>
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
                            numberOfLines={1}
                            style={[
                              textStyles.text_Bold,
                              {
                                fontSize: 14,
                                color: color.blue_black,
                                textTransform: 'capitalize',
                              },
                            ]}>
                            {j.job_title}
                          </Text>
                        ) : null}
                        {filter.includes('education_level') ? (
                          <Text
                            style={[textStyles.text_regular, {fontSize: 14}]}>
                            {j.education_level
                              ? 'Education :' + j.education_level.name
                              : ''}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </View>
                  <View
                    style={[
                      {
                        width: '100%',
                        // alignItems: 'center',
                        gap: 10,
                        flex: 1,
                      },
                    ]}>
                    <View style={[{flex: 1, justifyContent: 'space-between'}]}>
                      <View
                        style={{
                          paddingVertical: 5,

                          width: '100%',
                        }}>
                        {filter.includes('job_location') ? (
                          <View style={{flexDirection: 'row'}}>
                            <Image
                              style={{width: 16, height: 16}}
                              source={require('../../assets/images/map.png')}
                            />
                            <Text
                              style={[
                                textStyles.text_regular,
                                {fontSize: 12, color: '#D1462F', marginLeft: 5},
                              ]}>
                              {j.job_location}
                            </Text>
                          </View>
                        ) : null}

                        {filter.includes('min_experience') ? (
                          <View style={{flexDirection: 'row'}}>
                            {j.min_experience || j.min_experience == 0 ? (
                              <Image
                                style={{width: 16, height: 16}}
                                source={require('../../assets/images/case.png')}
                              />
                            ) : null}
                            <Text
                              style={[
                                textStyles.text_regular,
                                {fontSize: 12, color: '#D1462F', marginLeft: 5},
                              ]}>
                              {j.min_experience}{' '}
                              {j.max_experience ? ' - ' + j.max_experience : ''}
                              {j.min_experience || j.min_experience == 0
                                ? ' Years'
                                : ''}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={{}}>
                        {filter.includes('appplicants_needed') ? (
                          <Text
                            style={[textStyles.text_regular, {fontSize: 14}]}>
                            {j.appplicants_needed
                              ? j.appplicants_needed + ' Vacancies'
                              : ''}
                          </Text>
                        ) : null}
                      </View>

                      {filter.includes('min_salary') ? (
                        <View
                          style={[
                            {flexDirection: 'row', gap: 3, flexWrap: 'wrap'},
                          ]}>
                          <Text
                            style={[
                              textStyles.text_regular,
                              {fontSize: 14, textTransform: 'capitalize'},
                            ]}>
                            {j.min_salary}
                            {j.max_salary ? ' - ' + j.max_salary : ''}{' '}
                          </Text>
                          <Text
                            style={[
                              textStyles.text_regular,
                              {fontSize: 14, color: color.textGray},
                            ]}>
                            {j.currency}/ {j.payment_type}
                          </Text>
                        </View>
                      ) : null}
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
                        {j.deadline}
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

                    paddingBottom: 5,
                  }}>
                  <View style={[{}]}>
                    <View style={[{flexDirection: 'row', gap: 5}]}>
                      {j.verified ? (
                        <MaterialIcons
                          name="verified"
                          size={scale(18)}
                          color={'green'}
                        />
                      ) : null}

                      <Text
                        numberOfLines={1}
                        style={[
                          textStyles.text_Bold,
                          {fontSize: 14, color: color.blue_black},
                        ]}>
                        {j.job_title}
                      </Text>
                    </View>

                    <Text
                      style={[
                        textStyles.text_regular,
                        {
                          fontSize: 14,
                          color: color.blue_black,
                        },
                      ]}>
                      {j.company}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    {
                      width: '100%',

                      gap: 10,
                    },
                  ]}>
                  <View style={[{flex: 1}]}>
                    <View
                      style={{
                        paddingVertical: 5,

                        width: '100%',
                      }}>
                      <View style={{flexDirection: 'row'}}>
                        <Image
                          style={{width: 16, height: 16}}
                          source={require('../../assets/images/map.png')}
                        />
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 12, color: '#D1462F', marginLeft: 5},
                          ]}>
                          {j.location}
                        </Text>
                      </View>

                      <View style={{flexDirection: 'row'}}>
                        <Image
                          style={{width: 16, height: 16}}
                          source={require('../../assets/images/case.png')}
                        />
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 12, color: '#D1462F', marginLeft: 5},
                          ]}>
                          {j.experience}
                        </Text>
                      </View>
                    </View>

                    <View style={{}}>
                      {/* <Text style={[textStyles.text_regular, {fontSize: 14}]}>
                Deadline: {j.deadline}
              </Text> */}
                      <Text style={[textStyles.text_regular, {fontSize: 14}]}>
                        Vacancies: {j.vacancies}
                      </Text>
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
                          {j.payment_type}/ {j.salary}
                        </Text>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 14, color: color.textGray},
                          ]}>
                          {j.currency}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Text
                    style={[
                      {
                        backgroundColor: 'orange',
                        paddingHorizontal: 10,
                        padding: 5,
                        borderRadius: 15,
                        textAlign: 'center',
                      },
                    ]}>
                    {j.deadline}
                  </Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </View>
  );
}

export default JobCardGrid;
