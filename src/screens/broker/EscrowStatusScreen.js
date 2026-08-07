/**
 * EscrowStatusScreen — broker views escrow status for all their placements
 *
 * Shows:
 *  - Per-placement escrow cards (HELD / RELEASED / DISPUTED / REFUNDED)
 *  - Fee breakdown (gross salary, 10% broker commission, 5% platform fee)
 *  - Dispute button on HELD escrows
 *  - Summary totals at the top
 */
import React, {useCallback, useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {getBrokerEscrows, disputeEscrow} from '../../services/BrokerApiService';

// ── Escrow status meta ────────────────────────────────────────────────────────
const STATUS_META = {
  HELD:     {label: 'Held in Escrow', color: '#D97706', bg: '#FFF7E6', icon: 'lock-outline'},
  RELEASED: {label: 'Released',       color: '#0E9F6E', bg: '#E6F7F0', icon: 'check-circle-outline'},
  DISPUTED: {label: 'Disputed',       color: '#EF4444', bg: '#FEF2F2', icon: 'alert-circle-outline'},
  REFUNDED: {label: 'Refunded',       color: '#6B7280', bg: '#F3F4F6', icon: 'cash-refund'},
};
const statusMeta = s => STATUS_META[s?.toUpperCase()] || STATUS_META.HELD;

const fmt = n => Number(n || 0).toLocaleString();
const fmtDate = d => {
  try { return new Date(d).toLocaleDateString('en-ET', {day: '2-digit', month: 'short', year: 'numeric'}); }
  catch { return '—'; }
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function EscrowStatusScreen({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const brokerPartyId = userInfo?.party_id || userInfo?.partyId || userInfo?._id || '';

  const [escrows,    setEscrows]    = useState([]);
  const [isLoading,  setIsLoading]  = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [disputing,  setDisputing]  = useState(null); // escrowId being disputed

  const loadEscrows = useCallback(async () => {
    if (!brokerPartyId) { setIsLoading(false); return; }
    try {
      const data = await getBrokerEscrows(brokerPartyId);
      const list = data?.escrows || (Array.isArray(data) ? data : []);
      setEscrows(list);
    } catch (_) {
      setEscrows([]);
    } finally {
      setIsLoading(false);
    }
  }, [brokerPartyId]);

  useEffect(() => { loadEscrows(); }, [loadEscrows]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadEscrows();
    setRefreshing(false);
  }, [loadEscrows]);

  // Totals
  const totalHeld     = escrows.filter(e => e.status === 'HELD').reduce((s, e) => s + (e.amount || 0), 0);
  const totalReleased = escrows.filter(e => e.status === 'RELEASED').reduce((s, e) => s + (e.amount || 0), 0);
  const totalDisputed = escrows.filter(e => e.status === 'DISPUTED').length;

  // ── Raise dispute ────────────────────────────────────────────────────────────
  const handleDispute = (escrow) => {
    Alert.prompt
      ? Alert.prompt(
          'Raise Dispute',
          `Describe the issue with this placement:\n${escrow.metadata?.workerName || escrow.projectId}`,
          async (reason) => {
            if (!reason?.trim()) return;
            await submitDispute(escrow.escrowId, reason);
          },
          'plain-text',
        )
      : Alert.alert(
          'Raise Dispute',
          'Contact support at support@besewonline.com or call +251-900-000-000 to raise a dispute for this placement.',
          [
            {text: 'Cancel', style: 'cancel'},
            {
              text: 'Submit Dispute',
              style: 'destructive',
              onPress: () => submitDispute(escrow.escrowId, 'Dispute raised via mobile app'),
            },
          ],
        );
  };

  const submitDispute = async (escrowId, reason) => {
    setDisputing(escrowId);
    try {
      await disputeEscrow({escrowId, disputeReason: reason, raisedBy: 'broker'});
      Alert.alert('Dispute Raised', 'Your dispute has been submitted. Admin will review and contact you within 24 hours.');
      await loadEscrows();
    } catch (e) {
      Alert.alert('Error', e?.message || 'Could not submit dispute. Please contact support.');
    } finally {
      setDisputing(null);
    }
  };

  return (
    <View style={s.root}>
      <TransparentNav back title="Escrow Status" />

      <ScrollView
        contentContainerStyle={s.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[color.primary]} />}>

        {/* ── Info banner ── */}
        <View style={s.infoBanner}>
          <MaterialCommunityIcons name="information-outline" size={16} color={color.primary} />
          <Text style={s.infoText}>
            When a household confirms placement, their payment is held in escrow.
            Funds are released to you (10% commission) once placement is confirmed by the platform.
          </Text>
        </View>

        {/* ── Summary row ── */}
        {escrows.length > 0 && (
          <View style={s.summaryRow}>
            {[
              {label: 'Held',     val: `${fmt(totalHeld)} ETB`,     color: '#D97706'},
              {label: 'Released', val: `${fmt(totalReleased)} ETB`, color: '#0E9F6E'},
              {label: 'Disputed', val: String(totalDisputed),        color: '#EF4444'},
            ].map((item, i) => (
              <View key={i} style={[s.summaryBox, {borderTopColor: item.color}]}>
                <Text style={[s.summaryVal, {color: item.color}]}>{item.val}</Text>
                <Text style={s.summaryLabel}>{item.label}</Text>
              </View>
            ))}
          </View>
        )}

        {/* ── Escrow cards ── */}
        {isLoading ? (
          <ActivityIndicator color={color.primary} style={{marginTop: 40}} />
        ) : escrows.length === 0 ? (
          <View style={s.empty}>
            <MaterialCommunityIcons name="lock-open-outline" size={56} color={color.outline} />
            <Text style={s.emptyTitle}>No escrow entries yet</Text>
            <Text style={s.emptyText}>
              Escrow entries appear here once a household confirms a placement and initiates payment.
            </Text>
          </View>
        ) : (
          escrows.map((escrow, i) => {
            const meta       = statusMeta(escrow.status);
            const gross      = escrow.metadata?.grossSalary  || 0;
            const commission = escrow.metadata?.brokerCommission || Math.round(gross * 0.10);
            const platformFee= escrow.metadata?.platformFee  || Math.round(gross * 0.05);
            const isDisputing= disputing === escrow.escrowId;

            return (
              <View key={escrow.escrowId || i} style={[s.card, {borderLeftColor: meta.color}]}>

                {/* Header */}
                <View style={s.cardHeader}>
                  <View style={[s.statusBadge, {backgroundColor: meta.bg}]}>
                    <MaterialCommunityIcons name={meta.icon} size={14} color={meta.color} />
                    <Text style={[s.statusText, {color: meta.color}]}>{meta.label}</Text>
                  </View>
                  <Text style={s.escrowId}>{escrow.escrowId || '—'}</Text>
                </View>

                {/* Placement info */}
                <View style={s.detailBlock}>
                  {escrow.metadata?.workerName && (
                    <Row label="Worker"    value={escrow.metadata.workerName} />
                  )}
                  {escrow.metadata?.householdName && (
                    <Row label="Household" value={escrow.metadata.householdName} />
                  )}
                  <Row label="Placement ID" value={escrow.projectId} />
                  <Row label="Date"         value={fmtDate(escrow.createdAt)} />
                </View>

                {/* Fee breakdown */}
                <View style={s.breakdownBlock}>
                  <Text style={s.breakdownTitle}>Payment Breakdown</Text>
                  <Row label="Gross salary (worker)"  value={`${fmt(gross)} ETB`} />
                  <Row label="Your commission (10%)"  value={`${fmt(commission)} ETB`} highlight />
                  <Row label="Platform fee (5%)"       value={`${fmt(platformFee)} ETB`} />
                  <View style={s.totalRow}>
                    <Text style={s.totalLabel}>Total household paid</Text>
                    <Text style={s.totalVal}>{fmt(escrow.amount)} ETB</Text>
                  </View>
                </View>

                {/* Release info */}
                {escrow.status === 'RELEASED' && (
                  <View style={[s.releasedBanner]}>
                    <MaterialCommunityIcons name="check-circle" size={16} color="#0E9F6E" />
                    <Text style={s.releasedText}>
                      Commission of {fmt(commission)} ETB released.
                      {escrow.releasedAt ? ` Released on ${fmtDate(escrow.releasedAt)}.` : ''}
                    </Text>
                  </View>
                )}

                {escrow.status === 'DISPUTED' && (
                  <View style={[s.disputedBanner]}>
                    <MaterialCommunityIcons name="alert" size={16} color="#EF4444" />
                    <Text style={s.disputedText}>
                      Dispute raised by {escrow.disputeRaisedBy || 'party'}.
                      {escrow.disputeReason ? ` Reason: ${escrow.disputeReason}` : ''}
                    </Text>
                  </View>
                )}

                {escrow.status === 'REFUNDED' && (
                  <View style={s.refundedBanner}>
                    <MaterialCommunityIcons name="cash-refund" size={16} color="#6B7280" />
                    <Text style={s.refundedText}>
                      Payment refunded to household.
                      {escrow.releaseReason ? ` Reason: ${escrow.releaseReason}` : ''}
                    </Text>
                  </View>
                )}

                {/* Dispute button — only on HELD */}
                {escrow.status === 'HELD' && (
                  <TouchableOpacity
                    style={[s.disputeBtn, isDisputing && {opacity: 0.6}]}
                    onPress={() => handleDispute(escrow)}
                    disabled={isDisputing}
                    activeOpacity={0.8}>
                    {isDisputing ? (
                      <ActivityIndicator size="small" color="#EF4444" />
                    ) : (
                      <MaterialCommunityIcons name="alert-circle-outline" size={15} color="#EF4444" />
                    )}
                    <Text style={s.disputeBtnText}>Raise Dispute</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
        <View style={{height: 40}} />
      </ScrollView>
    </View>
  );
}

// ── Small row helper ──────────────────────────────────────────────────────────
const Row = ({label, value, highlight}) => (
  <View style={s.row}>
    <Text style={s.rowLabel}>{label}</Text>
    <Text style={[s.rowValue, highlight && {color: color.primary, fontFamily: 'Nunito-Bold'}]}>
      {value || '—'}
    </Text>
  </View>
);

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: '#F4F6FB'},
  scroll: {padding: 14, paddingBottom: 50},

  infoBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#EEF4FF', borderRadius: 12, padding: 12, marginBottom: 14,
  },
  infoText: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#374151', lineHeight: scale(16)},

  summaryRow: {flexDirection: 'row', gap: 8, marginBottom: 14},
  summaryBox: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 10,
    alignItems: 'center', elevation: 2, borderTopWidth: 3,
  },
  summaryVal:   {fontFamily: 'Nunito-Bold', fontSize: scale(13)},
  summaryLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#6B7280', marginTop: 2},

  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    marginBottom: 12, elevation: 2, borderLeftWidth: 4,
  },
  cardHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10},
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  statusText: {fontFamily: 'Nunito-Bold', fontSize: scale(11)},
  escrowId:   {fontFamily: 'Kanit-Regular', fontSize: scale(10), color: '#9CA3AF'},

  detailBlock: {
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
    paddingBottom: 10, marginBottom: 10,
  },
  breakdownBlock: {marginBottom: 10},
  breakdownTitle: {
    fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#111827',
    marginBottom: 6,
  },

  row: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5},
  rowLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280', flex: 1},
  rowValue: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#111827', textAlign: 'right'},

  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F3F4F6', marginTop: 4,
  },
  totalLabel: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#111827'},
  totalVal:   {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: color.primary},

  releasedBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    backgroundColor: '#E6F7F0', borderRadius: 10, padding: 10, marginBottom: 6,
  },
  releasedText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#0E9F6E', flex: 1},

  disputedBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    backgroundColor: '#FEF2F2', borderRadius: 10, padding: 10, marginBottom: 6,
  },
  disputedText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#EF4444', flex: 1},

  refundedBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    backgroundColor: '#F3F4F6', borderRadius: 10, padding: 10, marginBottom: 6,
  },
  refundedText: {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#6B7280', flex: 1},

  disputeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderWidth: 1.5, borderColor: '#EF4444', borderRadius: 10,
    paddingVertical: 9, marginTop: 6,
  },
  disputeBtnText: {fontFamily: 'Nunito-Bold', fontSize: scale(12), color: '#EF4444'},

  empty: {alignItems: 'center', justifyContent: 'center', padding: 48},
  emptyTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(15), color: '#111827', marginTop: 12},
  emptyText:  {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280', textAlign: 'center', marginTop: 6},
});
