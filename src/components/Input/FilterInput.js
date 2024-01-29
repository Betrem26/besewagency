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
import React, {useContext, useEffect, useState} from 'react';
import { color, containerStyles, textStyles } from '../../styles/Styles';
import CustomTextInput from './CustomTextInput';
import Button from '../Button/Button';
import Entypo from 'react-native-vector-icons/Entypo';
import { PreferenceContext } from '../../Hooks/useContext/Preference';


function FilterInput({ editing,label, value, optionValues, handleValueChange, handleaaddvalue, data,bottomBtn , error
}) {
    const [optionName, setoptionName] = useState(value);
    const [visibleList, setvisibleList] = useState('none');
    const [unedit, setunedit] = useState(true);
    const [keyboard, setkeyboard] = useState(false);

    const {translate}=useContext(PreferenceContext)

console.log(value);

    const [suggestions, setSuggestions] = useState([
        'Color',
        'Size',
        'Condition',

    ]);
    const [filtsuggestions, setfiltsuggestions] = useState([]);





    useEffect(() => {
      const suggest = [];
      data &&
        data.map(value => {
          suggest.push(value);

        });

      setSuggestions(suggest);
      setfiltsuggestions(suggest);
    }, [data, optionName]);

    

    useEffect(() => {

        // handleValueChange(optionName);
        handleTextChange(optionName);

    }, [value, optionName]);
      useEffect(() => {
        // handleValueChange(optionName);
        // handleTextChange(optionName);
        setoptionName(value);
      }, [value]);

    const handleTextChange = value => {

        // setoptionName(value);
        // Filter and update the suggestions based on the user's input
        const filteredSuggestions = suggestions?.filter(suggestion =>
            suggestion?.toLowerCase().includes(value?.toLowerCase()),
        );
        setfiltsuggestions(filteredSuggestions);
    };

    const handleFocus = () => {
        const suggest = []
        data && data.map((value) => {
            suggest.push(value)
        })
        setSuggestions(suggest)
        setfiltsuggestions(suggest)
        setvisibleList('flex')
        setunedit(!unedit)
Keyboard.dismiss;

    }
    const handleBlur=()=>{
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
                  setoptionName(input);
                handleValueChange(label,input);
             
              }}
              autoCapitalize={'words'}
              // error={inputError?.name}
              handleFocus={() => handleFocus()}
              error={error}
              // handleBlur={() => handleBlur()}
           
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