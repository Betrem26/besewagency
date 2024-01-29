import React, {useContext, useEffect, useState} from 'react';
import {Alert, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import {color, textStyles} from '../../styles/Styles';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

function FilterSelect({
  title,
  data,
  index,
  selectedVal,
  selectedVacancy,
  filter,
}) {
  const {translate} = useContext(PreferenceContext);
  const [isDroppped, setIsDropped] = useState([true]);
  const [selected, setSelected] = useState([]);

  const append = output => {
    selectedVal(output);
  };
  const toggle = val => {
    if (isDroppped.includes(val)) {
      const updated = isDroppped.filter(vacancy => vacancy !== val);
      setIsDropped(updated);
    } else {
      setIsDropped([...isDroppped, val]);
    }
  };
  console.log(filter);

  return (
    <View style={[{flex: 1}]}>
      <View style={[{marginVertical: 2, width: '100%'}]}>
        <View style={[{width: '100%'}]}>
   
          <TouchableOpacity
            onPress={() => toggle(3)}
            style={[styles.row, {width: '100%'}]}>
            <Text style={[textStyles.text_regular, styles.titleText]}>
              {title}
            </Text>
            <FontAwesome
              name={isDroppped ? 'angle-up' : 'angle-down'}
              size={24}
              color="black"
            />
          </TouchableOpacity>

          {filter &&
            filter.map((item, index) => {
              return (
                <View style={[styles.row, styles.singleJob]}>
                  <Text style={[textStyles.text_regular, styles.titleText]}>
                    {item.filter}
                  </Text>
                  <TouchableOpacity onPress={() => append(item.index)}>
                    <FontAwesome
                      name={
                        selectedVacancy.includes(item.index)
                          ? // selected.some(
                            //   obj =>
                            //     obj.index === output.index &&
                            //     obj.jobJndex === output.jobJndex,
                            // )
                            'check-square'
                          : 'square-o'
                      }
                      size={24}
                      color={color.green}
                    />
                  </TouchableOpacity>
                </View>
              );
            })}
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: {
    backgroundColor: color.light_primary,
    padding: 5,
    paddingHorizontal: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  titleText: {
    textTransform: 'capitalize',
  },
  singleJob: {
    backgroundColor: color.white,
  },
});
export default FilterSelect;
