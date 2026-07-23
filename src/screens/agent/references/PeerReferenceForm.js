/**
 * Layer 4: Peer References
 * Colleague references from other domestic workers
 * Updates: peer_refs_verified → +2 pts
 */
import React, {useContext, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Entypo from 'react-native-vector-icons/Entypo';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import StarRating from 'react-native-star-rating-widget';

const HOW_KNOWN = [
  {id: 1, name: 'Worked together'},
  {id: 2, name: 'Same agency'},
  {id: 3, name: 'Same neighbourhood'},
  {id: 4, name: 'Training classmates'},
  {id: 5, name: 'Other'},
];

const WORK_ETHIC = [
  {id: 1, name: 'Excellent'},
  {id: 2, name: 'Good'},
  {id: 3, name: 'Average'},
  {id: 4, name: 'Below average'},
];

const emptyPeer = () => ({
  full_name: '',
  phone: '+251',
  how_known: null,
  work_ethic: null,
  reliability_rating: 0,
  character_comments: '',
  verified: false,
  flag: null,
});

export default function PeerReferenceForm({candidateId, candidateName, onBack}) {
  const {translate} = useContext(PreferenceContext);
  const {updateScoreData, getScoreData} = useContext(TrustScoreContext);

  const existing = getScoreData(candidateId || 'demo');
  const saved = existing.peer_references || [emptyPeer(), emptyPeer()];
  const [refs, setRefs] = useState(saved.length >= 2 ? saved : [emptyPeer(), emptyPeer()]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  const setField = (i, k, v) => {
    setRefs(p => { const u = [...p]; u[i] = {...u[i], [k]: v}; return u; });
    setErrors(p => ({...p, [`${i}_${k}`]: ''}));
  };

  const validate = () => {
    const e = {};
    if (!refs[0].full_name)  e['0_full_name']  = 'Please enter peer name';
    if (!refs[0].phone || refs[0].phone === '+251')
                             e['0_phone']      = 'Please enter phone number';
    if (!refs[0].how_known)  e['0_how_known']  = 'Please select how they know each other';
    if (!refs[0].work_ethic) e['0_work_ethic'] = 'Please select work ethic';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // Fake detection: same phone across refs or very generic info
  const detectFake = (ref, allRefs) => {
    const duplicatePhone = allRefs.filter(r => r !== ref && r.phone === ref.phone && ref.phone !== '+251').length > 0;
    const tooGeneric = !ref.how_known && !ref.work_ethic;
    return (duplicatePhone || tooGeneric) ? 'suspicious' : 'confirmed';
  };

  const handleVerify = async (index) => {
    await new Promise(r => setTimeout(r, 600));
    const flag = detectFake(refs[index], refs);
    setField(index, 'flag', flag);
    setField(index, 'verified', flag === 'confirmed');
  };

  const handleSave = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      for (let i = 0; i < refs.length; i++) {
        if (refs[i].full_name) await handleVerify(i);
      }

      const validPeers = refs.filter(r => r.full_name && r.flag !== 'suspicious').length;

      await updateScoreData(candidateId || 'demo', {
        peer_refs_verified: validPeers >= 2,
        peer_references: refs,
      });

      setModal({
        visible: true, fail: false,
        title: 'Peer References Saved',
        message: `${validPeers} peer reference(s) verified. ${validPeers >= 2 ? '+2 trust points added!' : 'Add at least 2 peers to earn full points.'}`,
      });
    } catch {
      setModal({visible: true, fail: true, title: 'Error', message: 'Could not save references.'});
    } finally {
      setIsLoading(false);
    }
  };

  const PeerCard = ({r, index}) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.badge, {backgroundColor: '#E8F5E9'}]}>
          <Text style={[{color: '#4CAF50', fontSize: scale(10), fontFamily: 'Kanit-Regular'}]}>
            Peer {index + 1} {index < 2 ? '(Required)' : '(Optional)'}
          </Text>
        </View>
        {r.flag === 'confirmed' && (
          <View style={styles.confirmedBadge}>
            <AntDesign name="checkcircle" size={12} color={color.green} />
            <Text style={[{color: color.green, fontSize: scale(10), marginLeft: 3, fontFamily: 'Kanit-Regular'}]}>Verified</Text>
          </View>
        )}
        {r.flag === 'suspicious' && (
          <View style={[styles.confirmedBadge, {backgroundColor: color.light_red}]}>
            <AntDesign name="exclamationcircle" size={12} color={color.red} />
            <Text style={[{color: color.red, fontSize: scale(10), marginLeft: 3, fontFamily: 'Kanit-Regular'}]}>Flagged</Text>
          </View>
        )}
      </View>

      <CustomTextInput
        label="peer_full_name"
        placeholder="enter_here"
        input={r.full_name}
        setInput={v => setField(index, 'full_name', v)}
        autoCapitalize="words"
        error={errors[`${index}_full_name`]}
      />
      <CustomTextInput
        label="phone_number"
        placeholder="+251XXXXXXXXX"
        input={r.phone}
        setInput={v => setField(index, 'phone', v)}
        keyboardType="phone-pad"
        error={errors[`${index}_phone`]}
      />
      <CustomDropDown
        label="how_do_they_know_each_other"
        data={HOW_KNOWN}
        currentSelected={r.how_known}
        setSelected={val => setField(index, 'how_known', val)}
        PlaceHolders="Select"
        error={errors[`${index}_how_known`]}
      />
      <CustomDropDown
        label="work_ethic_assessment"
        data={WORK_ETHIC}
        currentSelected={r.work_ethic}
        setSelected={val => setField(index, 'work_ethic', val)}
        PlaceHolders="Select work ethic"
        error={errors[`${index}_work_ethic`]}
      />

      {/* Reliability star rating */}
      <View style={{marginTop: 4, marginBottom: 10}}>
        <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), marginBottom: 4, textTransform: 'capitalize'}]}>
          Reliability rating (1–5)
        </Text>
        <StarRating
          rating={r.reliability_rating}
          onChange={v => setField(index, 'reliability_rating', v)}
          maxStars={5}
          starSize={26}
          color="#4CAF50"
        />
      </View>

      <CustomTextInput
        label="character_comments"
        placeholder="Any additional comments (optional)"
        input={r.character_comments}
        setInput={v => setField(index, 'character_comments', v)}
        optional
      />

      {/* Verify btn */}
      {r.full_name && !r.flag && (
        <TouchableOpacity style={styles.verifyBtn} onPress={() => handleVerify(index)}>
          <MaterialCommunityIcons name="phone-check" size={16} color="#4CAF50" />
          <Text style={[textStyles.text_regular, {color: '#4CAF50', marginLeft: 6, fontSize: scale(12)}]}>
            Verify Peer
          </Text>
        </TouchableOpacity>
      )}

      {r.flag === 'suspicious' && (
        <View style={styles.flagBox}>
          <AntDesign name="warning" size={14} color={color.red} />
          <Text style={[textStyles.text_regular, {color: color.red, fontSize: scale(11), marginLeft: 6, flex: 1}]}>
            This reference appears suspicious — possible duplicate phone or insufficient detail.
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <View style={{flex: 1, backgroundColor: color.white}}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backRow}>
          <Entypo name="chevron-left" size={26} color={color.textBlack} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>References</Text>
        </TouchableOpacity>
        <View style={[styles.layerBadge, {backgroundColor: '#E8F5E9'}]}>
          <MaterialCommunityIcons name="account-multiple" size={16} color="#4CAF50" />
          <Text style={[{color: '#4CAF50', fontSize: scale(11), marginLeft: 4, fontFamily: 'Kanit-Regular'}]}>
            Peer · +2 pts
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.descCard}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 4}]}>
            Peer References
          </Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
            Colleagues or other domestic workers who can vouch for work ethic and reliability. At least 2 peers required for full points.
          </Text>
        </View>

        {refs.map((r, i) => <PeerCard key={i} r={r} index={i} />)}

        {refs.length < 4 && (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setRefs(p => [...p, emptyPeer()])}>
            <AntDesign name="pluscircleo" size={18} color="#4CAF50" />
            <Text style={[textStyles.text_regular, {color: '#4CAF50', marginLeft: 6, fontSize: scale(13)}]}>
              Add another peer
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.infoBox}>
          <MaterialCommunityIcons name="robot-outline" size={16} color="#FF9800" />
          <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 6, color: color.textGray}]}>
            Duplicate phone numbers and generic responses are automatically flagged by AI detection.
          </Text>
        </View>

        <View style={{marginBottom: 40}}>
          <Button
            theme="primary"
            label={isLoading ? 'saving...' : 'save_peer_references'}
            onPress={handleSave}
            disabled={isLoading}
          />
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => {setModal(p => ({...p, visible: false})); if (!modal.fail) onBack();}}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderColor: color.light_primary,
  },
  backRow: {flexDirection: 'row', alignItems: 'center'},
  layerBadge: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  descCard: {backgroundColor: color.white, borderRadius: 12, padding: 14, marginBottom: 14, elevation: 2},
  card: {backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2},
  cardHeader: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12},
  badge: {paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8},
  confirmedBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: color.light_green, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
  },
  verifyBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#4CAF50', borderRadius: 10, paddingVertical: 8, marginTop: 4,
  },
  flagBox: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: color.light_red, borderRadius: 8, padding: 10, marginTop: 8,
  },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: 12, borderWidth: 1.5, borderStyle: 'dashed',
    borderColor: '#4CAF50', borderRadius: 12, marginBottom: 14,
  },
  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#FFF3E0', borderRadius: 10, padding: 12, marginBottom: 14,
  },
});
