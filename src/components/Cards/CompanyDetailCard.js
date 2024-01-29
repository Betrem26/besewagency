import React from 'react'
import {  Text, View } from 'react-native'
import { color, textStyles } from '../../styles/Styles'
import Button from '../Button/Button';

function CompanyDetailCard() {
  return (
    <View
      style={[
        {backgroundColor: color.white_primary, marginVertical: 5, padding: 10},
      ]}>
      <Text
        style={[
          textStyles.text_regular,
          {textTransform: 'capitalize', color: color.blue_black},
        ]}>
        customer serviece representative
      </Text>
      <View
        style={[
          {
            flexDirection: 'row',
            justifyContent: 'space-between',
            width: '100%',
            flex: 1,
            paddingVertical: 5,
          },
        ]}>
        <View
          style={[
            {flexDirection: 'row', justifyContent: 'space-between', gap: 10},
          ]}>
          <View style={[{}]}>
            <Text style={[textStyles.text_regular, {}]}>full time</Text>
            <Text style={[textStyles.text_regular, {}]}>female</Text>
          </View>
          <View style={[{}]}>
            <Text style={[textStyles.text_regular, {}]}>addis ababa</Text>
            <Text style={[textStyles.text_regular, {}]}>education:10</Text>
          </View>
        </View>
        <View style={[{width: 150}]}>
          <Button label={'verify_job'} height={30} />
        </View>
      </View>

      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 5,
            paddingVertical: 5,
          },
        ]}>
        <Text style={textStyles.text_regular}>Skills: </Text>

        <Text
          style={[
            textStyles.text_regular,
            {
              color: color.primary,
              borderWidth: 1,
              padding: 2,
              borderRadius: 20,
              paddingHorizontal: 15,
              width: 'auto',
              borderColor: color.primary,
            },
          ]}>
          communiations
        </Text>
      </View>

      <View>
        <Text style={textStyles.text_regular}>Description:</Text>
        <Text style={textStyles.text_regular}>
          Provide outstanding customer service via phone, email, and live chat.
          Address customer inquiries, concerns, and product-related questions
          promptly and professionally. Assist customers in navigating our
          products/services, providing guidance and troubleshooting as needed.
        </Text>
      </View>

      <View
        style={[
          {
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
          },
        ]}>
        <Text style={[textStyles.text_regular, {color: color.primary}]}>
          Deadline: Nov 10
        </Text>
        <Text style={[textStyles.text_regular, {color: color.primary}]}>
          vacancies:10
        </Text>
        <Text style={[textStyles.text_regular, {color: color.primary}]}>
          5,000 ET
        </Text>
        <Text style={[textStyles.text_regular, {color: color.primary}]}>
          Requires point of contact
        </Text>
      </View>
    </View>
  );
}

export default CompanyDetailCard