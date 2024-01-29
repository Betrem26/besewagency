import {View, Modal, TouchableWithoutFeedback, ScrollView} from 'react-native';
import React from 'react';

function CustomModal({modalVisibility, setModalVisibility, innerModal, width}) {
  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={modalVisibility}
      onRequestClose={() => {
        setModalVisibility(!modalVisibility);
      }}>
      {/* Outer Modal Part  */}
      <TouchableWithoutFeedback onPress={() => setModalVisibility(false)}>
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            borderRadius: 10,
            padding: 20,
          }}>
          {/* Inner Modal Part  */}
          <TouchableWithoutFeedback>
            {innerModal ? (
              <View
                style={{
                  width: width ? width : '100%',
                  backgroundColor: '#fff',
                  borderRadius: 10,
                  justifyContent: 'center',
                  alignItems: 'center',
                  padding: 20,
                  maxHeight: 400,
                }}>
                <ScrollView contentContainerStyle={[{}]}>
                  {innerModal}
                </ScrollView>
              </View>
            ) : (
              <View
                style={{
                  width: '100%',
                  maxWidth: 250,
                  minHeight: 300,
                  backgroundColor: '#fff',
                  borderRadius: 10,
                }}></View>
            )}
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

export default CustomModal;
