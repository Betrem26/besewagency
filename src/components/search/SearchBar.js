import {
  View,
  Text,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import React, {useState} from 'react';
import {color, textStyles} from '../../styles/Styles';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import FontAwesome6 from 'react-native-vector-icons/FontAwesome6';


const SearchBar = ({
  style,
  search,
  setSearch,
  placeholder,
  height,
  setshowScanBarcode,
  disablescan,
  showFilter,
}) => {
  return (
    <View
      style={[
        {
          backgroundColor: color.white,
          borderRadius: 15,
          // height: height ? height : 54,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: 15,
          alignItems: 'center',
          borderColor: color.outline,
          borderWidth: 1,
        },
        style,
      ]}>
      <View
        style={[
          styles.flexRow,
          {
            flex: 1,
            justifyContent: 'space-between',
            gap: 10,
            height: '100%',
          },
        ]}>
        <View style={[{flexDirection: 'row', flex: 1, alignItems: 'center'}]}>
          <Ionicons name="search" size={24} color={color.textGray} />
          <TextInput
            style={[
              textStyles.text_regular_gray,
              {flex: 1, height: '100%', borderWidth: 0},
            ]}
            value={search}
            placeholder={placeholder}
            onChangeText={text => {
              if (text != '+') {
                setSearch(text);
              }
            }}
          />
        </View>
      </View>

      <TouchableOpacity
        style={{
          borderWidth: 0,
          // paddingVertical: 10,
          paddingLeft: 8,

          // display: search?.length > 0 ? 'flex' : 'none',
        }}
        onPress={() => search && setSearch('')}>
        <Ionicons name="close" size={25} color={color.normal} />
      </TouchableOpacity>
     {showFilter? <TouchableOpacity
        style={{
          borderWidth: 0,
          paddingLeft: 8,
          // display: search?.length > 0 ? 'flex' : 'none',
        }}
        onPress={showFilter}>
        <FontAwesome6 name="sliders" size={24} color={color.primary} />
      </TouchableOpacity>:null}
    </View>
  );
};

const styles = StyleSheet.create({
  flexRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default SearchBar;
