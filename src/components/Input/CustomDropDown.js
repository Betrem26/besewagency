import {View, Text, TouchableOpacity, ScrollView, StyleSheet} from 'react-native';
import React, {useContext, useState} from 'react';
import {color, textStyles} from '../../styles/Styles';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import { scale } from 'react-native-size-matters';

const CustomDropDown = ({
  data,
  label,
  setSelected,
  currentSelected,
  noListLabel,
  onPressNoList,
  error,
  PlaceHolders,
  rightBtnLabel,
  rightBtn,
  rightBtnGo,
  borderColor,
  small,
  maxHeight,
  noIcon,
  textColor,
  onPressAdd,
  displayName,
}) => {
  const [isDroped, setIsDroped] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  
 
  function handleOnPress(item) {
    setSelected && setSelected(item);
    setCurrentItem(item);
    setIsDroped(false);
  }
  const {translate} = useContext(PreferenceContext);
 
  return (
    <View>
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          },
        ]}>
        {label && (
          <Text
            style={[
              textStyles.text_regular_gray,
              {
                marginVertical: 5,
                marginLeft: 2,
                textTransform: 'capitalize',
              },
            ]}>
            {translate(label)}
          </Text>
        )}
        {rightBtn ? (
          <TouchableOpacity onPress={rightBtnGo}>
            <Text
              style={[
                textStyles.text_regular_Gray,
                {color: color.textGray, fontSize: 16},
              ]}>
              {translate(rightBtnLabel)}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <TouchableOpacity
        onPress={() => setIsDroped(!isDroped)}
        style={{
          borderWidth: 1,
          borderColor: borderColor
            ? borderColor
            : error
            ? color.red
            : color.outline,
          borderRadius: 10,
          paddingHorizontal: 10,
          paddingVertical: small ? 0 : 4,
          justifyContent: 'center',
        }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 5,
            alignItems: 'center',
            margin: small ? 0 : 5,
          }}>
          <Text
            style={[
              textStyles.text_regular,
              {
                color:
                  currentItem || currentSelected
                    ? textColor
                      ? textColor
                      : color.black
                    : color.gray,

                textTransform: 'capitalize',
              },
            ]}>
            {currentSelected
              ? translate(currentSelected.name)
              : currentItem == null
              ? PlaceHolders
              : translate(currentItem.name)}
          </Text>
          {/* <Text
            style={[
              textStyles.text_regular,
              {
                color:
                  currentItem || currentSelected ? color.black : color.gray,

                textTransform: 'capitalize',
              },
            ]}>
            {currentSelected
              ? currentSelected.name
              : currentItem == null
              ? PlaceHolders
              : currentItem.name}
          </Text> */}

          {noIcon ? null : (
            <Ionicons
              style={{transform: [{rotate: isDroped ? '180deg' : '0deg'}]}}
              name="chevron-down"
              size={small ? 20 : 24}
              color={color.textGray}
            />
          )}
        </View>
      </TouchableOpacity>
      {error ? (
        <Text style={[textStyles.text_regular, styles.errorText]}>
          {translate(error)}
        </Text>
      ) : null}

      {isDroped && (
        <View
          style={{
            borderWidth: 1,
            borderRadius: 10,

            overflow: 'hidden',
            borderColor: color.outline,
            marginTop: 10,
          }}>
          <ScrollView
            style={{maxHeight: maxHeight ? maxHeight : 300}}
            nestedScrollEnabled>
            {data?.map((item, index) => {
              return (
                <TouchableOpacity
                  key={index}
                  style={{
                    borderBottomWidth: index == data.length - 1 ? 0 : 2,
                    borderColor: color.outline,
                    paddingHorizontal: 10,
                    paddingTop: small ? 0 : index === 0 ? 8 : 8,
                    paddingBottom: index === data.length - 1 ? 8 : 8,
                  }}
                  onPress={() => handleOnPress(item)}>
                  <Text
                    style={[
                      textStyles.text_regular,
                      {textTransform: 'capitalize'},
                    ]}>
                    {/* {console.log(item.displayName)} */}
                    {/* {translate(item.name)} */}
                    {item.name}
                    {/* {displayName?item.categoryName:item.name} */}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          {onPressAdd ? (
            <TouchableOpacity
              onPress={onPressAdd}
              style={[{padding: 10, backgroundColor: color.primary}]}>
              <Text
                style={[
                  textStyles.text_regular,
                  {
                    textTransform: 'capitalize',
                    textAlign: 'center',
                    color: color.white,
                  },
                ]}>
                {translate('add_new')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
    </View>
  );
};
const styles = StyleSheet.create({
  errorText: {
    color: color.red,
    fontSize: scale(12),
    paddingLeft: 5,
    textTransform: 'capitalize',
  },
});
export default CustomDropDown;
