import React, { useContext } from 'react'
import { Text, View } from 'react-native'
import { PreferenceContext } from '../../../../../Hooks/useContext/Preference'
import { color, textStyles } from '../../../../../styles/Styles'
import Radio from '../../../../../components/Select/Radio'

function Payment({candidateData, selected,  setSelectedPayment, flex}) {
  const {translate} = useContext(PreferenceContext);
  console.log({candidateData: candidateData});
  return (
    <View>
      <Text
        style={[
          textStyles.text_regular,
          {backgroundColor: color.white_primary, padding: 5, marginBottom:10},
        ]}>
        {translate('commission_payment_reference')}
      </Text>
      <Radio
        data={[
          {id: 1, name: 'payment_when_registering'},
          {id: 2, name: 'payment_after_hired'},
        ]}
        selected={candidateData?.payment?.id}
        setSelected={setSelectedPayment}
      />
    </View>
  );
}

export default Payment