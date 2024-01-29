import React, { useContext } from 'react'
import CustomModal from './CustomModal';
import {  Text, View } from 'react-native';
import { color, textStyles } from '../../styles/Styles';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import Button from '../Button/Button';

function ConfirmationModal({
  modalVisibility,
  setModalVisibility,
  decline,
  accept,message
}) {
  const {translate} = useContext(PreferenceContext);
  return (
    <CustomModal
      modalVisibility={modalVisibility}
      setModalVisibility={setModalVisibility}
      innerModal={
        <View style={[{}]}>
          <Text
            style={[
              textStyles.text_Bold,
              {
                textTransform: 'capitalize',
                textAlign: 'center',
                padding: 10,
                fontSize: 18,
              },
            ]}>
            {translate(message)} ?
          </Text>
          <View
            style={[
              {
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingTop: 20,
              },
            ]}>
            <View style={[{width: '48%'}]}>
              <Button
                onPress={() => setModalVisibility(false)}
                label={'no'}
                theme={'primary'}
                btnBG={color.red}
              />
            </View>
            <View style={[{width: '48%'}]}>
              <Button
                onPress={accept}
                label={'yes'}
                theme={'primary'}
                btnBG={color.green}
              />
            </View>
          </View>
        </View>
      }
    />
  );
}

export default ConfirmationModal