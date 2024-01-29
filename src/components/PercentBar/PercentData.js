import React, {useContext} from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import PercentBar from './PercentBar';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import {scale} from 'react-native-size-matters';
import CustomDropDown from '../Input/CustomDropDown';

function PercentData({title, filter, data, amount}) {
  const {translate} = useContext(PreferenceContext);
  function sumAmountValues(data) {
    const sum = data.reduce((total, item) => total + item.amount, 0);
    return sum;
  }
  const percent = amount => {
    result = (amount / sumAmountValues(data)) * 100;
    return result.toFixed(2) + '%';
  };

  return (
    <View>
      <View
        style={[
          {
            flexDirection: 'row',
            justifyContent: 'space-between',
            paddingBottom: 5,
          },
        ]}>
        <Text style={[textStyles.text_Bold, {textTransform: 'uppercase'}]}>
          {title}
        </Text>

        {/* <TouchableOpacity>
          <Text>Dec</Text>
        </TouchableOpacity> */}
        {/* <Text>{filter} </Text>  */}
      </View>
      <PercentBar data={data} />
      {data &&
        data.map((item, index) => {
          return (
            <View
              style={[{flexDirection: 'row', justifyContent: 'space-between'}]}
              key={index}>
              <View
                style={[{flexDirection: 'row', alignItems: 'center', gap: 5}]}>
                <View
                  style={[
                    {
                      backgroundColor: item.color,
                      height: 10,
                      width: scale(30),
                      borderRadius: 10,
                    },
                  ]}></View>
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate(item.title)}
                </Text>
              </View>
              <Text style={[textStyles.text_regular, {}]}>
                {amount?(item.amount):percent(item.amount)}
              </Text>
            </View>
          );
        })}

      {filter ? (
        <View
          style={[
            {
              position: 'absolute',
              right: 0,
              backgroundColor: color.light_yellow,

              overflow: 'scroll',
              borderRadius: 10,
            },
          ]}>
          <CustomDropDown
            maxHeight={80}
            small={true}
            currentSelected={{id: 1, name: 'Jan'}}
            data={[
              {id: 1, name: 'Jan'},
              {id: 2, name: 'Feb'},
              {id: 3, name: 'Mar'},
              {id: 4, name: 'Apr'},
              {id: 5, name: 'May'},
              {id: 6, name: 'Jun'},
              {id: 7, name: 'Jul'},
              {id: 8, name: 'Aug'},
              {id: 9, name: 'Sep'},
              {id: 10, name: 'Oct'},
              {id: 11, name: 'Nov'},
              {id: 12, name: 'Dec'},
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

export default PercentData;
