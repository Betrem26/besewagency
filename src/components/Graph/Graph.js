import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Touchable,
  TouchableOpacity,
} from 'react-native';

import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AvatarCircle from '../Avatar/AvatarCircle';

function Graph({dataCollection, ranges, image, name, title, achivedTitle}) {
  const [selectedRange, setSelectedRange] = useState(ranges[0]);

  const [data, setData] = useState(null);

  useEffect(() => {
    dataCollection &&
      dataCollection.map(data => {
        if (Object.keys(data)[0] == selectedRange) {
          setData(data[selectedRange]);
        }
      });
  }, [selectedRange]);

  function getMaxValue() {
    let max = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < data?.length; i++) {
      const {target, achieved} = data[i];
      max = Math.max(max, target, achieved);
    }
    return max;
  }
  function maxOnGraph() {
    let nextValue = Math.ceil(getMaxValue() / 4) * 4;
    while (nextValue % 10 !== 0) {
      nextValue += 4;
    }
    return nextValue;
  }
  const Yaxis = [4, 3, 2, 1];

  return (
    <View>
      {data ? (
        <View
          style={[
            {
              backgroundColor: color.light_primary,
              padding: scale(10),
              borderRadius: 20,
              marginVertical: scale(10),
            },
          ]}>
          <View
            style={[
              {
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingBottom: 5,
                alignItems: 'center',
              },
            ]}>
            {title ? (
              <Text
                style={[
                  textStyles.text_regular,
                  {textTransform: 'capitalize', fontSize: scale(16)},
                ]}>
                {title}
              </Text>
            ) : (
              <View style={[{flexDirection: 'row', alignItems: 'center'}]}>
                <AvatarCircle
                  source={{
                    uri: image
                      ? image
                      : 'https://www.coastkeeper.org/wp-content/uploads/2022/09/Logo-Placeholder-TTC-300x300.png',
                  }}
                  size={40}
                />
                <Text
                  style={[
                    textStyles.text_regular,
                    {
                      fontSize: scale(14),
                      textTransform: 'capitalize',
                      paddingLeft: 5,
                    },
                  ]}>
                  {name}
                </Text>
              </View>
            )}
            <View style={[{flexDirection: 'row', gap: 5}]}>
              {ranges &&
                ranges.map((item, index) => {
                  return (
                    <TouchableOpacity onPress={() => setSelectedRange(item)} key={index}>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {
                            textTransform: 'capitalize',
                            paddingVertical: 2,
                            paddingHorizontal: 5,
                            borderWidth: 2,
                            borderRadius: 5,
                            borderColor: color.yellow,
                            textAlign: 'center',
                            backgroundColor:
                              selectedRange == item
                                ? color.yellow
                                : 'transparent',
                            fontSize: scale(12),
                          },
                        ]}
                       >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </View>
          </View>
          <View
            style={[
              {
                flexDirection: 'row',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                paddingRight: scale(10),
              },
            ]}>
            <View
              style={[
                {borderRightWidth: 1, width: scale(30), paddingTop: scale(20)},
              ]}>
              {Yaxis &&
                Yaxis.map((item, index) => {
                  return (
                    <Text
                    key={index}
                      style={[
                        textStyles.text_regular,
                        {
                          color: color.textBlack,
                          width: scale(30),
                          textAlign: 'right',
                          paddingRight: 5,
                          height: scale(40),
                          fontSize: scale(12),
                          position: 'relative',
                          top: scale(-9),
                          textTransform: 'capitalize',
                        },
                      ]}
                     >
                      {(maxOnGraph(getMaxValue()) / 4) * item}
                    </Text>
                  );
                })}
            </View>
            {data &&
              data.map((item, index) => {
                return (
                  <View
                  key={index}
                    style={[
                      {
                        flexDirection: 'row',
                        alignItems: 'flex-end',
                      },
                    ]}
                   >
                    <View
                      style={[
                        {
                          height: scale((item.target * 160) / maxOnGraph()),
                          width: 10,
                          backgroundColor: color.yellow,
                        },
                      ]}></View>
                    <View
                      style={[
                        {
                          height: scale(item.achieved * 160) / maxOnGraph(),
                          width: 10,
                          backgroundColor: color.green,
                        },
                      ]}></View>
                  </View>
                );
              })}
          </View>

          <View
            style={[
              {
                width: '100%',
                paddingLeft: scale(30),
                position: 'relative',
                top: scale(-160),
                height: 0,
              },
            ]}>
            <View style={styles.grid}></View>
            <View style={styles.grid}></View>
            <View style={styles.grid}></View>
            <View style={styles.grid}></View>
            <View style={[styles.grid, {borderColor: color.textBlack}]}></View>
          </View>
          <View
            style={[
              {
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingLeft: scale(35),
                marginLeft: `${100 / data?.length / 2}%`,
                paddingRight: scale(10),
              },
            ]}>
            {data &&
              data.map((item,index) => {
                return (
                  <Text key={index}
                    style={[
                      textStyles.text_regular,
                      {textTransform: 'capitalize', fontSize: scale(12)},
                    ]}>
                    {item.date}
                  </Text>
                );
              })}
          </View>

          <View
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
            ]}>
            <View style={[{flexDirection: 'row', alignItems: 'center'}]}>
              <View style={[styles.legend_icon]}></View>
              <Text style={[textStyles.text_regular, styles.legend_text]}>
                {achivedTitle?achivedTitle:'performance baseline'}
                
              </Text>
            </View>
            <View style={[{flexDirection: 'row', alignItems: 'center'}]}>
              <View
                style={[
                  styles.legend_icon,
                  {backgroundColor: color.yellow},
                ]}></View>
              <Text style={[textStyles.text_regular, styles.legend_text]}>
                target
              </Text>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  grid: {
    borderTopWidth: 1,
    width: '100%',
    paddingLeft: 60,
    height: scale(40),
    borderColor: color.textGray,
  },
  legend_text: {
    fontSize: scale(12),
    textTransform: 'capitalize',
    paddingLeft: 5,
  },
  legend_icon: {
    width: 10,
    height: 10,
    backgroundColor: color.green,
    borderRadius: 10,
  },
});
export default Graph;
