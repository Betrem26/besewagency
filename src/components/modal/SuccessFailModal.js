import {
  View,
  Text,
  TouchableWithoutFeedback,
  TouchableOpacity,
  Modal,
  Dimensions,

} from 'react-native';
import React, { useContext } from 'react';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color, textStyles} from '../../styles/Styles';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import { scale } from 'react-native-size-matters';


const SuccessFailModal = ({
  modalVisibility = false,
  setModalVisibility,
  message,
  fail,
  confettiCondition,
  onConfettiStop,
  title,
  id,
  handleClose
}) => {

  const {translate}=useContext(PreferenceContext)
  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={modalVisibility}
      onRequestClose={() => {
        setModalVisibility(!modalVisibility);
      }}>
      {/* Outer Modal Part  */}
      <TouchableWithoutFeedback
        onPress={handleClose?handleClose:() =>{handleClose, setModalVisibility(false)}}>
       

          
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            // alignItems: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
          }}>
          {/* Inner Modal Part  */}
          <TouchableWithoutFeedback>
            <View
              style={{
                backgroundColor: 'white',

                Width: Dimensions.get('window').width,

                borderRadius: 10,
                shadowColor: '#000',
                elevation: 15,

                margin: 20,
              }}>
              <View
                style={[
                  {
                    Width: Dimensions.get('window').width,

                    backgroundColor: fail ? 'red' : color.green,
                    borderTopLeftRadius: 10,
                    borderTopRightRadius: 10,
                    flexDirection: 'row',
                    padding: 20,
                    justifyContent: 'space-between',
                  },
                ]}>
                <View style={[{flexDirection: 'row', gap: 5}]}>
                  <AntDesign
                    name={fail ? 'closecircle' : 'checkcircle'}
                    size={25}
                    color={color.white}
                  />
                  <Text
                    style={[
                      textStyles.text_Bold,
                      {
                        textTransform: 'capitalize',
                        color: 'white',
                        fontSize: 20,
                        width:Dimensions.get('window').width/2
                      },
                    ]}>
                    {translate(title)}
                  </Text>
                </View>

                <View style={[{flexDirection: 'row', gap: 10}]}>
                  {fail || !id ? null : (
                    <TouchableOpacity onPress={() => {}}>
                      <AntDesign name="sharealt" size={24} color="white" />
                    </TouchableOpacity>
                  )}
                  {fail || !id ? null : (
                    <TouchableOpacity onPress={() => {}}>
                      <AntDesign name="download" size={24} color="white" />
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={handleClose?handleClose:() =>{handleClose, setModalVisibility(false)}}>
                    <AntDesign name="close" size={24} color="white" />
                  </TouchableOpacity>
                </View>
              </View>
              <View
                style={{
                  padding: 20,
                }}>
                <Text
                  style={[
                    textStyles.text_regular_gray,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate('message')}
                </Text>
                <Text
                  style={[
                    textStyles.text_regular,
                    {
                     
                    },
                  ]}>
                  {message}
                </Text>

                <Text style={[textStyles.text_regular]}>{id}</Text>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default SuccessFailModal;
