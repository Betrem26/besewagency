import React, { useContext } from 'react';
import {Text, TextInput, View} from 'react-native';
import { color, textStyles } from '../../styles/Styles';
import { PreferenceContext } from '../../Hooks/useContext/Preference';

function Input({placeholder, label}) {
  const {translate}=useContext(PreferenceContext)
  return (
    <View style={[{paddingVertical: 10}]}>
      {label ? (
        <Text
          style={[
            textStyles.text_regular,
            {
              color: 'black',
              paddingLeft: 5,
              textTransform: 'capitalize',
              color: color.textBlack,
            },
          ]}>
          {translate(label)}
        </Text>
      ) : null}
      <TextInput
        // value={fullName}
        placeholder={placeholder ? translate(placeholder): null}
        placeholderTextColor={color.textGray}
        // onChangeText={(nextValue) => setFullName(nextValue)}
        style={[
          textStyles.text_regular,
          {
            color: 'black',
            height: 55,
            width: '100%',
            borderColor: color.outline,
            borderWidth: 1,
            borderRadius: 10,
            alignSelf: 'center',
            backgroundColor: 'white',
            elevation: 1,
            padding: 10,
          },
        ]}
      />
    </View>
  );
}

export default Input;
