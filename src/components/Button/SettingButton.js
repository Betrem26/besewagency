import React, { useContext } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import FontAwesome from 'react-native-vector-icons/FontAwesome'
import Fontisto from 'react-native-vector-icons/Fontisto'

import { PreferenceContext } from '../../Hooks/useContext/Preference'
import { color, textStyles } from '../../styles/Styles'


function SettingButton({toggle,toggleActive,onPress,label,padding}) {
    const {translate}=useContext(PreferenceContext)
  return (
   <View>
    <TouchableOpacity onPress={onPress} style={[{flexDirection:'row', alignItems:'center', justifyContent:'space-between', padding:padding?padding:10, backgroundColor:color.Neutral_90, borderRadius:15}]}>
        <Text style={[textStyles.text_Bold,{textTransform:'capitalize',flex:1,paddingRight:20}]}>{translate(label)}</Text>
        {toggle?<Fontisto name={toggleActive?"toggle-on":"toggle-off"} size={35} color={toggleActive?color.green:color.outline} />:<FontAwesome name="angle-right" size={30} color="black" />}
        
    </TouchableOpacity>
   </View>
  )
}

export default SettingButton