import React from 'react';
import {Image, Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {scale} from 'react-native-size-matters';

function JobDisplayCard({JobDetail, navigation, filter, setCurrentjob}) {
      function getMonthAndDateOnly(dateString) {
        const date = new Date(dateString);
        const month = date.toLocaleString('default', {month: 'long'});
        const day = date.getDate();
        return `${month} ${day}`;
      }
  return (
    <View>
      {JobDetail.map((j, index) => {
       
console.log(j._id);

        return (
          <View key={index}>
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
                              {fontSize: 14, color: color.blue_black},
                            ]}>
                            {j.job_title}
                          </Text>
                        ) : null}
                      </View>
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
                            <Image
                              style={{width: 16, height: 16}}
                              source={require('../../assets/images/case.png')}
                            />
                            <Text
                              style={[
                                textStyles.text_regular,
                                {fontSize: 12, color: '#D1462F', marginLeft: 5},
                              ]}>
                              {j.min_experience}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        {filter.includes('appplicants_needed') ? (
                          <Text
                            style={[textStyles.text_regular, {fontSize: 14}]}>
                            Vacancies: {j.vacancies}
                          </Text>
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
                        {filter.includes('minSalary') ? (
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
                onPress={() => setCurrentjob(j._id)}
                // onPress={() => {
                //   navigation.navigate('jobdetail', {job: JobDetail[index]});
                // }}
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
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingBottom: 5,
                  }}>
                  <View style={[{}]}>
                    <View style={[{flexDirection: 'row', gap: 5}]}>
                      <MaterialIcons
                        name="verified"
                        size={scale(18)}
                        color={'gray'}
                      />

                      <Text
                        style={[
                          textStyles.text_Bold,
                          {fontSize: 14, color: color.blue_black},
                        ]}>
                        {j.companyData?.companyName}
                      </Text>
                    </View>
                    <Text
                      style={[
                        textStyles.text_Bold,
                        {fontSize: 14, color: color.blue_black},
                      ]}>
                      {j.jobTitle}
                    </Text>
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
                          {j.jobLocation}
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
                          {j.maxExperience}-{j.maxSalary} years
                        </Text>
                      </View>
                    </View>

                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                      }}>
                      {/* <Text style={[textStyles.text_regular, {fontSize: 14}]}>
                Deadline: {j.deadline}
              </Text> */}
                      <Text style={[textStyles.text_regular, {fontSize: 14}]}>
                        {j.applicantsNeeded} : Vacancies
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
                          {j.minSalary}-{j.maxSalary}/month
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
                      },
                    ]}>
                    {getMonthAndDateOnly(j.deadline)}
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

export default JobDisplayCard;
