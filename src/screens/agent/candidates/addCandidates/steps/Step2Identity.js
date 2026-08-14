/**
 * Step 2 — National ID Verification + Criminal Record Check
 *
 * National ID API: POST https://account.besewonline.com/accounts/validate-national-id
 *   Body:  { nationalId, firstName?, lastName?, dateOfBirth? }
 *   Auth:  Bearer <broker JWT>
 *   Returns: { valid, status, message, nationalId, metadata? }
 *
 * Criminal / address verification: manual broker attestation stored locally
 * and written to trust-score metadata (adds +5 to trust score).
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, TouchableOpacity, Image,
  StyleSheet, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import {color, textStyles} from '../../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {launchImageLibrary} from 'react-native-image-picker';
import CustomTextInput from '../../../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../../../components/Input/CustomDropDown';
import {AuthContext} from '../../../../../Hooks/useContext/AuthContext';
import {PartyContext} from '../../../../../Hooks/useContext/PartyContext';

// ── Constants ─────────────────────────────────────────────────────────────────
const ID_TYPES = [
  {id: 1, name: 'National ID'},
  {id: 2, name: 'Kebele ID'},
  {id: 3, name: 'Passport'},
  {id: 4, name: 'Driving Licence'},
];

const YES_NO = [
  {id: 1, name: 'Yes'},
  {id: 2, name: 'No'},
];

const CRIMINAL_SOURCES = [
  {id: 1, name: 'Police Clearance Certificate'},
  {id: 2, name: 'Federal Police Check'},
  {id: 3, name: 'Regional Police Check'},
  {id: 4, name: 'Self-declaration + Kebele Stamp'},
];

// ── Helpers ───────────────────────────────────────────────────────────────────
/** Convert DD/MM/YYYY or MM-DD-YYYY → YYYY-MM-DD for API */
const toIsoDob = raw => {
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
};

// ── Sub-components ────────────────────────────────────────────────────────────
const SectionHead = ({icon, tint, label}) => (
  <View style={s.head}>
    <View style={[s.headIcon, {backgroundColor: tint + '18'}]}>
      <MaterialCommunityIcons name={icon} size={18} color={tint} />
    </View>
    <Text style={[s.headText, {color: tint}]}>{label}</Text>
  </View>
);

const PhotoBox = ({label, field, candidate, onPick}) => (
  <TouchableOpacity style={s.photoBox} onPress={() => onPick(field)} activeOpacity={0.85}>
    {candidate[field] ? (
      <Image source={{uri: candidate[field]}} style={s.photoImg} resizeMode="cover" />
    ) : (
      <View style={s.photoPlaceholder}>
        <MaterialCommunityIcons name="camera-plus-outline" size={22} color="#9CA3AF" />
        <Text style={s.photoLabel}>{label}</Text>
      </View>
    )}
    {candidate[field] && (
      <View style={s.photoDone}>
        <AntDesign name="checkcircle" size={16} color="#0E9F6E" />
      </View>
    )}
  </TouchableOpacity>
);

const TrustChip = ({icon, color: c, text}) => (
  <View style={[s.chip, {backgroundColor: c + '18'}]}>
    <MaterialCommunityIcons name={icon} size={12} color={c} />
    <Text style={[s.chipText, {color: c}]}>{text}</Text>
  </View>
);

// ── Main component ────────────────────────────────────────────────────────────
export default function Step2Identity({candidate, set}) {
  const {validateNationalId, userToken} = useContext(AuthContext);
  const {initiateFaydaVerification}     = useContext(PartyContext);
  const [verifying, setVerifying]       = useState(false);

  const isNational = !candidate.id_type || candidate.id_type?.name === 'National ID';
  const apiStatus  = candidate.national_id_api_status;
  const apiValid   = !!candidate.national_id_api_valid;

  // ── Photo picker ────────────────────────────────────────────────────────────
  const pick = async field => {
    const res = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.85,
    });
    if (res.assets?.[0]?.uri) set(field, res.assets[0].uri);
  };

  // ── National ID API verification ────────────────────────────────────────────
  const runNationalIdVerify = async () => {
    if (!userToken) {
      Alert.alert(
        'Login required',
        'Sign in with a real broker account to validate against Account Service.',
      );
      return;
    }
    const digits = String(candidate.id_num || '').replace(/\D/g, '');
    if (digits.length !== 16) {
      Alert.alert('Fayda National ID', 'Enter a 16-digit Ethiopian Fayda National ID before verifying.');
      return;
    }
    if (!candidate.first_name?.trim()) {
      Alert.alert('Required', 'Enter the candidate first name in Step 1 before verifying ID.');
      return;
    }

    setVerifying(true);

    const dob = toIsoDob(candidate.dob);
    const res = await validateNationalId({
      nationalId: digits,
      firstName:  candidate.first_name?.trim(),
      lastName:   candidate.last_name?.trim(),
      dateOfBirth: dob,
    });

    setVerifying(false);

    // Store all API metadata for trust-score calculation
    set('national_id_api_checked', true);
    set('national_id_api_valid',   !!res.valid);
    set('national_id_api_status',  res.status  || (res.valid ? 'valid' : 'invalid'));
    set('national_id_api_message', res.message || '');
    set('national_id_api_masked',  res.nationalId || digits);
    set('national_id_api_meta',    res.metadata || null);
    set('national_id_verified',    !!res.valid);

    if (res.valid) {
      // Optionally also trigger Fayda biometric verification via Party Service
      const partyId = candidate.party_id;
      if (partyId && typeof initiateFaydaVerification === 'function') {
        initiateFaydaVerification(partyId, digits).catch(() => {});
      }
    }
  };

  // ── Computed trust-score chips ───────────────────────────────────────────────
  const idPhotoOk    = !!candidate.id_front_photo;
  const criminalOk   = candidate.criminal_record_clean === true;
  const addressOk    = candidate.address_verified === true;
  const dobEntered   = !!candidate.dob?.trim();

  const scoreItems = [
    {label: '+12 API ID verified',   done: apiValid,    icon: 'shield-check',          c: '#0E9F6E'},
    {label: '+8 ID photo',           done: idPhotoOk,   icon: 'image-check-outline',   c: '#3680E1'},
    {label: '+10 DOB provided',      done: dobEntered,  icon: 'calendar-check-outline',c: '#6B4EFF'},
    {label: '+5 Criminal clear',     done: criminalOk,  icon: 'gavel',                 c: '#D97706'},
    {label: '+3 Address verified',   done: addressOk,   icon: 'map-check-outline',     c: '#0891B2'},
  ];

  return (
    <View>

      {/* ── Trust preview chips ───────────────────────────────────────── */}
      <View style={s.trustRow}>
        {scoreItems.map((it, i) => (
          <TrustChip
            key={i}
            icon={it.done ? it.icon : 'circle-outline'}
            color={it.done ? it.c : '#9CA3AF'}
            text={it.label}
          />
        ))}
      </View>

      {/* ── Section 1: ID Details ─────────────────────────────────────── */}
      <View style={s.card}>
        <SectionHead icon="card-account-details-outline" tint="#9C27B0" label="ID Document Details" />

        <CustomDropDown
          label="id_type"
          data={ID_TYPES}
          currentSelected={candidate.id_type}
          setSelected={v => {
            set('id_type', v);
            set('national_id_api_checked', false);
            set('national_id_api_valid',   false);
            set('national_id_verified',    false);
          }}
          PlaceHolders="Select ID type"
        />

        <CustomTextInput
          label="id_number"
          placeholder={isNational ? '16-digit Fayda National ID (e.g. 1234567890123456)' : 'ID number'}
          input={candidate.id_num}
          setInput={v => {
            set('id_num', v);
            set('national_id_api_checked', false);
            set('national_id_api_valid',   false);
            set('national_id_verified',    false);
          }}
          keyboardType="number-pad"
        />

        <CustomTextInput
          label="date_of_birth"
          placeholder="DD/MM/YYYY"
          input={candidate.dob}
          setInput={v => set('dob', v)}
          keyboardType="numbers-and-punctuation"
        />

        <CustomTextInput
          label="id_expiry_date"
          placeholder="DD/MM/YYYY (optional)"
          input={candidate.id_expiry}
          setInput={v => set('id_expiry', v)}
          keyboardType="numbers-and-punctuation"
          optional
        />

        <Text style={s.photoGroupLabel}>ID photos</Text>
        <View style={s.photoRow}>
          <PhotoBox label="Front *"  field="id_front_photo" candidate={candidate} onPick={pick} />
          <PhotoBox label="Back"     field="id_back_photo"  candidate={candidate} onPick={pick} />
          <PhotoBox label="Selfie"   field="photo"          candidate={candidate} onPick={pick} />
        </View>
      </View>

      {/* ── Section 2: National ID API Verification ───────────────────── */}
      {isNational && (
        <View style={s.card}>
          <SectionHead icon="shield-check-outline" tint="#0E9F6E" label="National ID Verification" />

          <View style={s.apiInfo}>
            <MaterialCommunityIcons name="information-outline" size={15} color="#0E9F6E" />
            <Text style={s.apiInfoText}>
              Validates against{' '}
              <Text style={{fontFamily:'Nunito-Bold'}}>account.besewonline.com</Text>
              {' '}using POST /accounts/validate-national-id.
              Requires a valid broker JWT and 9-digit national ID.
            </Text>
          </View>

          <TouchableOpacity
            style={[
              s.verifyBtn,
              apiValid  && {backgroundColor: '#0E9F6E'},
              verifying && {opacity: 0.7},
            ]}
            onPress={runNationalIdVerify}
            disabled={verifying || apiValid}
            activeOpacity={0.88}>
            {verifying ? (
              <>
                <ActivityIndicator color="#fff" size="small" />
                <Text style={s.verifyBtnText}>Checking with Account Service…</Text>
              </>
            ) : apiValid ? (
              <>
                <MaterialCommunityIcons name="check-decagram" size={18} color="#fff" />
                <Text style={s.verifyBtnText}>Verified ✓</Text>
              </>
            ) : (
              <>
                <MaterialCommunityIcons name="shield-check" size={18} color="#fff" />
                <Text style={s.verifyBtnText}>Verify National ID via Account API</Text>
              </>
            )}
          </TouchableOpacity>

          {/* API result banner */}
          {candidate.national_id_api_checked && (
            <View style={[
              s.resultBanner,
              {borderColor: apiValid ? '#0E9F6E' : '#DC2626', backgroundColor: apiValid ? '#E6F7F0' : '#FEE2E2'},
            ]}>
              <MaterialCommunityIcons
                name={apiValid ? 'check-circle' : 'close-circle'}
                size={22}
                color={apiValid ? '#0E9F6E' : '#DC2626'}
              />
              <View style={{flex: 1, marginLeft: 10}}>
                <Text style={[s.resultTitle, {color: apiValid ? '#065F46' : '#991B1B'}]}>
                  {apiValid ? 'National ID is valid & active' : `Verification failed: ${apiStatus || 'invalid'}`}
                </Text>
                {!!candidate.national_id_api_message && (
                  <Text style={s.resultMsg}>{candidate.national_id_api_message}</Text>
                )}
                {!!candidate.national_id_api_masked && (
                  <Text style={s.resultMeta}>
                    ID on record: {candidate.national_id_api_masked}
                  </Text>
                )}
                {candidate.national_id_api_meta?.fullName && (
                  <Text style={s.resultMeta}>
                    Name match: {candidate.national_id_api_meta.fullName}
                  </Text>
                )}
                <Text style={s.resultMeta}>
                  Source: account.besewonline.com/accounts/validate-national-id
                </Text>
              </View>
            </View>
          )}

          {/* Fayda note */}
          <View style={s.faydaNote}>
            <MaterialCommunityIcons name="fingerprint" size={15} color="#6B4EFF" />
            <Text style={[s.apiInfoText, {color:'#4B3DD1', marginLeft:6}]}>
              Fayda biometric verification is triggered automatically after a
              successful API result (Party Service /fayda/initiate).
            </Text>
          </View>
        </View>
      )}

      {/* Non-national ID info box */}
      {!isNational && (
        <View style={s.infoBox}>
          <MaterialCommunityIcons name="information-outline" size={16} color="#3680E1" />
          <Text style={s.infoText}>
            API validation applies only to Ethiopian National ID (9 digits).
            For other ID types, photo + number review is used.
          </Text>
        </View>
      )}

      {/* ── Section 3: Criminal Record Verification ───────────────────── */}
      <View style={s.card}>
        <SectionHead icon="gavel" tint="#D97706" label="Criminal Record Verification" />

        <Text style={s.hint}>
          Ethiopian labor law requires workers placed in households to have a
          clean criminal record. Confirm clearance before matching.
        </Text>

        <CustomDropDown
          label="criminal_record_check_source"
          data={CRIMINAL_SOURCES}
          currentSelected={candidate.criminal_check_source}
          setSelected={v => set('criminal_check_source', v)}
          PlaceHolders="How was the check performed?"
        />

        <CustomDropDown
          label="criminal_record_check_passed"
          data={YES_NO}
          currentSelected={
            candidate.criminal_record_clean === true  ? YES_NO[0] :
            candidate.criminal_record_clean === false ? YES_NO[1] : null
          }
          setSelected={v => set('criminal_record_clean', v.name === 'Yes')}
          PlaceHolders="Criminal record check passed?"
        />

        <CustomDropDown
          label="address_verified_by_kebele"
          data={YES_NO}
          currentSelected={
            candidate.address_verified === true  ? YES_NO[0] :
            candidate.address_verified === false ? YES_NO[1] : null
          }
          setSelected={v => set('address_verified', v.name === 'Yes')}
          PlaceHolders="Address verified by Kebele office?"
        />

        {/* Criminal certificate photo */}
        <Text style={s.photoGroupLabel}>Criminal clearance document (photo)</Text>
        <PhotoBox
          label="Clearance certificate"
          field="criminal_cert_photo"
          candidate={candidate}
          onPick={pick}
        />

        {/* Status banner */}
        <View style={[
          s.resultBanner,
          {
            marginTop: 10,
            backgroundColor: criminalOk ? '#E6F7F0' : '#FFF7E6',
            borderColor:     criminalOk ? '#0E9F6E' : '#D97706',
          },
        ]}>
          <MaterialCommunityIcons
            name={criminalOk ? 'shield-check' : 'shield-alert-outline'}
            size={20}
            color={criminalOk ? '#0E9F6E' : '#D97706'}
          />
          <View style={{flex:1, marginLeft:10}}>
            <Text style={[s.resultTitle, {color: criminalOk ? '#065F46' : '#92400E'}]}>
              {criminalOk
                ? 'Criminal record check passed (+5 trust points)'
                : 'Criminal check pending'}
            </Text>
            <Text style={s.resultMsg}>
              {criminalOk
                ? `Source: ${candidate.criminal_check_source?.name || 'Police clearance'}. Worker is cleared for household placement.`
                : 'Select Yes after confirming the clearance document is genuine.'}
            </Text>
          </View>
        </View>

        {/* Address status */}
        {addressOk && (
          <View style={[s.resultBanner, {backgroundColor:'#EFF6FF', borderColor:'#0891B2', marginTop:8}]}>
            <MaterialCommunityIcons name="map-check-outline" size={18} color="#0891B2" />
            <Text style={[s.resultMsg, {marginLeft:8, flex:1, color:'#0C4A6E'}]}>
              Address verified by Kebele (+3 trust points).
            </Text>
          </View>
        )}
      </View>

      {/* ── Privacy note ─────────────────────────────────────────────── */}
      <View style={s.infoBox}>
        <MaterialCommunityIcons name="shield-lock-outline" size={16} color={color.primary} />
        <Text style={s.infoText}>
          All ID and clearance data is encrypted. Households only see a reference
          code — full identity details remain with the licensed broker.
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#0B1F3A',
    shadowOffset: {width:0, height:3},
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: '#F0F4FA',
  },
  headIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(14),
  },

  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  chipText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(9.5),
  },

  photoGroupLabel: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: '#374151',
    marginTop: 10,
    marginBottom: 8,
  },
  photoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photoBox: {
    flex: 1,
    height: 90,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    overflow: 'hidden',
    borderStyle: 'dashed',
    position: 'relative',
  },
  photoImg: {width:'100%', height:'100%'},
  photoPlaceholder: {flex:1, alignItems:'center', justifyContent:'center', gap:4},
  photoLabel: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(9),
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 2,
  },
  photoDone: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 1,
  },

  apiInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0FDF4',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    gap: 6,
  },
  apiInfoText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#374151',
    flex: 1,
    lineHeight: scale(16),
  },
  faydaNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F5F3FF',
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },

  verifyBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: color.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
    elevation: 3,
    shadowColor: color.primary,
    shadowOffset: {width:0, height:4},
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  verifyBtnText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    color: '#fff',
  },

  resultBanner: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  resultTitle: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(13),
    marginBottom: 3,
  },
  resultMsg: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    color: '#6B7280',
    lineHeight: scale(16),
  },
  resultMeta: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    color: '#9CA3AF',
    marginTop: 3,
  },

  hint: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(12),
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: scale(17),
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EEF4FF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  infoText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(11),
    flex: 1,
    color: '#374151',
    lineHeight: scale(16),
  },
});
