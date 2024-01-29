
import {View, TextInput, StyleSheet, Text} from 'react-native';
import React, { useContext, useEffect, useState } from 'react';
import { color, textStyles } from '../../styles/Styles';
import CustomTextInput from './CustomTextInput';
import { PreferenceContext } from '../../Hooks/useContext/Preference';




function GrowingTextInput({input, setinput, Height, label, placeholder}) {
  const [height, setHeight] = useState(Height);
//   const [input, setinput] = useState();
  const updateSize = newHeight => {
    if (newHeight >= 300) {
      setHeight(newHeight);
    }
  };
  const {translate}=useContext(PreferenceContext)
  return (
    <View>
      <Text
        style={[textStyles.text_regular_gray, {textTransform: 'capitalize'}]}>
        {translate(label)}
      </Text>
      <TextInput
        style={[styles.inputStyle, {height: height}]}
        placeholder={translate(placeholder)}
        onChangeText={newValue => setinput(newValue)}
        // editable={true}
        multiline={true}
        value={input}
        onContentSizeChange={e => updateSize(e.nativeEvent.contentSize.height)}
      />
    </View>
  );
}

export default GrowingTextInput
const styles = StyleSheet.create({ inputStyle: { borderWidth: 1, padding: 10, borderRadius: 15, paddingHorizontal: 15, overflow: 'scroll', marginTop: 5, textAlignVertical: 'top', borderColor:color.outline} })