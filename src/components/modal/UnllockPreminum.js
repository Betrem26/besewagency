import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import React from 'react';
import Button from '../Button/Button';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';

const UnlockPremium = ({modalVisibility, setModalVisibility, modalParam}) => {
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
            // alignItems: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
          }}>
          {/* Inner Modal Part  */}
          <TouchableWithoutFeedback>
            <View style={styles.innerContainer}>
              <Text
                style={[
                  textStyles.text_regular,
                  {textAlign: 'center', fontSize: scale(18), marginTop: 5, color:color.primary, textTransform:'capitalize'},
                ]}>
                {modalParam?.title}
              </Text>
              <Text
                style={[
                  textStyles.text_regular,
                  {textAlign: 'center', marginTop: 5},
                ]}>
                {modalParam?.message}
              </Text>
              <View style={{flexDirection: 'row', gap: 15, marginTop: 30}}>
                <View style={{flex: 1}}>
                  <Button
                    theme={'primary'}
                    label={modalParam?.accept}
                    height={45}
                    onPress={modalParam?.handleAccept}
                  />
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  innerContainer: {
    backgroundColor: '#fff',
    maxWidth: 300,
    width: '100%',
    alignSelf: 'center',
    paddingVertical: 30,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
});

export default UnlockPremium;
