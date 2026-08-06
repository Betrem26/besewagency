/**
 * TrainingScreen — Broker records worker training completions
 *
 * Broker asks the worker if they completed any training/certification.
 * Broker enters the training name, optionally uploads the certificate photo.
 * Updates worker trust score and uploads cert to party-service.
 *
 * No predefined course list — broker records what the worker actually did.
 */
import React, {useContext, useState, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, Image, TextInput, ActivityIndicator,
} from 'react-native';
import {color} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {PartyContext} from '../../../Hooks/useContext/PartyContext';
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';

export default function TrainingScreen({navigation, route}) {
  const {workerId, workerName} = route?.params || {};
  const {updateScoreData, getScoreData, loadScoreData} = useContext(TrustScoreContext);
  const {uploadDocument} = useContext(PartyContext);

  const existing = getScoreData(workerId || 'demo');

  // List of recorded trainings: [{name, certUri, date}]
  const [trainings, setTrainings] = useState(
    existing.completed_trainings || [],
  );

  const [trainingName, setTrainingName] = useState('');
  const [trainingPlace, setTrainingPlace] = useState('');
  const [trainerOrg, setTrainerOrg]       = useState('');
  const [certUri, setCertUri]             = useState('');
  const [isSaving, setIsSaving]           = useState(false);
  const [modal, setModal]                 = useState({visible:false, fail:false, title:'', message:''});

  React.useEffect(() => {
    if (workerId) loadScoreData(workerId).catch(() => {});
  }, [workerId, loadScoreData]);

  React.useEffect(() => {
    setTrainings(existing.completed_trainings || []);
  }, [workerId, existing.completed_trainings]);

  const pickCert = useCallback(() => {
    Alert.alert('Upload Certificate', 'Choose source:', [
      {
        text: '📷 Take Photo',
        onPress: async () => {
          try {
            const res = await launchCamera({mediaType:'photo', quality:0.8, saveToPhotos:false});
            if (res.assets?.[0]) setCertUri(res.assets[0].uri);
          } catch(_) {}
        },
      },
      {
        text: '🖼️ Choose from Gallery',
        onPress: async () => {
          try {
            const res = await launchImageLibrary({mediaType:'photo', selectionLimit:1});
            if (res.assets?.[0]) setCertUri(res.assets[0].uri);
          } catch(_) {}
        },
      },
      {text: 'Cancel', style: 'cancel'},
    ]);
  }, []);

  const handleAdd = async () => {
    const name = trainingName.trim();
    if (!name) {
      Alert.alert('Required', 'Enter the training or certification name.');
      return;
    }
    setIsSaving(true);
    try {
      // Upload certificate if provided
      if (certUri && workerId) {
        const safeKey = name.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 30);
        await uploadDocument(workerId, `training_${safeKey}`, certUri, `${safeKey}-cert.jpg`)
          .catch(() => {}); // best-effort — never block the record
      }

      const newEntry = {
        name,
        place:   trainingPlace.trim() || null,
        trainer: trainerOrg.trim()    || null,
        certUri: certUri              || null,
        date:    new Date().toLocaleDateString('en-GB'),
      };
      const updated = [...trainings, newEntry];
      setTrainings(updated);

      // Update trust score
      await updateScoreData(workerId || 'demo', {
        completed_trainings: updated,
        training_completed:  true,
        platform_engagement: Math.min(2, Math.floor(updated.length / 2)),
      });

      setTrainingName('');
      setTrainingPlace('');
      setTrainerOrg('');
      setCertUri('');
      setModal({
        visible: true, fail: false,
        title: 'Training Recorded ✓',
        message: `"${name}" recorded for ${workerName || 'worker'}.${certUri ? '\nCertificate photo uploaded.' : ''}\n\nTrust score updated.`,
      });
    } catch(err) {
      Alert.alert('Error', err?.message || 'Could not save. Try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = (idx) => {
    Alert.alert('Remove Training', 'Remove this training record?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Remove', style: 'destructive', onPress: async () => {
        const updated = trainings.filter((_, i) => i !== idx);
        setTrainings(updated);
        await updateScoreData(workerId || 'demo', {
          completed_trainings: updated,
          training_completed:  updated.length > 0,
          platform_engagement: Math.min(2, Math.floor(updated.length / 2)),
        });
      }},
    ]);
  };

  return (
    <View style={s.root}>
      <TransparentNav back backLabel="back" title="Training Records" />

      <ScrollView contentContainerStyle={s.scroll}>

        {/* Header */}
        <View style={s.header}>
          <MaterialCommunityIcons name="school-outline" size={22} color={color.primary}/>
          <View style={{flex:1, marginLeft:10}}>
            <Text style={s.headerTitle}>{workerName || 'Worker'}'s Training</Text>
            <Text style={s.headerSub}>
              {trainings.length > 0
                ? `${trainings.length} training${trainings.length > 1 ? 's' : ''} recorded`
                : 'No trainings recorded yet'}
            </Text>
          </View>
        </View>

        {/* How it works */}
        <View style={s.infoBox}>
          <MaterialCommunityIcons name="information-outline" size={16} color="#1D4ED8"/>
          <Text style={s.infoText}>
            Ask the worker if they completed any training or have a certificate.
            Record the name here and optionally upload a photo of the certificate.
            This increases their trust score.
          </Text>
        </View>

        {/* Add training form */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Record New Training</Text>

          <Text style={s.label}>Training / Certification Name *</Text>
          <View style={s.inputWrap}>
            <MaterialCommunityIcons name="certificate-outline" size={18} color="#9CA3AF"/>
            <TextInput
              style={s.input}
              value={trainingName}
              onChangeText={setTrainingName}
              placeholder="e.g. Professional Housekeeping, First Aid, Food Safety..."
              placeholderTextColor="#9CA3AF"
              autoCapitalize="words"
              returnKeyType="next"
            />
          </View>

          <Text style={s.label}>Training Place (optional)</Text>
          <View style={s.inputWrap}>
            <MaterialCommunityIcons name="map-marker-outline" size={18} color="#9CA3AF"/>
            <TextInput
              style={s.input}
              value={trainingPlace}
              onChangeText={setTrainingPlace}
              placeholder="e.g. Bole Health Center, Addis Ababa TVET..."
              placeholderTextColor="#9CA3AF"
              autoCapitalize="words"
              returnKeyType="next"
            />
          </View>

          <Text style={s.label}>Trainer / Organization (optional)</Text>
          <View style={s.inputWrap}>
            <MaterialCommunityIcons name="account-tie-outline" size={18} color="#9CA3AF"/>
            <TextInput
              style={s.input}
              value={trainerOrg}
              onChangeText={setTrainerOrg}
              placeholder="e.g. Ethiopian Red Cross, Dr. Alemu Bekele..."
              placeholderTextColor="#9CA3AF"
              autoCapitalize="words"
              returnKeyType="done"
            />
          </View>

          <Text style={s.label}>Certificate Photo (optional)</Text>
          <TouchableOpacity style={s.photoBox} onPress={pickCert}>
            {certUri ? (
              <>
                <Image source={{uri: certUri}} style={s.photoImg} resizeMode="cover"/>
                <View style={s.photoOverlay}>
                  <Text style={s.photoOverlayText}>Change</Text>
                </View>
              </>
            ) : (
              <View style={s.photoPlaceholder}>
                <MaterialCommunityIcons name="camera-plus-outline" size={28} color={color.outline}/>
                <Text style={s.photoHint}>Tap to take/upload certificate photo</Text>
              </View>
            )}
          </TouchableOpacity>
          {certUri ? (
            <TouchableOpacity onPress={() => setCertUri('')} style={s.removePhotoBtn}>
              <AntDesign name="close" size={12} color={color.red}/>
              <Text style={{fontSize:scale(11), color:color.red, fontFamily:'Kanit-Regular', marginLeft:4}}>
                Remove photo
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[s.addBtn, isSaving && {opacity:0.7}]}
            onPress={handleAdd}
            disabled={isSaving}>
            {isSaving
              ? <ActivityIndicator color="#fff" size="small"/>
              : <>
                  <AntDesign name="plus" size={16} color="#fff"/>
                  <Text style={s.addBtnText}>Record Training</Text>
                </>
            }
          </TouchableOpacity>
        </View>

        {/* Recorded trainings list */}
        {trainings.length > 0 && (
          <View style={s.card}>
            <Text style={s.sectionTitle}>Recorded Trainings ({trainings.length})</Text>
            {trainings.map((t, idx) => (
              <View key={idx} style={s.trainingRow}>
                <View style={s.trainingIconWrap}>
                  <MaterialCommunityIcons name="certificate" size={20} color={color.primary}/>
                </View>
                <View style={{flex:1, marginLeft:10}}>
                  <Text style={s.trainingName}>{t.name}</Text>
                  {t.place   ? <Text style={s.trainingMeta}>📍 {t.place}</Text>   : null}
                  {t.trainer ? <Text style={s.trainingMeta}>👤 {t.trainer}</Text> : null}
                  <Text style={s.trainingDate}>
                    Recorded {t.date}{t.certUri ? '  ·  📎 Certificate' : ''}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => handleRemove(idx)} hitSlop={{top:8,bottom:8,left:8,right:8}}>
                  <MaterialCommunityIcons name="trash-can-outline" size={18} color={color.outline}/>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {trainings.length === 0 && (
          <View style={s.emptyBox}>
            <MaterialCommunityIcons name="school-outline" size={48} color={color.outline}/>
            <Text style={s.emptyText}>No training recorded yet.{'\n'}Ask the worker and add their certifications above.</Text>
          </View>
        )}

      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => setModal(p => ({...p, visible:false}))}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root:    {flex:1, backgroundColor:'#fff'},
  scroll:  {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  header:  {flexDirection:'row', alignItems:'center', backgroundColor:'#fff',
    borderRadius:14, padding:14, marginBottom:12, elevation:2},
  headerTitle: {fontSize:scale(15), fontFamily:'Nunito-Bold', color:'#111827'},
  headerSub:   {fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#6B7280', marginTop:2},
  infoBox: {flexDirection:'row', alignItems:'flex-start', backgroundColor:'#EFF6FF',
    borderRadius:10, padding:12, marginBottom:14, borderWidth:1, borderColor:'#BFDBFE'},
  infoText:{flex:1, marginLeft:8, fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#1D4ED8', lineHeight:16},
  card:    {backgroundColor:'#fff', borderRadius:14, padding:16, marginBottom:14, elevation:2},
  sectionTitle: {fontSize:scale(14), fontFamily:'Nunito-Bold', color:color.primary, marginBottom:14},
  label:   {fontSize:scale(12), fontFamily:'Nunito-Bold', color:'#374151', marginBottom:6},
  inputWrap:{flexDirection:'row', alignItems:'center', gap:10, backgroundColor:'#F9FAFB',
    borderWidth:1.5, borderColor:'#E5E7EB', borderRadius:12, paddingHorizontal:12, marginBottom:14},
  input:   {flex:1, fontSize:scale(14), fontFamily:'Kanit-Regular', color:'#111827', paddingVertical:12},
  photoBox:{height:110, borderWidth:1.5, borderColor:color.outline, borderRadius:12,
    borderStyle:'dashed', overflow:'hidden', marginBottom:6, position:'relative'},
  photoImg:{width:'100%', height:'100%'},
  photoPlaceholder:{flex:1, alignItems:'center', justifyContent:'center', gap:6},
  photoHint:{fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#9CA3AF'},
  photoOverlay:{position:'absolute', bottom:0, left:0, right:0,
    backgroundColor:'rgba(0,0,0,0.45)', alignItems:'center', paddingVertical:4},
  photoOverlayText:{color:'#fff', fontSize:scale(10), fontFamily:'Kanit-Regular'},
  removePhotoBtn:{flexDirection:'row', alignItems:'center', alignSelf:'flex-end', marginBottom:10, paddingVertical:4},
  addBtn:  {flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8,
    backgroundColor:color.primary, borderRadius:12, paddingVertical:14, marginTop:4, elevation:4},
  addBtnText:{fontSize:scale(14), fontFamily:'Nunito-Bold', color:'#fff'},
  trainingRow:{flexDirection:'row', alignItems:'center', paddingVertical:12,
    borderBottomWidth:1, borderColor:'#F3F4F6'},
  trainingIconWrap:{width:36, height:36, borderRadius:18, backgroundColor:color.white_primary,
    alignItems:'center', justifyContent:'center'},
  trainingName:{fontSize:scale(13), fontFamily:'Nunito-Bold', color:'#111827'},
  trainingMeta:{fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#374151', marginTop:1},
  trainingDate:{fontSize:scale(11), fontFamily:'Kanit-Regular', color:'#6B7280', marginTop:2},
  emptyBox:{alignItems:'center', backgroundColor:'#fff', borderRadius:14,
    padding:40, elevation:2},
  emptyText:{fontSize:scale(13), fontFamily:'Kanit-Regular', color:'#6B7280',
    textAlign:'center', marginTop:10, lineHeight:20},
});
