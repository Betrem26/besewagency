import { View, Text, TextInput, Pressable, TouchableOpacity } from 'react-native';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { color, textStyles } from '../../styles/Styles';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import { scale } from 'react-native-size-matters';



const CustomTextInput = ({
  style,
  label,
  placeholder,
  lastPlaceholder,
  keyboardType,
  autoCapitalize,
  input,
  setInput,
  icon,
  error,
  handleFocus,
  secureTextEntry,
  uneditableTextEntry,
  btntext,
  navigation,
  paddingVertical,
  hasBarCode,
  barcodeGo,
  optional,
  keyboard,
  isCurrency,
  handleBlur,
  height,
  bottomBorder,
  labelColor,
  multiline = false,
}) => {
  const {translate} = useContext(PreferenceContext);
  const [localValue, setLocalValue] = useState(input ?? '');
  const isFocused = useRef(false);

  // Only sync from parent when the field is not focused — avoids resetting
  // mid-typing when parent state updates one render behind the keystroke.
  useEffect(() => {
    if (!isFocused.current && input !== undefined && input !== localValue) {
      setLocalValue(input ?? '');
    }
  }, [input]);

  const handleTextChange = value => {
    setLocalValue(value);
    setInput?.(value);
  };

  const onFocus = e => {
    isFocused.current = true;
    handleFocus?.(e);
  };

  const onBlur = e => {
    isFocused.current = false;
    handleBlur?.(e);
  };

  return (
    <View style={{marginBottom: 10}}>
      {label && (
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <Text
            style={[
              textStyles.text_regular_gray,
              {
                marginVertical: 5,
                marginLeft: 2,
                textTransform: 'capitalize',
                color: labelColor ? labelColor : color.textGray,
              },
            ]}>
            {translate(label)}
          </Text>
          {optional ? (
            <Text
              style={{
                marginVertical: 5,
                marginLeft: 2,
                color: color.textGray,
              }}>
              (Optional)
            </Text>
          ) : null}
          <Pressable onPress={() => navigation.navigate('SignUp')}>
            <Text
              style={[
                {
                  color: 'blue',
                },
              ]}>
              {btntext}
            </Text>
          </Pressable>
        </View>
      )}
      <View
        style={[
          style,
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            borderWidth: bottomBorder ? 0 : 1.5,
            borderBottomWidth: 1.5,

            borderRadius: bottomBorder ? 0 : 10,
            paddingLeft: 10,
            paddingRight: 10,
            paddingVertical: 0,
            borderColor: error ? color.red : color.outline,
          },
        ]}>
        {icon}
        <TextInput
          style={[
            textStyles.text_regular,
            {
              flex: 1,
              color: color.textGray,
              // textTransform: 'capitalize',
              paddingVertical: paddingVertical,
              height: height ? height : 'auto',
              alignItems: 'flex-start',
              justifyContent: 'flex-start',
            },
          ]}
          value={localValue?.toString()}
          placeholder={
            placeholder ? translate(placeholder) : 'Pass Placeholder'
          }
          placeholderTextColor={color.outline}
          color={color.black}
          onChangeText={handleTextChange}
          onFocus={onFocus}
          onBlur={onBlur}
          keyboardType={keyboardType}
          multiline={multiline}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          autoComplete="off"
          blurOnSubmit={false}
          returnKeyType={keyboardType === 'phone-pad' ? 'done' : 'next'}
          importantForAutocorrection="no"
          secureTextEntry={secureTextEntry}
          editable={uneditableTextEntry}
          showSoftInputOnFocus={keyboard == false ? false : true}
        />
        <Text style={{color: color.gray, fontSize: 14, marginRight: 10}}>
          {lastPlaceholder}
        </Text>
      </View>
      {error ? (
        <Text
          style={[
            textStyles.text_regular,
            {
              color: color.red,
              paddingLeft: 5,
              textTransform: 'capitalize',
              fontSize: scale(12),
            },
          ]}>
          {translate(error)}
        </Text>
      ) : null}
    </View>
  );
};

export default CustomTextInput;


