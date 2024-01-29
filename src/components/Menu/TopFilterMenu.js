import React, { useContext, useState } from 'react'
import {View, TouchableOpacity, Text, ScrollView, Dimensions} from 'react-native';
import { color, textStyles } from '../../styles/Styles';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import { transparent } from 'react-native-paper/lib/typescript/styles/themes/v2/colors';


function TopFilterMenu({items, width, onSelect, bottomBorder, background, theme,itemDetails}) {
  const {translate} = useContext(PreferenceContext);
  const [selected, setSelected] = useState(0);
  const Select = index => {
    setSelected(index);
    onSelect(items[index]);
  };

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
            backgroundColor:
              theme == 'primary' ? color.light_primary : 'transparent',
            padding: 5,
            paddingHorizontal:bottomBorder?0: 20,
          },
        ]}>
        {items &&
          items.map((item, index) => {
            return (
              <View>
                <TouchableOpacity
                  style={[
                    {
                      backgroundColor: bottomBorder
                        ? 'transparent'
                        : index == selected
                        ? background
                          ? background
                          : color.yellow
                        : 'transparent',
                      width: width ? width : 'fit-content',
                      minWidth:
                        (Dimensions.get('window').width - 60) / items.length,
                      paddingHorizontal: 15,
                      paddingVertical: 5,
                      borderRadius: bottomBorder ? 0 : 20,
                      borderWidth: bottomBorder
                        ? 0
                        : theme == 'primary'
                        ? 0
                        : index == selected
                        ? 0
                        : 1,
                      borderColor: bottomBorder ? color.yellow : color.outline,
                      alignItems: 'center',
                      borderBottomWidth: bottomBorder
                        ? index == selected
                          ? 5
                          : 0
                        : theme == 'primary'
                        ? 0
                        : 1,
                    },
                  ]}
                  onPress={() => Select(index)}
                  key={index}>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {
                        // color: bottomBorder?color.textBlack:index == selected ? color.white : color.textBlack,
                        color: background
                          ? background == color.primary && index == selected
                            ? color.white
                            : color.textGray
                          : theme == 'primary' || index == selected
                          ? color.blue_black
                          : color.textGray,
                        textTransform: 'capitalize',
                      },
                    ]}>
                    {translate(item)}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
      
      </ScrollView>
    </View>
  );
}

export default TopFilterMenu