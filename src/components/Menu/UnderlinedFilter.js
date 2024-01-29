import React, {useContext, useState} from 'react';
import {View, TouchableOpacity, Text, ScrollView} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {PreferenceContext} from '../../Hooks/useContext/Preference';

function UnderlinedFilter({items, onSelect}) {
  const {translate} = useContext(PreferenceContext);
  const [selected, setSelected] = useState('');
  const Select = index => {
    setSelected(index);
    onSelect(items[index]);
  };
  const singleWidth=()=>{
    res = 100 / items.length
    return res+'%'
  }
  console.log(selected);
  return (
    <View>
      <ScrollView
        horizontal={true}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          {
            flexDirection: 'row',
            gap: 10,
            minWidth: '100%',
            justifyContent: 'space-between',
            paddingBottom:10
          },
        ]}>
        {items &&
          items.map((item, index) => {
            return (
              <TouchableOpacity
                style={[
                  {
                    width: singleWidth(),
                    paddingHorizontal: 15,
                    paddingVertical: 5,
                    borderBottomWidth: index === selected ? 3 : 0,
                    borderColor: color.primary,
                  },
                ]}
                onPress={() => Select(index)} key={index}>
                <Text
                  style={[
                    textStyles.text_regular,
                    {
                      color: color.textBlack,
                      textTransform: 'capitalize',
                      textAlign:'center'

                    },
                  ]}>
                  {translate(item)}
                </Text>
              </TouchableOpacity>
            );
          })}
      </ScrollView>
    </View>
  );
}

export default UnderlinedFilter;
