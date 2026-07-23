/**
 * Step 3 (new): Candidate Verification
 * Agent uploads: Fayda National ID, Medical Certificate, TB Test
 * Updates TrustScoreContext with identity + health scores
 */
import React, {useContext, useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Image, Alert} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchImageLibrary} from 'react-native-image-picker';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../../../components/Input/CustomDropDown';
import TrustScoreBar from '../../../../../components/TrustScore/TrustScoreBar';
import {TrustScoreContext} from '../../../../../Hooks/useContext/TrustScoreContext';

const ID_TYPES = [
  {id:1, name:'Fayda (National ID)'},
  {id:2, name:'Kebele ID'},
  {id:3, name:'Passport'},
  {id:4, name:'Driving Licence'},
];

const TB_RESULTS  = [{id:1,name:'Negative'},{id:2,name:'Positive'},{id:3,name:'Inconclusive'}];
const HEALTH_STATUS = [{id:1,name:'Fit for Work'},{id:2,name:'Fit with Conditions'},{id:3,name:'Pending'}];

export default function CandidateVerification({
  candidateData, setcandidateData, inputError, handleValueChange,
}) {
  const {getScore} = useContext(TrustScoreContext);
  const candidateId = candidateData.temp_id || 'new_candidate';
  const {total, breakdown} = getScore(candidateId);

  const set = (k, v) => setcandidateData(p => ({...p, [k]: v}));

  const pickImage = async (field) => {
    try {
      const res = await launchImageLibrary({mediaType:'photo', selectionLimit:1});
      if (res.assets?.[0]) {
        if (res.assets[0].fileSize > 5 * 1024 * 1024) {
          Alert.alert('File too large', 'Please select an image under 5 MB.');
          return;
        }
        set(field, res.assets[0].uri);
      }
    } catch (e) { console.log(e); }
  };

  const PhotoBox = ({label, field, required}) => (
    <View style={{marginBottom:10}}>
      <Text style={[textStyles.text_regular_gray, {fontSize:scale(12), marginBottom:4, textTransform:'capitalize'}]}>
        {label}{required ? ' *' : ''}
      </Text>
      <TouchableOpacity
        style={[styles.photoBox, inputError?.[field] && {borderColor:color.red}]}
        onPress={() => pickImage(field)}>
        {candidateData[field] ? (
          <>
            <Image source={{uri:candidateData[field]}} style={styles.photoPreview} resizeMode="cover" />
            <View style={styles.changeOverlay}>
              <Text style={[{color:color.white, fontSize:scale(10), fontFamily:'Kanit-Regular'}]}>Change</Text>
            </View>
          </>
        ) : (
          <View style={styles.photoPlaceholder}>
            <MaterialCommunityIcons name="camera-plus-outline" size={26} color={color.outline} />
            <Text style={[textStyles.text_regular_gray, {fontSize:scale(11), marginTop:4}]}>Tap to upload</Text>
          </View>
        )}
      </TouchableOpacity>
      {inputError?.[field] && (
        <Text style={styles.errorText}>{inputError[field]}</Text>
      )}
    </View>
  );

  return (
    <View>
      {/* Score preview */}
      <View style={styles.scoreCard}>
        <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginBottom:8}]}>
          Verification Progress
        </Text>
        <TrustScoreBar label="Identity (25 pts)"   score={breakdown.identity} maxScore={25} barColor="#3680E1" />
        <TrustScoreBar label="Health (15 pts)"     score={breakdown.health}   maxScore={15} barColor="#E91E63" />
        <View style={styles.totalRow}>
          <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
            Verification contributes {breakdown.identity + breakdown.health}/40 pts to Trust Score
          </Text>
        </View>
      </View>

      {/* ── National ID Section ── */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="card-account-details-outline" size={18} color="#3680E1" />
          <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginLeft:7, color:'#3680E1'}]}>
            National ID Verification (Fayda ID)
          </Text>
        </View>

        <CustomDropDown
          label="id_type"
          data={ID_TYPES}
          currentSelected={candidateData.verification_id_type}
          setSelected={v => set('verification_id_type', v)}
          PlaceHolders="Select ID type"
        />
        <CustomTextInput
          label="id_number"
          placeholder="Enter Fayda ID / National ID number"
          input={candidateData.id_num}
          setInput={v => set('id_num', v)}
          error={inputError?.id_num}
        />
        <CustomTextInput
          label="full_legal_name"
          placeholder="As on ID card"
          input={candidateData.legal_name || ''}
          setInput={v => set('legal_name', v)}
          autoCapitalize="words"
          optional
        />
        <CustomTextInput
          label="date_of_birth"
          placeholder="DD/MM/YYYY"
          input={candidateData.date_of_birth || ''}
          setInput={v => set('date_of_birth', v)}
          keyboardType="numbers-and-punctuation"
          optional
        />
        <View style={styles.photoRow}>
          <View style={{flex:1}}>
            <PhotoBox label="ID Front Photo *" field="id_front_photo" required />
          </View>
          <View style={{flex:1}}>
            <PhotoBox label="ID Back Photo" field="id_back_photo" />
          </View>
        </View>

        {/* Verification checkboxes */}
        {[
          {key:'id_verified',      label:'ID verified & matches records',  pts:10},
          {key:'address_verified', label:'Address verified via kebele',     pts:5},
          {key:'criminal_clean',   label:'Criminal record check passed',    pts:5},
        ].map((item,i) => (
          <TouchableOpacity
            key={i}
            style={styles.checkRow}
            onPress={() => set(item.key, !candidateData[item.key])}>
            <View style={[styles.checkbox,
              candidateData[item.key] && {backgroundColor:color.primary, borderColor:color.primary}]}>
              {candidateData[item.key] && <AntDesign name="check" size={12} color={color.white} />}
            </View>
            <Text style={[textStyles.text_regular, {flex:1, marginLeft:8, fontSize:scale(13)}]}>
              {item.label}
            </Text>
            <Text style={[{fontSize:scale(11), color:color.primary, fontFamily:'Kanit-Regular'}]}>
              +{item.pts} pts
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Health Section ── */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <MaterialCommunityIcons name="heart-pulse" size={18} color="#E91E63" />
          <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginLeft:7, color:'#E91E63'}]}>
            Health Verification
          </Text>
        </View>

        <PhotoBox label="Medical Certificate *" field="medical_cert_photo" required />
        <CustomTextInput
          label="medical_cert_date"
          placeholder="DD/MM/YYYY"
          input={candidateData.medical_cert_date || ''}
          setInput={v => set('medical_cert_date', v)}
          keyboardType="numbers-and-punctuation"
          optional
        />
        <CustomDropDown
          label="health_status"
          data={HEALTH_STATUS}
          currentSelected={candidateData.health_status}
          setSelected={v => set('health_status', v)}
          PlaceHolders="Select health assessment result"
        />
        <CustomTextInput
          label="clinic_hospital_name"
          placeholder="Licensed Ethiopian clinic/hospital"
          input={candidateData.clinic_name || ''}
          setInput={v => set('clinic_name', v)}
          optional
        />

        <PhotoBox label="TB Test Document" field="tb_test_photo" />
        <CustomDropDown
          label="tb_test_result"
          data={TB_RESULTS}
          currentSelected={candidateData.tb_result}
          setSelected={v => set('tb_result', v)}
          PlaceHolders="TB test result"
        />

        {[
          {key:'medical_cert_valid',  label:'Medical certificate current & valid',  pts:5},
          {key:'tb_test_negative',    label:'TB test negative (required for live-in)', pts:5},
          {key:'first_aid_certified', label:'First aid certification',               pts:2},
        ].map((item,i) => (
          <TouchableOpacity
            key={i}
            style={styles.checkRow}
            onPress={() => set(item.key, !candidateData[item.key])}>
            <View style={[styles.checkbox,
              candidateData[item.key] && {backgroundColor:'#E91E63', borderColor:'#E91E63'}]}>
              {candidateData[item.key] && <AntDesign name="check" size={12} color={color.white} />}
            </View>
            <Text style={[textStyles.text_regular, {flex:1, marginLeft:8, fontSize:scale(13)}]}>
              {item.label}
            </Text>
            <Text style={[{fontSize:scale(11), color:'#E91E63', fontFamily:'Kanit-Regular'}]}>
              +{item.pts} pts
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Privacy note */}
      <View style={styles.privacyNote}>
        <MaterialCommunityIcons name="shield-lock-outline" size={15} color={color.primary} />
        <Text style={[textStyles.text_regular, {fontSize:scale(11), flex:1, marginLeft:7, color:color.textGray}]}>
          All ID and health data is encrypted. Worker's name and phone will NOT be shared with households until a contract is initiated.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scoreCard: {
    backgroundColor:color.white_primary, borderRadius:12, padding:12, marginBottom:12,
  },
  totalRow: {marginTop:6},
  section: {
    backgroundColor:color.white, borderRadius:12, padding:14, marginBottom:12,
    borderWidth:1, borderColor:color.light_primary,
  },
  sectionHead: {flexDirection:'row', alignItems:'center', marginBottom:12},
  photoRow: {flexDirection:'row', gap:10},
  photoBox: {
    borderWidth:1.5, borderColor:color.outline, borderRadius:10,
    height:100, overflow:'hidden', borderStyle:'dashed', position:'relative',
  },
  photoPreview: {width:'100%', height:'100%'},
  photoPlaceholder: {flex:1, alignItems:'center', justifyContent:'center'},
  changeOverlay: {
    position:'absolute', bottom:0, left:0, right:0,
    backgroundColor:'rgba(0,0,0,0.45)', alignItems:'center', paddingVertical:3,
  },
  checkRow: {
    flexDirection:'row', alignItems:'center',
    paddingVertical:10, borderBottomWidth:1, borderColor:'#F4F6FB',
  },
  checkbox: {
    width:22, height:22, borderRadius:6, borderWidth:2,
    borderColor:color.outline, alignItems:'center', justifyContent:'center',
  },
  privacyNote: {
    flexDirection:'row', alignItems:'flex-start',
    backgroundColor:color.white_primary, borderRadius:10, padding:10, marginBottom:10,
  },
  errorText: {color:color.red, fontSize:scale(11), marginTop:3, fontFamily:'Kanit-Regular'},
});
