import React, {useContext} from 'react';
import {View, Text, TouchableOpacity, Image, StyleSheet} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary} from 'react-native-image-picker';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import CustomDropDown  from '../../../../../components/Input/CustomDropDown';
import {PreferenceContext} from '../../../../../Hooks/useContext/Preference';

const ID_TYPES = [{id:1,name:'National ID'},{id:2,name:'Kebele ID'},{id:3,name:'Passport'},{id:4,name:'Driving Licence'}];
const YES_NO   = [{id:1,name:'Yes'},{id:2,name:'No'}];

export default function Step2Identity({candidate, set}) {
  const {translate} = useContext(PreferenceContext);
  const pick = async (field) => {
    const res = await launchImageLibrary({mediaType:'photo', selectionLimit:1});
    if (res.assets?.[0]) set(field, res.assets[0].uri);
  };
  const PhotoBox = ({label, field}) => (
    <TouchableOpacity style={s.photoBox} onPress={()=>pick(field)}>
      {candidate[field]
        ? <Image source={{uri:candidate[field]}} style={s.photoImg} resizeMode="cover" />
        : <View style={s.photoPlaceholder}>
            <MaterialCommunityIcons name="camera-plus-outline" size={24} color={color.outline}/>
            <Text style={[textStyles.text_regular_gray,{fontSize:scale(10),marginTop:4}]}>{label}</Text>
          </View>}
    </TouchableOpacity>
  );
  return (
    <View>
      <View style={s.card}>
        <SectionHead icon="card-account-details-outline" color="#9C27B0" label="National ID Details" />
        <CustomDropDown label="id_type" data={ID_TYPES} currentSelected={candidate.id_type}
          setSelected={v=>set('id_type',v)} PlaceHolders="Select ID type" />
        <CustomTextInput label="id_number" placeholder={translate('enter_here')}
          input={candidate.id_num} setInput={v=>set('id_num',v)} />
        <CustomTextInput label="id_expiry_date" placeholder="DD/MM/YYYY (optional)"
          input={candidate.id_expiry} setInput={v=>set('id_expiry',v)} keyboardType="numbers-and-punctuation" optional />
        <View style={s.row}>
          <View style={{flex:1}}><PhotoBox label="Front of ID *" field="id_front_photo"/></View>
          <View style={{flex:1}}><PhotoBox label="Back of ID" field="id_back_photo"/></View>
        </View>
      </View>
      <View style={s.card}>
        <SectionHead icon="shield-check-outline" color="#4CAF50" label="Verification Status" />
        <CustomDropDown label="criminal_record_check_passed" data={YES_NO}
          currentSelected={candidate.criminal_record_clean ? YES_NO[0] : null}
          setSelected={v=>set('criminal_record_clean', v.name==='Yes')}
          PlaceHolders="Select" />
        <CustomDropDown label="address_verified_by_kebele" data={YES_NO}
          currentSelected={candidate.address_verified ? YES_NO[0] : null}
          setSelected={v=>set('address_verified', v.name==='Yes')}
          PlaceHolders="Select" />
      </View>
      <View style={s.infoBox}>
        <MaterialCommunityIcons name="shield-lock-outline" size={16} color={color.primary}/>
        <Text style={[textStyles.text_regular,{fontSize:scale(11),flex:1,marginLeft:8,color:color.textGray}]}>
          ID data is encrypted. Household users only see a reference code — full details remain with the agency.
        </Text>
      </View>
    </View>
  );
}
const SectionHead = ({icon, color:c, label}) => (
  <View style={s.head}>
    <MaterialCommunityIcons name={icon} size={18} color={c}/>
    <Text style={[textStyles.text_Bold,{fontSize:scale(13),marginLeft:8,color:c}]}>{label}</Text>
  </View>
);
const s = StyleSheet.create({
  card:    {backgroundColor:color.white,borderRadius:14,padding:14,marginBottom:12,elevation:2},
  head:    {flexDirection:'row',alignItems:'center',marginBottom:12,paddingBottom:8,borderBottomWidth:1,borderColor:color.light_primary},
  row:     {flexDirection:'row',gap:10,marginTop:8},
  photoBox:{flex:1,height:100,borderWidth:1.5,borderColor:color.outline,borderRadius:10,overflow:'hidden',borderStyle:'dashed'},
  photoImg:{width:'100%',height:'100%'},
  photoPlaceholder:{flex:1,alignItems:'center',justifyContent:'center'},
  infoBox: {flexDirection:'row',alignItems:'flex-start',backgroundColor:color.white_primary,borderRadius:10,padding:12,marginBottom:12},
});
