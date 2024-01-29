import { View, Text, TextInput, Pressable, TouchableOpacity } from 'react-native';
import React, { useContext } from 'react';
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
}) => {
  const {translate} = useContext(PreferenceContext);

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
          value={input?.toString()}
          placeholder={
            placeholder ? translate(placeholder) : 'Pass Placeholder'
          }
          placeholderTextColor={color.outline}
          color={color.black}
          onChangeText={value => setInput(value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
          keyboardType={keyboardType}
          multiline={true}
          autoCapitalize={autoCapitalize}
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


