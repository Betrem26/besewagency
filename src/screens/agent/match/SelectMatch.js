import React, { useState,useCallback, useContext } from "react";
import { View  ,Image ,ScrollView,TextInput,Dimensions,TouchableOpacity,Text,TouchableWithoutFeedback } from "react-native";

import TransparentNav from "../../../components/TopNavigation/TransparentNav/TransparentNav";
import { PreferenceContext } from "../../../Hooks/useContext/Preference";
import Button from "../../../components/Button/Button";
import { color, textStyles } from "../../../styles/Styles";
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Octicons from 'react-native-vector-icons/Octicons';






export default function SelectMatch({navigation}){
  const {translate} = useContext(PreferenceContext);
  const [matchFilter, setmatchFilter] = useState([]);
const filterOptions = [
  {
    id: '1',
    icon: (
      <MaterialCommunityIcons
        name="filter"
        size={24}
        color={color.light_primary}
      />
    ),
    label: 'filter',
  },
  {
    id: '2',
    icon: <Octicons name="question" size={24} color={color.light_primary} />,
    label: 'interview',
  },
  {
    id: '3',
    icon: (
      <MaterialCommunityIcons
        name="certificate"
        size={24}
        color={color.light_primary}
      />
    ),
    label: 'KSA',
  },
  {
    id: '4',
    label: 'All',
  },
];
const update = val => {
  if (matchFilter.includes(val)) {
    const updatedFilter = matchFilter.filter(item => item !== val);
    setmatchFilter(updatedFilter);
  } else {
    setmatchFilter([...matchFilter, val]);
  }
};
console.log(matchFilter);
    return (
      <View style={[{flex: 1}]}>
        <TransparentNav back={true} backLabel={'match'} />
        <View
          style={[
            {
              flex: 1,
              backgroundColor: color.TouchableWithoutFeedback,
              padding: 20,
            },
          ]}>
          <ScrollView contentContainerStyle={[{flex: 1}]}>
            <Text style={[textStyles.text_regular, {paddingBottom:20}]}>
              {translate(
                'How would you like to evaluate the candidates for this role?',
              )}
            </Text>
            {filterOptions && filterOptions.map((item)=>{
                return (
                  <View style={[{flexDirection: 'row', gap: 10, padding: 5}]}>
                    <TouchableOpacity onPress={() => update(item.id)}>
                      <Feather
                        name={
                          matchFilter.includes(item.id)
                            ? 'check-square'
                            : 'square'
                        }
                        size={24}
                        color={color.textGray}
                      />
                    </TouchableOpacity>
                    {item?.icon}

                    <Text
                      style={[
                        textStyles.text_regular,
                        {textTransform: 'capitalize'},
                      ]}>
                      {item?.label}
                    </Text>
                  </View>
                );
            })}
          
          </ScrollView>
          <Button theme={'primary'} label={'next'} />
        </View>
      </View>
    );
}