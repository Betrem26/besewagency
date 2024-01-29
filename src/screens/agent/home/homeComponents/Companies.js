import React, {useContext, useState} from 'react';
import {Dimensions, Image, Text, TouchableOpacity, View} from 'react-native';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import {color, textStyles} from '../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import UnderlinedFilter from '../../../../components/Menu/UnderlinedFilter';

function Companies() {
     const {translate} = useContext(PreferenceContext);
  const width=Dimensions.get('window').width-50
  const [companieFilter, setcompanieFilter] = useState('');
  data = [
    {company: 'addis bank', vacancies: 12, employee: 'abreham',verified:true, image:{uri:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSCq-ljkusSl7JZ5mzREaq0RMzgNHWLRQp9PFvKFuYY-Q&s"},isFavorite:true,hires: 9,},
    {company: 'addis bank', vacancies: 12, employee: 'abreham',verified:true, image:{uri:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSCq-ljkusSl7JZ5mzREaq0RMzgNHWLRQp9PFvKFuYY-Q&s"},isFavorite:false,hires: 3,},
    {company: 'addis bank', vacancies: 12, employee: 'abreham',verified:true, image:{uri:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSCq-ljkusSl7JZ5mzREaq0RMzgNHWLRQp9PFvKFuYY-Q&s"},isFavorite:true,hires: 6,},
     {company: 'commercial bank', vacancies: 12, employee: 'solomon',verified:true, image:{uri:"https://upload.wikimedia.org/wikipedia/en/6/6c/CBE_SA.png"},isFavorite:true,hires: 8,},
     {company: 'commercial bank', vacancies: 12, employee: 'solomon',verified:true, image:{uri:"https://upload.wikimedia.org/wikipedia/en/6/6c/CBE_SA.png"},isFavorite:false,hires: 1,},
     {company: 'commercial bank', vacancies: 12, employee: 'solomon',verified:true, image:{uri:"https://upload.wikimedia.org/wikipedia/en/6/6c/CBE_SA.png"},isFavorite:true,hires: 19,},

  ];
    frequent = [
      {company: 'addis bank', hires: 12, verified: true},
      {company: 'bank of abyssinya', hires: 15, verified: true},
      {company: 'bank of abyssinya', hires: 15, verified: true},
      {company: 'bank of abyssinya', hires: 15,verified:true},
      {company: 'bank of abyssinya', hires: 15,verified:true},
    ];
  return (
    <View style={[{paddingTop: 20}]}>
      <UnderlinedFilter
        items={['favorite', 'frequent']}
        onSelect={value => setcompanieFilter(value)}
      />

      {companieFilter == '' ? (
        <View>
          <View
            style={[
              {
                flexDirection: 'row',
                backgroundColor: color.light_primary,
                padding: 5,
                alignItems: 'center',
              },
            ]}>
            <Text
              style={[
                textStyles.text_regular,
                {width: width * 0.5, fontSize: scale(14)},
              ]}>
              {translate('company')}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {width: width * 0.2, fontSize: scale(13), textAlign: 'center'},
              ]}>
              {translate('vacancies')}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {width: width * 0.3, fontSize: scale(13), textAlign: 'right'},
              ]}>
              {translate('employee')}
            </Text>
          </View>

          {data &&
            data.map((item, index) => {
              return (
                <View
                  style={[
                    {
                      flexDirection: 'row',

                      padding: 5,
                      alignItems: 'center',
                    },
                  ]}
                  key={index}>
                  <View
                    style={[
                      {
                        alignItems: 'center',
                        flexDirection: 'row',
                        width: width * 0.5,
                        paddingTop: 5,
                      },
                    ]}>
                    <Image
                      source={item?.image && item?.image}
                      width={scale(25)}
                      height={scale(25)}
                    />
                    {item.isFavorite ? (
                      <View
                        style={[{position: 'relative', left: -10, top: -10}]}>
                        <MaterialIcons
                          name="verified"
                          size={scale(16)}
                          color={item.verified ? 'green' : 'gray'}
                        />
                      </View>
                    ) : (
                      <View style={[{width: scale(15)}]}></View>
                    )}
                    <Text
                      style={[
                        textStyles.text_regular,
                        {
                          fontSize: scale(14),
                          textTransform: 'capitalize',
                          alignItems: 'center',
                        },
                      ]}>
                      {item.company}
                    </Text>
                  </View>

                  <Text
                    style={[
                      textStyles.text_regular,
                      {
                        width: width * 0.2,
                        fontSize: scale(13),
                        textAlign: 'center',
                      },
                    ]}>
                    {item.vacancies}
                  </Text>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {
                        width: width * 0.3,
                        fontSize: scale(13),
                        textAlign: 'right',
                      },
                    ]}>
                    {item.employee}
                  </Text>
                </View>
              );
            })}
        </View>
      ) : null}
      {companieFilter == 'favorite' ? (
        <View>
          <View
            style={[
              {
                flexDirection: 'row',
                backgroundColor: color.light_primary,
                padding: 5,

                alignItems: 'center',
              },
            ]}>
            <Text
              style={[
                textStyles.text_regular,
                {width: width * 0.6, fontSize: scale(14)},
              ]}>
              {translate('company')}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {width: width * 0.3, fontSize: scale(13)},
              ]}>
              {translate('vacancies')}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {width: width * 0.1, fontSize: scale(13), textAlign: 'right'},
              ]}>
              {translate('')}
            </Text>
          </View>

          {data &&
            data.map((item, index) => {
              return (
                <View
                  style={[
                    {
                      flexDirection: 'row',

                      padding: 5,
                      paddingTop: 10,
                      alignItems: 'center',
                    },
                  ]}
                  key={index}>
                  <View
                    style={[
                      {
                        alignItems: 'center',
                        flexDirection: 'row',
                        width: width * 0.6,
                      },
                    ]}>
                    <Image
                      source={item?.image && item?.image}
                      width={scale(25)}
                      height={scale(25)}
                    />
                    <View style={[{position: 'relative', left: -10, top: -10}]}>
                      <MaterialIcons
                        name="verified"
                        size={scale(16)}
                        color={item.verified ? 'green' : 'gray'}
                      />
                    </View>
                    <Text
                      style={[
                        textStyles.text_regular,
                        {
                          fontSize: scale(14),
                          textTransform: 'capitalize',
                          alignItems: 'center',
                        },
                      ]}>
                      {item.company}
                    </Text>
                  </View>

                  <Text
                    style={[
                      textStyles.text_regular,
                      {
                        width: width * 0.3,
                        fontSize: scale(13),
                        textAlign: 'center',
                      },
                    ]}>
                    {item.vacancies}
                  </Text>
                  <TouchableOpacity
                    style={[
                      textStyles.text_regular,
                      {
                        width: width * 0.1,
                        fontSize: scale(13),
                        textAlign: 'right',
                        textTransform: 'capitalize',
                      },
                    ]}>
                    <FontAwesome
                      name="bookmark"
                      size={24}
                      color={color.yellow}
                    />
                  </TouchableOpacity>
                </View>
              );
            })}
        </View>
      ) : null}

      {companieFilter == 'frequent' ? (
        <View>
          <View
            style={[
              {
                flexDirection: 'row',
                backgroundColor: color.light_primary,
                padding: 5,
                alignItems: 'center',
              },
            ]}>
            <Text
              style={[
                textStyles.text_regular,
                {width: width * 0.75, fontSize: scale(14)},
              ]}>
              {translate('company')}
            </Text>
            <Text
              style={[
                textStyles.text_regular,
                {
                  width: width / 4,
                  fontSize: scale(13),
                  textTransform: 'capitalize',
                  textAlign: 'right',
                },
              ]}>
              {translate('hires')}
            </Text>
          </View>

          {data && data.sort((a, b) => b.hires - a.hires).slice(0, 5)
            .map((item, index) => {
              return (
                <View
                  style={[
                    {
                      flexDirection: 'row',

                      padding: 5,
                      alignItems: 'center',
                    },
                  ]}
                  key={index}>
                  <View
                    style={[
                      {
                        alignItems: 'center',
                        flexDirection: 'row',
                        width: width * 0.75,
                        fontSize: scale(14),
                      },
                    ]}>
                    <Image
                      source={item?.image && item?.image}
                      width={scale(25)}
                      height={scale(25)}
                    />
                    {item.isFavorite ? (
                      <View
                        style={[{position: 'relative', left: -10, top: -10}]}>
                        <MaterialIcons
                          name="verified"
                          size={scale(16)}
                          color={item.verified ? 'green' : 'gray'}
                        />
                      </View>
                    ) : (
                      <View style={[{width: scale(15)}]}></View>
                    )}
                    <Text
                      style={[
                        textStyles.text_regular,
                        {
                          fontSize: scale(14),
                          textTransform: 'capitalize',
                          alignItems: 'center',
                        },
                      ]}>
                      {item.company}
                    </Text>
                  </View>

                  <Text
                    style={[
                      textStyles.text_regular,
                      {
                        width: width / 4,
                        fontSize: scale(13),
                        textAlign: 'right',
                      },
                    ]}>
                    {item.hires}
                  </Text>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {
                        width: width / 4,
                        fontSize: scale(13),
                        textAlign: 'right',
                        textTransform: 'capitalize',
                      },
                    ]}>
                    {item.companie}
                  </Text>
                </View>
              );
            })}
        </View>
      ) : null}
    </View>
  );
}

export default Companies;
