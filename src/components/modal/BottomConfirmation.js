import React, { useEffect, useState } from 'react'
import { StyleSheet, Text, View, Modal, Pressable, Image, TouchableOpacity, Alert } from 'react-native';
import { scale } from 'react-native-size-matters';
import { color, textStyles } from '../../styles/Styles';
// import { Iconify } from 'react-native-iconify';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Button from '../Button/Button';


function BottomConfirmation({

  modalVisible,
  setModalVisible,
  message,



  innerModal,
  confirmText,
  declineText,
  handleDecline,
  handeAccept,
}) {
 

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible}
      onRequestClose={() => {
        setModalVisible(!modalVisible);
      }}>
      <Pressable
        style={styles.centeredView}
        onPress={() => setModalVisible(!modalVisible)}>
        {innerModal ? (
          innerModal
        ) : (
          <Pressable style={styles.modalView}>
            <View>
                <View style={[{alignItems:"center"}]}>
                    <View style={[{backgroundColor:color.outline, height:4, width:100, marginBottom:25}]}></View>
                </View>
              <Text style={[textStyles.text_regular, {textAlign: 'center'}]}>
                {message}
              </Text>
              <View
                style={[
                  {
                    flexDirection: 'row',
                    width: '100%',
                    justifyContent: 'space-between',
                  },
                ]}>
                <View style={[{width: '48%', paddingVertical: 20}]}>
                  <Button
                    theme={'secondary'}
                    label={declineText ? declineText : 'no'}
                    outlineColor={color.red}
                    textcolor={color.red}
                    height={40}
                    onPress={handleDecline}
                  />
                </View>
                <View style={[{width: '48%', paddingVertical: 20}]}>
                  <Button
                    theme={'primary'}
                    label={confirmText ? confirmText : 'yes'}
                    btnBG={color.green}
                    height={40}
                    onPress={ handeAccept}
                  />
                </View>
              </View>
            </View>
          </Pressable>
        )}
      </Pressable>
    </Modal>
  );
}
const styles = StyleSheet.create({

    centeredView: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: color.darkTransparent,
        

    },

    modalView: {
        // marginHorizontal: scale(62),
        width: '100%',
        backgroundColor: 'white',
        // borderTopLeftRadius: 20,
        borderTopEndRadius:15,
        borderTopStartRadius:15,
        padding: 30,
        paddingTop:15,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
      
       

    },
    selected: {
        padding: 2,
        width: 30,
        height: 30, 
        alignItems:"center",
        justifyContent:"center"
    },
    checked: {
        padding: 2,
        width: 25,
        height: 25, 
        alignItems:"center",
        justifyContent:"center"
    },
    box: {
        width: 25,
        height: 25, 
        borderWidth: 2,
        borderColor: color.outline
    }

});
export default BottomConfirmation;