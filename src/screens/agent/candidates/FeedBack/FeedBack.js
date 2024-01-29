import React from 'react'
import { ScrollView, TouchableOpacity, View } from 'react-native'
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import { color, textStyles } from '../../../../styles/Styles';

function FeedBack() {
  return (
    <View style={[{flex:1}]}>
      <TransparentNav
        back={true}
        backLabel={'provide_feedback'}
        rightBtns={
          <View>
            <TouchableOpacity>
              <Text
                style={[
                  textStyles.text_Bold,
                  {color: color.green, fontSize: 20},
                ]}>
                {translate('Save')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
      <ScrollView contentContainerStyle={[{flex:1, backgroundColor:color.white}]}>

      </ScrollView>
    </View>
  );
}

export default FeedBack