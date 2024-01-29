import React, { useContext } from 'react'
import {Text, View, TouchableOpacity} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { textStyles } from '../../styles/Styles';
import { PreferenceContext } from '../../Hooks/useContext/Preference';


function Radio({data, selected, setSelected, flex, backgroundColor}) {
  const {translate} = useContext(PreferenceContext);
  return (
    <View style={[{flexDirection: flex ? 'row' : 'column', gap:flex? 20:0}]}>
      {data &&
        data.map((item, index) => {
          return (
            <TouchableOpacity
              key={item.id}
              style={[
                {
                  flexDirection: 'row',
                  gap: 5,
                  backgroundColor: backgroundColor ? backgroundColor : 'white',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                },
              ]}
              onPress={() => setSelected(item)}>
              <MaterialIcons
                name={
                  selected == item.id ? 'radio-button-on' : 'radio-button-off'
                }
                size={24}
                color="black"
              />
              <Text
                style={[
                  textStyles.text_regular,
                  {},
                ]}>
                {translate(item.name)}
              </Text>
            </TouchableOpacity>
          );
        })}
    </View>
  );
}

export default Radio