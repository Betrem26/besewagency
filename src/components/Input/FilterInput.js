import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Switch,
    TextInput,
    FlatList,
    Dimensions,
    Modal,
    Alert,Keyboard
} from 'react-native';
import React, {useContext, useEffect, useRef, useState} from 'react';
import { color, containerStyles, textStyles } from '../../styles/Styles';
import CustomTextInput from './CustomTextInput';
import Button from '../Button/Button';
import Entypo from 'react-native-vector-icons/Entypo';
import { PreferenceContext } from '../../Hooks/useContext/Preference';


function FilterInput({ editing,label, value, optionValues, handleValueChange, handleaaddvalue, data,bottomBtn , error
}) {
    const [optionName, setoptionName] = useState(value);
    const [visibleList, setvisibleList] = useState('none');
    const isFocused = useRef(false);

    const {translate}=useContext(PreferenceContext)

    const [suggestions, setSuggestions] = useState([
        'Color',
        'Size',
        'Condition',

    ]);
    const [filtsuggestions, setfiltsuggestions] = useState([]);





    useEffect(() => {
      const suggest = data ? [...data] : [];
      setSuggestions(suggest);
      setfiltsuggestions(suggest);
    }, [data]);

    // Sync when parent value changes externally (not while user is typing).
    useEffect(() => {
      if (!isFocused.current && value !== optionName) {
        setoptionName(value ?? '');
      }
    }, [value, optionName]);

    const handleTextChange = text => {
        setoptionName(text);
        const filteredSuggestions = (data || suggestions)?.filter(suggestion =>
            suggestion?.toLowerCase().includes(text?.toLowerCase()),
        );
        setfiltsuggestions(filteredSuggestions);
    };

    const handleFocus = () => {
        isFocused.current = true;
        const suggest = data ? [...data] : [];
        setSuggestions(suggest);
        setfiltsuggestions(suggest);
        setvisibleList('flex');
    }
    const handleBlur = () => {
        isFocused.current = false;
        setvisibleList('none');
    }




    return (
      <View style={[{}]}>
        {editing ? null : (
          <View style={{}} onPress={() => setvisibleList('flex')}>
            <CustomTextInput
              paddingVertical={5}
              label={translate(label ? label : '')}
                placeholder={translate('enter_here')}
              input={optionName}
              setInput={input => {
                handleTextChange(input);
                handleValueChange(label, input);
              }}
              autoCapitalize={'words'}
              // error={inputError?.name}
              handleFocus={handleFocus}
              handleBlur={handleBlur}
              error={error}
            />
          </View>
        )}

        {/* filtered recommendations  */}
        <View style={[{flexDirection: 'row', gap: 10}]}>
          <View style={[styles.option, {display: visibleList}]}>
            {filtsuggestions &&
              filtsuggestions.map((item, index) => {
                return (
                  <TouchableOpacity
                  key={index}
                    onPress={() => {
                      setoptionName(item),
                        setvisibleList('none'),
                        handleValueChange(label,item);
                    }}
                    style={[
                      {
                        marginHorizontal: 10,
                        paddingVertical: 10,
                        borderBottomWidth: 1,
                        borderColor: color.outline,
                      },
                    ]}>
                    <Text
                      style={[
                        textStyles.text_regular,
                        {textTransform: 'capitalize'},
                      ]}>
                      {translate(item)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
          </View>
        </View>

        {bottomBtn == false ? null : (
          <View style={[{justifyContent: 'flex-end'}]}></View>
        )}
      </View>
    );
}
const styles = StyleSheet.create({


    inputErrorText: { marginLeft: 5, color: color.primary },

    singleVarient: {
        width: 80,
        // minWidth: 80,
        padding: 10,

    },
    option: {
        flex: 1,
        // maxHeight: 50,
        // borderBottomWidth: 3,
        // paddingBottom:20, 
        borderWidth:1.5, 
        borderColor:color.outline,
        borderRadius:15,
        marginBottom:15, 
        
    },
})
export default FilterInput