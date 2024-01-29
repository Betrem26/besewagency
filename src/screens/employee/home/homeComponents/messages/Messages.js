import React from 'react'
import { Text, View } from 'react-native'
import TransparentNav from '../../../../../components/TopNavigation/TransparentNav/TransparentNav'

function Messages() {
  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <TransparentNav back={true} backLabel={'messages'} />
      <View style={[{padding:20}]}>
        <Text>messages screen</Text>
      </View>
    </View>
  );
}

export default Messages