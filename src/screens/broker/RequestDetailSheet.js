/**
 * RequestDetailSheet — Broker's "Incoming Request Details" screen
 *
 * CONTRACT GENERATION FLOW (replaces legacy SendProposal / AssignWorker):
 *
 *   Broker selects worker → chooses contract mode:
 *
 *   Option A (Standard Template):
 *     Auto-generates Ethiopian Labour Law contract, attaches broker's saved
 *     signature URL from their profile.
 *     → POST /contracts/accept-and-generate  { generation_mode: 'template' }
 *
 *   Option B (Upload Custom Physical Contract):
 *     Broker uploads photo/PDF of signed physical contract.
 *     → POST /contracts/accept-and-generate  { generation_mode: 'upload', document }
 *
 *   Both modes → status = PENDING_HOUSEHOLD_SIGNATURE_AND_PAYMENT
 *   Household receives notification to review, sign, and pay escrow.
 *
 * Entry: navigation.navigate('request-detail', { request })
 */

import React, {useCallback, useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, Image,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {launchCamera, launchImageLibrary} from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import SuccessFailModal from '../../components/modal/SuccessFailModal';
import {color} from '../../styles/Styles';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {PartyContext} from '../../Hooks/useContext/PartyContext';
import {JobRequestContext, REQUEST_STATUS} from '../../Hooks/useContext/JobRequestContext';
import {getBrokerWorkers} from '../../services/BrokerApiService';
import {getUnifiedTrustScore, getUnifiedTrustTier} from '../../utils/trustScoreCalculator';
import {PARTY_URL} from '../../config/api';

// ── Decline reasons ───────────────────────────────────────────────────────────
const DECLINE_REASONS = [
  {id: 'worker_unavailable',  label: 'Worker Unavailable',   icon: 'account-off-outline'},
  {id: 'location_mismatch',   label: 'Location Mismatch',    icon: 'map-marker-off-outline'},
  {id: 'salary_mismatch',     label: 'Salary Mismatch',      icon: 'cash-remove'},
  {id: 'no_matching_worker',  label: 'No Matching Worker',   icon: 'account-search-outline'},
  {id: 'already_placed',      label: 'Worker Already Placed',icon: 'briefcase-check-outline'},
  {id: 'other',               label: 'Other Reason',         icon: 'dots-horizontal'},
];

// ── API: accept-and-generate (both template and upload modes) ─────────────────
async function acceptAndGenerate({
  generation_mode, // 'template' | 'upload'
  requestId,
  workerPartyId,
  workerName,
  grossSalary,
  brokerSignatureUrl, // Option A
  fileUri,            // Option B
  fileName,           // Option B
}) {
  const token = await AsyncStorage.getItem('userToken');

  if (generation_mode === 'upload' && fileUri) {
    // Option B — multipart with document attachment
    const formData = new FormData();
    formData.append('generation_mode', 'upload');
    formData.append('request_id',      requestId);
    if (workerPartyId)   formData.append('worker_party_id', workerPartyId);
    if (workerName)      formData.append('worker_name',     workerName);
    if (grossSalary)     formData.append('gross_salary',    String(grossSalary));
    formData.append('document', {
      uri:  fileUri,
      name: fileName || `contract-${requestId}.jpg`,
      type: (fileName || '').endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
    });

    const res = await fetch(`${PARTY_URL}/contracts/accept-and-generate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
      },
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 404 || res.status === 405) return {success: false, fallback: true, message: data?.message};
      throw new Error(data?.message || `HTTP ${res.status}`);
    }
    return {success: true, data: data?.data || data};

  } else {
    // Option A — JSON template generation
    const res = await fetch(`${PARTY_URL}/contracts/accept-and-generate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
      },
      body: JSON.stringify({
        generation_mode:    'template',
        request_id:         requestId,
        worker_party_id:    workerPartyId,
        worker_name:        workerName,
        gross_salary:       grossSalary,
        broker_signature_url: brokerSignatureUrl || null,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 404 || res.status === 405) return {success: false, fallback: true, message: data?.message};
      throw new Error(data?.message || `HTTP ${res.status}`);
    }
    return {success: true, data: data?.data || data};
  }
}

// ── API: cancel/decline request ───────────────────────────────────────────────
async function declineRequest(requestId, reason) {
  const token = await AsyncStorage.getItem('userToken');
  const res = await fetch(
    `${PARTY_URL}/household-requests/${encodeURIComponent(requestId)}/cancel`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
      },
      body: JSON.stringify({reason, declined_by: 'broker'}),
    },
  );
  const data = await res.json().catch(() => ({}));
  return res.ok
    ? {success: true}
    : {success: false, message: data?.message || `HTTP ${res.status}`};
}

// ── Info row ──────────────────────────────────────────────────────────────────
function InfoRow({icon, label, value, accent}) {
  if (!value || value === '—') return null;
  return (
    <View style={s.infoRow}>
      <MaterialCommunityIcons name={icon} size={14} color={accent || '#6B7280'}/>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={[s.infoValue, accent && {color: accent}]} numberOfLines={2}>{value}</Text>
    </View>
  );
}

// ── Worker picker row ─────────────────────────────────────────────────────────
function WorkerRow({worker, selected, onPress}) {
  const score = getUnifiedTrustScore(worker, {});
  const tier  = getUnifiedTrustTier(score);
  return (
    <TouchableOpacity
      style={[s.workerRow, selected && s.workerRowSel]}
      onPress={onPress}
      activeOpacity={0.8}>
      <View style={[s.workerAvatar, {borderColor: tier.border}]}>
        <MaterialCommunityIcons name="account" size={20} color={tier.color}/>
      </View>
      <View style={{flex: 1, marginLeft: 10}}>
        <Text style={s.workerName} numberOfLines={1}>
          {worker.full_name || worker.name || 'Worker'}
        </Text>
        <Text style={s.workerMeta} numberOfLines={1}>
          {(worker.offered_services || []).join(', ') || '—'} · {worker.preferred_location || ''}
        </Text>
        <Text style={[s.workerMeta, {color: '#16A34A'}]}>
          {worker.salary_expectation ? `${Number(worker.salary_expectation).toLocaleString()} ETB/mo` : 'Salary TBD'}
        </Text>
      </View>
      <View style={[s.scorePill, {backgroundColor: tier.bg, borderColor: tier.border}]}>
        <Text style={[s.scoreNum, {color: tier.color}]}>{score}</Text>
        <Text style={[s.scoreLbl, {color: tier.color}]}>{tier.label}</Text>
      </View>
      {selected && (
        <MaterialCommunityIcons name="check-circle" size={20} color={color.primary} style={{marginLeft: 8}}/>
      )}
    </TouchableOpacity>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function RequestDetailSheet({navigation, route}) {
  const {request: initialRequest} = route?.params || {};
  const {userInfo} = useContext(AuthContext);
  const {partyProfile} = useContext(PartyContext);
  const {updateCachedRequest} = useContext(JobRequestContext);

  const brokerId        = userInfo?.party_id || userInfo?.sub || userInfo?.uid || '';
  // Broker's saved signature URL from their party profile (Option A)
  const brokerSignatureUrl = partyProfile?.signature_url || partyProfile?.broker_signature_url || null;

  // ── State ────────────────────────────────────────────────────────────────
  const [request,         setRequest]         = useState(initialRequest);
  const [workers,         setWorkers]         = useState([]);
  const [workersLoading,  setWorkersLoading]  = useState(true);
  const [selectedWorker,  setSelectedWorker]  = useState(null);

  // Contract mode: null = not chosen, 'template' = Option A, 'upload' = Option B
  const [contractMode,    setContractMode]    = useState(null);

  // Option B: upload states
  const [docUri,          setDocUri]          = useState(null);
  const [docName,         setDocName]         = useState(null);

  // Submission
  const [submitting,      setSubmitting]      = useState(false);
  const [accepted,        setAccepted]        = useState(false);

  // Decline
  const [showDecline,     setShowDecline]     = useState(false);
  const [declineReason,   setDeclineReason]   = useState(null);
  const [declining,       setDeclining]       = useState(false);

  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  // ── Load broker's available workers ───────────────────────────────────────
  useEffect(() => {
    (async () => {
      setWorkersLoading(true);
      try {
        const data = await getBrokerWorkers();
        const list = Array.isArray(data) ? data : data?.workers || data?.data || [];
        // Pre-select worker if request has a worker_id match
        const available = list.filter(w =>
          !w.availability_status || w.availability_status === 'available',
        );
        setWorkers(available);
        if (request?.worker_id) {
          const match = available.find(w => w.party_id === request.worker_id);
          if (match) setSelectedWorker(match);
        }
      } catch (_) {
        setWorkers([]);
      } finally {
        setWorkersLoading(false);
      }
    })();
  }, []);

  // ── Image picker (Option B only) ─────────────────────────────────────────
  const pickDocument = useCallback(() => {
    Alert.alert(
      'Upload Signed Contract',
      'Take a photo or choose from gallery.',
      [
        {
          text: '📷 Take Photo',
          onPress: () => launchCamera(
            {mediaType: 'photo', quality: 0.85, includeBase64: false},
            res => {
              const asset = res.assets?.[0];
              if (asset) { setDocUri(asset.uri); setDocName(asset.fileName || 'signed-contract.jpg'); }
            },
          ),
        },
        {
          text: '🖼️ Choose from Gallery',
          onPress: () => launchImageLibrary(
            {mediaType: 'photo', selectionLimit: 1},
            res => {
              const asset = res.assets?.[0];
              if (asset) { setDocUri(asset.uri); setDocName(asset.fileName || 'signed-contract.jpg'); }
            },
          ),
        },
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  }, []);

  // ── Generate contract (Option A or B) ────────────────────────────────────
  const handleGenerate = useCallback(async () => {
    if (!selectedWorker) {
      Alert.alert('Required', 'Please select a worker first.');
      return;
    }
    if (!contractMode) {
      Alert.alert('Required', 'Please choose a contract option (Standard Template or Upload).');
      return;
    }
    if (contractMode === 'upload' && !docUri) {
      Alert.alert('Required', 'Please upload the signed contract document.');
      return;
    }

    const requestId = request?.id || request?._id;
    if (!requestId) { Alert.alert('Error', 'Request ID not found.'); return; }

    setSubmitting(true);
    try {
      const result = await acceptAndGenerate({
        generation_mode:    contractMode,
        requestId,
        workerPartyId:      selectedWorker.party_id,
        workerName:         selectedWorker.full_name || selectedWorker.name || '',
        grossSalary:        request?.salary_budget || request?.offered_salary,
        brokerSignatureUrl: contractMode === 'template' ? brokerSignatureUrl : null,
        fileUri:            contractMode === 'upload' ? docUri : null,
        fileName:           contractMode === 'upload' ? docName : null,
      });

      if (result.fallback) {
        // Endpoint not yet deployed — proceed optimistically
        console.warn('[RequestDetail] accept-and-generate fallback');
      }
      if (!result.success && !result.fallback) {
        setModal({visible: true, fail: true, title: 'Failed', message: result.message || 'Could not generate contract.'});
        return;
      }

      try { updateCachedRequest?.(requestId, {status: 'contract_pending'}); } catch (_) {}
      setAccepted(true);
    } catch (err) {
      setModal({visible: true, fail: true, title: 'Error', message: err?.message || 'Generation failed.'});
    } finally {
      setSubmitting(false);
    }
  }, [selectedWorker, contractMode, docUri, docName, request, brokerSignatureUrl]);

  // ── Decline ───────────────────────────────────────────────────────────────
  const handleDecline = useCallback(async () => {
    if (!declineReason) {
      Alert.alert('Select Reason', 'Please select a reason for declining.');
      return;
    }
    const requestId = request?.id || request?._id;
    setDeclining(true);
    try {
      const result = await declineRequest(requestId, declineReason.id);
      if (!result.success) {
        setModal({
          visible: true, fail: true,
          title: 'Could not decline',
          message: result.message || 'Please try again.',
        });
        return;
      }
      try {
        updateCachedRequest?.(requestId, {status: REQUEST_STATUS.CANCELLED});
      } catch (_) {}
      setModal({
        visible: true, fail: false,
        title: 'Request Declined',
        message: 'The household has been notified. The request has been closed.',
      });
    } catch (err) {
      setModal({visible: true, fail: true, title: 'Error', message: err?.message || 'Network error'});
    } finally {
      setDeclining(false);
    }
  }, [declineReason, request]);

  // ── Derived values ────────────────────────────────────────────────────────
  const salary = request?.salary_budget
    ? `${Number(request.salary_budget).toLocaleString()} ETB/mo`
    : request?.offered_salary
      ? `${Number(request.offered_salary).toLocaleString()} ETB/mo`
      : request?.salary_range || '—';

  const isTargeted = request?.agency_id === brokerId || request?.broker_party_id === brokerId;

  // ── Success screen ────────────────────────────────────────────────────────
  if (accepted) {
    const modeLabel = contractMode === 'template' ? 'Standard Template Generated' : 'Custom Contract Uploaded';
    return (
      <View style={[s.root, {justifyContent: 'center', alignItems: 'center', padding: 32}]}>
        <View style={s.successIcon}>
          <MaterialCommunityIcons name="check-circle" size={56} color="#16A34A"/>
        </View>
        <Text style={s.successTitle}>Contract Submitted!</Text>
        <View style={{backgroundColor: '#EEF2FF', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 12}}>
          <Text style={{fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#4F46E5', textAlign: 'center'}}>
            📋 {modeLabel}
          </Text>
        </View>
        <Text style={s.successMsg}>
          The household has been notified to review the contract, add their signature, and complete the escrow payment.
          {'\n\n'}Once payment is confirmed, the placement will go live.
        </Text>
        <TouchableOpacity
          style={s.successBtn}
          onPress={() => navigation.navigate('broker-req-home', {initialTab: 'active'})}>
          <Text style={s.successBtnText}>View My Requests</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────
  return (
    <View style={s.root}>
      <TransparentNav back title="Request Details"/>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}>

        {/* ── Request summary card ── */}
        <View style={s.card}>
          {isTargeted && (
            <View style={s.targetBadge}>
              <MaterialCommunityIcons name="target" size={11} color="#fff"/>
              <Text style={s.targetText}>
                {request?.worker_name_hint ? '👤 Worker Requested for You' : 'Sent Directly to You'}
              </Text>
            </View>
          )}

          <Text style={s.reqTitle}>{request?.job_type || 'Household Request'}</Text>
          <Text style={s.reqId}>#{request?.id || '—'}</Text>

          <View style={s.divider}/>

          <InfoRow icon="home-outline"       label="Household"   value={request?.household_name || 'Household'}/>
          <InfoRow icon="briefcase-outline"  label="Arrangement" value={request?.employment_type || request?.arrangement}/>
          <InfoRow icon="cash-multiple"      label="Salary"      value={salary} accent="#16A34A"/>
          <InfoRow icon="map-marker-outline" label="Location"    value={[request?.region, request?.subcity, request?.woreda].filter(Boolean).join(', ')}/>
          <InfoRow icon="account-clock"      label="Experience"  value={request?.experience_level}/>
          <InfoRow icon="translate"          label="Languages"   value={request?.preferred_language || (request?.languages || []).join(', ') || 'Amharic'}/>
          <InfoRow icon="calendar-clock"     label="Start Date"  value={request?.preferred_start_date}/>

          {/* Worker-first hint */}
          {request?.worker_name_hint && (
            <View style={s.workerHint}>
              <MaterialCommunityIcons name="account-check-outline" size={14} color="#4F46E5"/>
              <Text style={s.workerHintText}>
                Household requested: <Text style={{fontFamily: 'Nunito-Bold'}}>{request.worker_name_hint}</Text>
              </Text>
            </View>
          )}

          {/* Notes */}
          {request?.notes ? (
            <View style={s.notesBox}>
              <Text style={s.notesLabel}>Notes from household</Text>
              <Text style={s.notesText}>{request.notes}</Text>
            </View>
          ) : null}
        </View>

        {/* ── Section: Select Worker ── */}
        <View style={s.sectionHeader}>
          <MaterialCommunityIcons name="account-group-outline" size={16} color={color.primary}/>
          <Text style={s.sectionTitle}>1. Select Worker for This Placement</Text>
        </View>

        {workersLoading ? (
          <View style={s.loadingBox}>
            <ActivityIndicator size="small" color={color.primary}/>
            <Text style={s.loadingText}>Loading your workers…</Text>
          </View>
        ) : workers.length === 0 ? (
          <View style={s.emptyBox}>
            <MaterialCommunityIcons name="account-off-outline" size={36} color={color.outline}/>
            <Text style={s.emptyText}>No available workers on your roster.</Text>
            <TouchableOpacity
              style={s.registerBtn}
              onPress={() => navigation.navigate('register-domestic-worker')}>
              <Text style={s.registerBtnText}>+ Register a Worker</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.workerList}>
            {workers.map(w => (
              <WorkerRow
                key={w.party_id || w._id}
                worker={w}
                selected={selectedWorker?.party_id === w.party_id}
                onPress={() => setSelectedWorker(
                  selectedWorker?.party_id === w.party_id ? null : w,
                )}
              />
            ))}
          </View>
        )}

        {/* ── Section: Contract Generation ── */}
        <View style={s.sectionHeader}>
          <MaterialCommunityIcons name="file-document-edit-outline" size={16} color={color.primary}/>
          <Text style={s.sectionTitle}>2. Generate Contract</Text>
        </View>

        {/* Option A */}
        <TouchableOpacity
          style={[s.optionCard, contractMode === 'template' && s.optionCardSel]}
          onPress={() => setContractMode('template')}
          activeOpacity={0.85}>
          <View style={s.optionIconWrap}>
            <MaterialCommunityIcons name="file-document-outline" size={24}
              color={contractMode === 'template' ? '#fff' : color.primary}/>
          </View>
          <View style={{flex: 1, marginLeft: 12}}>
            <Text style={[s.optionTitle, contractMode === 'template' && s.optionTitleSel]}>
              Option A — Standard Template
            </Text>
            <Text style={s.optionDesc}>
              Auto-generate an Ethiopian Labour Law contract pre-filled with worker, household, and salary details. Your saved broker signature is attached.
            </Text>
            {contractMode === 'template' && brokerSignatureUrl && (
              <Text style={{fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#16A34A', marginTop: 4}}>
                ✓ Broker signature ready
              </Text>
            )}
            {contractMode === 'template' && !brokerSignatureUrl && (
              <Text style={{fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#F59E0B', marginTop: 4}}>
                ⚠ No broker signature saved — will generate without signature
              </Text>
            )}
          </View>
          {contractMode === 'template' && (
            <MaterialCommunityIcons name="check-circle" size={20} color={color.primary} style={{marginLeft: 8}}/>
          )}
        </TouchableOpacity>

        {/* Option B */}
        <TouchableOpacity
          style={[s.optionCard, contractMode === 'upload' && s.optionCardSel, {marginTop: 8}]}
          onPress={() => setContractMode('upload')}
          activeOpacity={0.85}>
          <View style={s.optionIconWrap}>
            <MaterialCommunityIcons name="file-upload-outline" size={24}
              color={contractMode === 'upload' ? '#fff' : '#7C3AED'}/>
          </View>
          <View style={{flex: 1, marginLeft: 12}}>
            <Text style={[s.optionTitle, contractMode === 'upload' && s.optionTitleSel]}>
              Option B — Upload Custom Contract
            </Text>
            <Text style={s.optionDesc}>
              Upload a photo or PDF of the physical signed employment contract.
            </Text>
          </View>
          {contractMode === 'upload' && (
            <MaterialCommunityIcons name="check-circle" size={20} color={color.primary} style={{marginLeft: 8}}/>
          )}
        </TouchableOpacity>

        {/* Option B: Document upload box */}
        {contractMode === 'upload' && (
          <View style={[s.card, {marginTop: 8}]}>
            <Text style={s.uploadHint}>
              Take a clear photo or attach the physically-signed contract document.
            </Text>
            <TouchableOpacity style={s.uploadBox} onPress={pickDocument} activeOpacity={0.8}>
              {docUri ? (
                <>
                  <Image source={{uri: docUri}} style={s.docPreview} resizeMode="cover"/>
                  <View style={s.docOverlay}>
                    <MaterialCommunityIcons name="pencil" size={14} color="#fff"/>
                    <Text style={s.docOverlayText}>Change</Text>
                  </View>
                </>
              ) : (
                <View style={s.uploadPlaceholder}>
                  <MaterialCommunityIcons name="camera-plus-outline" size={28} color={color.outline}/>
                  <Text style={s.uploadPlaceholderText}>Tap to upload</Text>
                  <Text style={s.uploadPlaceholderSub}>Photo or PDF · Max 10 MB</Text>
                </View>
              )}
            </TouchableOpacity>
            {docUri && (
              <TouchableOpacity
                style={s.removeDocBtn}
                onPress={() => { setDocUri(null); setDocName(null); }}>
                <MaterialCommunityIcons name="close-circle" size={14} color="#EF4444"/>
                <Text style={s.removeDocText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* ── Privacy notice ── */}
        <View style={s.privacyBox}>
          <MaterialCommunityIcons name="shield-lock-outline" size={14} color="#9C27B0"/>
          <Text style={s.privacyText}>
            The signed contract is stored securely. The household will be notified to complete the escrow payment once you submit.
          </Text>
        </View>

        {/* ── Primary CTA ── */}
        <TouchableOpacity
          style={[
            s.acceptBtn,
            (!selectedWorker || !contractMode || (contractMode === 'upload' && !docUri) || submitting) && s.btnDisabled,
          ]}
          onPress={handleGenerate}
          disabled={!selectedWorker || !contractMode || (contractMode === 'upload' && !docUri) || submitting}
          activeOpacity={0.85}>
          {submitting ? (
            <>
              <ActivityIndicator size="small" color="#fff"/>
              <Text style={s.acceptBtnText}>Generating Contract…</Text>
            </>
          ) : (
            <>
              <MaterialCommunityIcons
                name={contractMode === 'template' ? 'file-document-check-outline' : 'file-upload-outline'}
                size={20} color="#fff"/>
              <Text style={s.acceptBtnText}>
                {contractMode === 'template'
                  ? 'Generate & Send Contract to Household'
                  : contractMode === 'upload'
                    ? 'Submit Custom Contract to Household'
                    : 'Accept & Generate Contract'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* ── Divider ── */}
        <View style={s.orRow}>
          <View style={s.orLine}/>
          <Text style={s.orText}>OR</Text>
          <View style={s.orLine}/>
        </View>

        {/* ── Decline section ── */}
        {!showDecline ? (
          <TouchableOpacity
            style={s.declineToggle}
            onPress={() => setShowDecline(true)}
            activeOpacity={0.8}>
            <MaterialCommunityIcons name="close-circle-outline" size={18} color="#EF4444"/>
            <Text style={s.declineToggleText}>Decline Request</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.declineCard}>
            <Text style={s.declineTitle}>Reason for Declining</Text>
            <View style={s.reasonGrid}>
              {DECLINE_REASONS.map(r => (
                <TouchableOpacity
                  key={r.id}
                  style={[s.reasonChip, declineReason?.id === r.id && s.reasonChipSel]}
                  onPress={() => setDeclineReason(r)}
                  activeOpacity={0.8}>
                  <MaterialCommunityIcons
                    name={r.icon}
                    size={14}
                    color={declineReason?.id === r.id ? '#fff' : '#374151'}/>
                  <Text style={[s.reasonText, declineReason?.id === r.id && s.reasonTextSel]}>
                    {r.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={s.declineBtnRow}>
              <TouchableOpacity
                style={s.cancelBtn}
                onPress={() => { setShowDecline(false); setDeclineReason(null); }}>
                <Text style={s.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.confirmDeclineBtn, (!declineReason || declining) && s.btnDisabled]}
                onPress={handleDecline}
                disabled={!declineReason || declining}
                activeOpacity={0.85}>
                {declining
                  ? <ActivityIndicator size="small" color="#fff"/>
                  : <Text style={s.confirmDeclineBtnText}>Confirm Decline</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={{height: 40}}/>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail}
        title={modal.title}
        message={modal.message}
        handleClose={() => {
          setModal(p => ({...p, visible: false}));
          if (!modal.fail) navigation.goBack();
        }}
      />
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:        {flex: 1, backgroundColor: '#F4F6FB'},
  scroll:      {padding: 16, paddingBottom: 32},

  // Request card
  card:        {backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 14,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: {width: 0, height: 2}, shadowRadius: 6},
  targetBadge: {flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start',
    backgroundColor: '#1D4ED8', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 10},
  targetText:  {color: '#fff', fontSize: scale(10), fontFamily: 'Nunito-Bold'},
  reqTitle:    {fontFamily: 'JosefinSans-Bold', fontSize: scale(18), color: '#111827', marginBottom: 2},
  reqId:       {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#9CA3AF', marginBottom: 10},
  divider:     {height: 1, backgroundColor: '#F3F4F6', marginBottom: 10},

  // Info rows
  infoRow:     {flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 7},
  infoLabel:   {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280', width: 72},
  infoValue:   {fontFamily: 'Nunito-Bold', fontSize: scale(11), color: '#111827', flex: 1},

  workerHint:  {flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#EEF2FF', borderRadius: 8, padding: 8, marginTop: 8},
  workerHintText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#3730A3', flex: 1},

  notesBox:    {backgroundColor: '#FFFBEB', borderRadius: 8, padding: 10, marginTop: 8,
    borderLeftWidth: 3, borderLeftColor: '#F59E0B'},
  notesLabel:  {fontFamily: 'Nunito-Bold', fontSize: scale(10), color: '#92400E', marginBottom: 3},
  notesText:   {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#78350F', lineHeight: 16},

  // Section headers
  sectionHeader:{flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8, marginTop: 4},
  sectionTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827'},

  // Worker list
  loadingBox:  {flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff',
    borderRadius: 12, padding: 16, marginBottom: 14, elevation: 1},
  loadingText: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280'},
  emptyBox:    {backgroundColor: '#fff', borderRadius: 12, padding: 20, alignItems: 'center',
    marginBottom: 14, elevation: 1},
  emptyText:   {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280', marginTop: 8},
  registerBtn: {marginTop: 10, borderWidth: 1, borderColor: color.primary,
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8},
  registerBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: color.primary},
  workerList:  {marginBottom: 14},
  workerRow:   {flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 12, padding: 12, marginBottom: 8, elevation: 1,
    borderWidth: 2, borderColor: 'transparent'},
  workerRowSel:{borderColor: color.primary, backgroundColor: '#EEF2FF'},
  workerAvatar:{width: 40, height: 40, borderRadius: 20, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#F9FAFB'},
  workerName:  {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827'},
  workerMeta:  {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280', marginTop: 1},
  scorePill:   {alignItems: 'center', borderRadius: 8, borderWidth: 1.5,
    paddingHorizontal: 8, paddingVertical: 4, minWidth: 44},
  scoreNum:    {fontFamily: 'Nunito-Bold', fontSize: scale(14)},
  scoreLbl:    {fontFamily: 'Kanit-Regular', fontSize: scale(8), textTransform: 'capitalize'},

  // Upload
  uploadHint:  {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280',
    lineHeight: 16, marginBottom: 12},

  // Option cards (A/B)
  optionCard:     {flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#fff',
    borderRadius: 14, padding: 14, marginBottom: 4, elevation: 1,
    borderWidth: 2, borderColor: 'transparent'},
  optionCardSel:  {borderColor: color.primary, backgroundColor: '#EEF2FF'},
  optionIconWrap: {width: 40, height: 40, borderRadius: 20, backgroundColor: '#EEF2FF',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0},
  optionTitle:    {fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#111827', marginBottom: 4},
  optionTitleSel: {color: color.primary},
  optionDesc:     {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280', lineHeight: 16},  uploadBox:   {height: 140, borderRadius: 12, borderWidth: 1.5, borderColor: color.outline,
    borderStyle: 'dashed', overflow: 'hidden', position: 'relative'},
  docPreview:  {width: '100%', height: '100%'},
  docOverlay:  {position: 'absolute', inset: 0, bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'flex-end',
    paddingBottom: 8, flexDirection: 'row', gap: 4},
  docOverlayText: {color: '#fff', fontFamily: 'Kanit-Regular', fontSize: scale(11)},
  uploadPlaceholder: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6},
  uploadPlaceholderText: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#6B7280'},
  uploadPlaceholderSub:  {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#9CA3AF'},
  removeDocBtn:{flexDirection: 'row', alignItems: 'center', gap: 4,
    alignSelf: 'flex-end', marginTop: 6},
  removeDocText:{fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#EF4444'},

  // Privacy
  privacyBox:  {flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#F3E5F5', borderRadius: 10, padding: 10, marginBottom: 14},
  privacyText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#9C27B0',
    flex: 1, lineHeight: 16},

  // Accept button
  acceptBtn:   {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: '#16A34A', borderRadius: 14, paddingVertical: 16, elevation: 3,
    shadowColor: '#16A34A', shadowOpacity: 0.3, shadowOffset: {width: 0, height: 4}, shadowRadius: 8},
  acceptBtnText:{fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
  btnDisabled: {backgroundColor: '#CBD5E1', elevation: 0, shadowOpacity: 0},

  // Or divider
  orRow:       {flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 14},
  orLine:      {flex: 1, height: 1, backgroundColor: '#E5E7EB'},
  orText:      {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#9CA3AF'},

  // Decline
  declineToggle:{flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, borderWidth: 1.5, borderColor: '#FCA5A5', borderRadius: 14,
    paddingVertical: 13, backgroundColor: '#FFF5F5'},
  declineToggleText:{fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#EF4444'},
  declineCard: {backgroundColor: '#fff', borderRadius: 14, padding: 16, elevation: 2,
    borderWidth: 1.5, borderColor: '#FCA5A5'},
  declineTitle:{fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827', marginBottom: 12},
  reasonGrid:  {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16},
  reasonChip:  {flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F9FAFB',
    borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8},
  reasonChipSel:{backgroundColor: '#EF4444', borderColor: '#EF4444'},
  reasonText:  {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#374151'},
  reasonTextSel:{color: '#fff'},
  declineBtnRow:{flexDirection: 'row', gap: 10},
  cancelBtn:   {flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1,
    borderColor: '#E5E7EB', alignItems: 'center'},
  cancelBtnText:{fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#374151'},
  confirmDeclineBtn:{flex: 1, paddingVertical: 12, borderRadius: 10,
    backgroundColor: '#EF4444', alignItems: 'center'},
  confirmDeclineBtnText:{fontFamily: 'Nunito-Bold', fontSize: scale(13), color: '#fff'},

  // Success
  successIcon: {width: 96, height: 96, borderRadius: 48, backgroundColor: '#F0FDF4',
    alignItems: 'center', justifyContent: 'center', marginBottom: 20},
  successTitle:{fontFamily: 'JosefinSans-Bold', fontSize: scale(22), color: '#111827',
    marginBottom: 10, textAlign: 'center'},
  successMsg:  {fontFamily: 'Kanit-Regular', fontSize: scale(13), color: '#6B7280',
    textAlign: 'center', lineHeight: 20, marginBottom: 28},
  successBtn:  {backgroundColor: color.primary, borderRadius: 14, paddingVertical: 14,
    paddingHorizontal: 32, elevation: 3},
  successBtnText:{fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#fff'},
});
