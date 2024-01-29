import React, { useContext, useEffect, useState } from 'react'
import {View, TouchableOpacity, Text, ScrollView, Dimensions} from 'react-native';
import { color, textStyles } from '../../styles/Styles';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import { scale } from 'react-native-size-matters';
import CustomModal from '../modal/CustomModal';
import CustomTextInput from './CustomTextInput';
import Button from '../Button/Button';

function MultiSelect({items, onSelect, currentSelected, match, education,job}) {
  const {translate} = useContext(PreferenceContext);
  const [selected, setSelected] = useState(currentSelected);
  const [itemsList, setItemsList] = useState(items);
  const [newItem, setnewItem] = useState('');
  const [addModal, setaddModal] = useState(false);

console.log({selected: selected});
console.log({selectedssss: currentSelected});

console.log({'itemsList': itemsList});


  // useEffect(() => {
  //   const substring = ', ';
  //   console.log("object");
  //   console.log({'currentSelected': currentSelected.includes(substring)});
  //   currentSelected && currentSelected.includes(', ')
  //     ? setSelected(currentSelected.split(', '))
  //     : currentSelected==''?setSelected([]):setSelected([currentSelected]);
  // }, [job]);

  useEffect(() => {
   setSelected([])
  }, [job]);

  useEffect(() => {
    // currentSelected.length > 1 &&
    //   currentSelected?.split(', ').forEach(item => {
    //     if (!itemsList.includes(item)) {
    //       setItemsList(prevItemsList => [...prevItemsList, item]);
    //     }
    //   });
    if(education==true){
    setSelected([itemsList.join(', ')]);
    }
  }, [newItem]);

  
  const Select = index => {
    if (selected == null) {
      setSelected([index]);
    } else {
      setSelected(prevSelected => {
        if (prevSelected?.includes(index)) {
          // Item is already selected, remove it from the selected list
          return prevSelected.filter(item => item !== index);
        } else {
          // Item is not selected, append it to the selected list
          return [...prevSelected, index];
        }
      });
    }

    onSelect([...selected, index]);
  };

  // useEffect(() => {
  //   onSelect(selected);
  // }, [selected]);

  return (
    <View>
      <View
        style={[
          {
            flexDirection: 'row',
            gap: 10,
            minWidth: '100%',
            justifyContent: 'center',
            flexWrap: 'wrap',
          },
        ]}>
        {itemsList &&
          itemsList.map((item, index) => {
            return (
              <TouchableOpacity
                style={[
                  {
                    backgroundColor: selected?.includes(item)
                      ? match
                        ? color.yellow
                        : color.primary
                      : color.white,
                    width: 'fit-content',
                    paddingHorizontal: 15,
                    paddingVertical: 5,
                    borderRadius: 20,
                    borderWidth: selected?.includes(item) ? 0 : 0.5,
                    borderColor: color.primary,
                    width: match ? '100%' : 'auto',
                  },
                ]}
                onPress={() => education==true?null:Select(item)}
                key={index}>
                <Text
                  style={[
                    textStyles.text_regular,
                    {
                      color: selected?.includes(item)
                        ? color.white
                        : color.textBlack,
                      textTransform: 'capitalize',
                      fontSize: scale(14),
                    },
                  ]}>
                  {translate(item)}
                  {match
                    ? ''
                    : selected && selected?.includes(index)
                    ? ' -'
                    : ' +'}
                </Text>
              </TouchableOpacity>
            );
          })}
        <TouchableOpacity
          style={[
            {
              backgroundColor: color.green,

              width: 'fit-content',
              paddingHorizontal: 15,
              paddingVertical: 5,
              borderRadius: 20,
              borderWidth: 0.5,
              borderColor: color.primary,
              width: match ? '100%' : 'auto',
            },
          ]}
          onPress={() => {
            setaddModal(true);
          }}>
          <Text
            style={[
              textStyles.text_regular,
              {color: color.white, textTransform: 'capitalize'},
            ]}>
            {translate('add_new')}
          </Text>
        </TouchableOpacity>
        <CustomModal
          modalVisibility={addModal}
          setModalVisibility={setaddModal}
          innerModal={
            <View style={[{width: Dimensions.get('window').width - 100}]}>
              <CustomTextInput
                placeholder={'enter_here'}
                paddingVertical={5}
                input={newItem}
                setInput={text => {
                  setnewItem(text);
                }}
              />
              <View
                style={[
                  {flexDirection: 'row', justifyContent: 'space-between'},
                ]}>
                <View style={[{width: '49%'}]}>
                  <Button
                    label={'add'}
                    theme={'primary'}
                    onPress={() => {
                      setItemsList(prevItemsList => [
                        ...prevItemsList,
                        newItem,
                      ]),
                        setnewItem('');
                      setaddModal(false);
                    }}
                  />
                </View>
                <View style={[{width: '49%'}]}>
                  <Button
                    label={'cancel'}
                    theme={'primary'}
                    onPress={() => {
                      setnewItem('');
                      setaddModal(false);
                    }}
                  />
                </View>
              </View>
            </View>
          }
        />
      </View>
    </View>
  );
}

export default MultiSelect