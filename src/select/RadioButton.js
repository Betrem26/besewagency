import React from "react";
import { View, Text, Pressable } from "react-native";
// import { Iconify } from "react-native-iconify";

import AntDesign from 'react-native-vector-icons/AntDesign';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import { color, textStyles } from "../styles/Styles";

const RadioButton = ({ name, state, setState , key}) => {
  //console.log(flag)
  return (
    <Pressable
    key={key}
      onPress={() => setState(name)}
      style={{
        backgroundColor: '#fff',

        // borderRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <View style={{flexDirection: 'row', gap:10, alignItems:'center', paddingVertical:5}}>
        {state == name ? (
          <AntDesign name="checksquareo" size={24} color="black" />
        ) : (
          <FontAwesome name="square-o" size={24} color="black" />
        )}

        <Text style={[textStyles.text_regular,{ paddingRight: 10, textTransform:'capitalize'}]}>{name}</Text>
      </View>
    </Pressable>
  );
}
export default RadioButton