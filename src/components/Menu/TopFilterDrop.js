import React, {useContext, useState} from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  ScrollView,
  Dimensions,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import {transparent} from 'react-native-paper/lib/typescript/styles/themes/v2/colors';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

function TopFilterDrop({
  items,
  width,
  onSelect,
  bottomBorder,
  background,
  theme,
  itemDetails,
  onSort,
}) {
  const {translate} = useContext(PreferenceContext);
  const [selected, setSelected] = useState(0);
  const [sorted, setSorted] = useState(0);
  const [showOptions, setShowOptions] = useState(false);
  const [filterResult, setFilterResult] = useState([]);
  const [selectedIndexes, setselectedIndexes] = useState([]);




  const Select = index => {

    setSelected(index);
    onSelect(items[index]);
        setShowOptions(!showOptions);
        

  };

  const Sort = (index, keysIndex) => {
    setShowOptions(!showOptions)
    setSorted(index);
    selectedIndexes.includes(index)?null:setselectedIndexes([...selectedIndexes, index]);

    // console.log(itemDetails[index]);
    // console.log(keys[index]);

    // console.log(Object.values(itemDetails[index])[0][keysIndex]);
    const newItem = { [keys[index]]: Object.values(itemDetails[index])[0][keysIndex] };
    filterResult.length==0?setFilterResult([newItem]):setFilterResult([...filterResult, newItem])
// setFilterResult([...filterResult, newItem]);
//   setFilterResult([...filterResult, {keys[index]:Object.values(itemDetails[index])[0][keysIndex]}]);
    onSort(filterResult);
  };
    console.log(selectedIndexes);
// console.log({'filterResult': filterResult});
  const keys = itemDetails.map(item => Object.keys(item)[0]);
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
            paddingHorizontal: 20,
          },
        ]}>
        {keys &&
          keys.map((item, index) => {
            return (
              <View>
                <TouchableOpacity
                  style={[
                    {
                      flexDirection: 'row',
                      gap: 5,
                      backgroundColor: bottomBorder
                        ? 'transparent'
                        : selectedIndexes.includes(index)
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
                          ? background == color.primary &&  selectedIndexes.includes(index)
                            ? color.white
                            : color.textGray
                          : theme == 'primary' ||  selectedIndexes.includes(index)
                          ? color.blue_black
                          : color.textGray,
                        textTransform: 'capitalize',
                      },
                    ]}>
                    {translate(item)}
                  </Text>
                  <FontAwesome
                    name={
                      index == selected && showOptions == true
                        ? 'angle-up'
                        : 'angle-down'
                    }
                    size={24}
                    color="black"
                  />
                </TouchableOpacity>

                {index == selected && showOptions == true ? (
                  <View style={[{}]}>
                    {Object.values(itemDetails[selected])[0].map(
                      (item, keysIndex) => {
                        return (
                          <TouchableOpacity
                            onPress={() => Sort(index, keysIndex)}
                            style={[
                              {
                                paddingHorizontal: 10,
                                paddingVertical: 5,
                                alignItems: 'center',
                              },
                            ]}>
                            <Text>{item}</Text>
                          </TouchableOpacity>
                        );
                      },
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
      </ScrollView>
    </View>
  );
}

export default TopFilterDrop;
