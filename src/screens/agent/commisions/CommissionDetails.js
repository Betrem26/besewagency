/**
 * CommissionDetails — detail view for a single commission record
 * Receives `commission` param from Commisions list (live Party API shape)
 */
import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, StatusBar, TouchableOpacity,
} from 'react-native';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import {color, textStyles} from '../../../styles/Styles';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';

// ── Status colours ─────────────────────────────────────────────────────────────
const STATUS = {
  paid:    {label: 'Paid',    color: '#0E9F6E', bg: '#E6F7F0', icon: 'check-circle-outline'},
  pending: {label: 'Pending', color: '#D97706', bg: '#FFF7E6', icon: 'clock-outline'},
  overdue: {label: 'Overdue', color: '#C62828', bg: '#FDECEC', icon: 'alert-circle-outline'},
};
const statusOf = s => STATUS[String(s || '').toLowerCase()] || STATUS.pending;

// ── Friendly date ──────────────────────────────────────────────────────────────
const fmtDate = raw => {
  if (!raw) return '—';
  try {
    return new Date(raw).toLocaleDateString('en-ET', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    });
  } catch { return String(raw); }
};

// ── Detail row ─────────────────────────────────────────────────────────────────
const Row = ({label, value, highlight}) => (
  <View style={s.row}>
    <Text style={s.rowLabel}>{label}</Text>
    <Text style={[s.rowValue, highlight && {color: color.primary, fontFamily: 'Nunito-Bold'}]}>
      {value || '—'}
    </Text>
  </View>
);

export default function CommissionDetails({navigation, route}) {
  const {commission} = route?.params || {};

  // Handle both old shape (from hardcoded) and new API-normalised shape
  const c = commission || {};
  const amount    = Number(c.amount || c.commission_amount || 0);
  const currency  = c.currency || 'ETB';
  const status    = statusOf(c.status);
  const gross     = c.gross_salary || amount / 0.10;  // estimated if not present
  const platform  = Math.round((gross || amount) * 0.05);
  const netWorker = gross ? Math.round(gross * 0.95) : null;

  if (!commission) {
    return (
      <View style={s.root}>
        <TransparentNav back title="commission_details" />
        <View style={s.center}>
          <MaterialCommunityIcons name="cash-remove" size={48} color={color.outline} />
          <Text style={s.emptyTitle}>No commission selected</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <StatusBar backgroundColor={color.primary} barStyle="light-content" />
      <TransparentNav back title="commission_details" />

      <ScrollView contentContainerStyle={s.scroll}>

        {/* ── Amount hero ── */}
        <View style={[s.hero, {borderTopColor: status.color}]}>
          <View style={[s.statusBadge, {backgroundColor: status.bg}]}>
            <MaterialCommunityIcons name={status.icon} size={16} color={status.color} />
            <Text style={[s.statusText, {color: status.color}]}>{status.label}</Text>
          </View>
          <Text style={s.heroAmount}>
            {amount.toLocaleString()} {currency}
          </Text>
          <Text style={s.heroLabel}>Commission earned</Text>
          <Text style={s.heroRate}>Rate: 10% of first-month salary</Text>
        </View>

        {/* ── Placement info ── */}
        <View style={s.section}>
          <View style={s.sectionHead}>
            <MaterialCommunityIcons name="account-group-outline" size={16} color={color.primary} />
            <Text style={s.sectionTitle}>Placement Details</Text>
          </View>
          <Row label="Worker reference" value={c.worker_name}  />
          <Row label="Household"        value={c.household}    />
          <Row label="Placement date"   value={fmtDate(c.date)} />
          <Row label="Placement ID"     value={c.placement_id} />
          {!!c.description && <Row label="Notes" value={c.description} />}
        </View>

        {/* ── Payment breakdown ── */}
        <View style={s.section}>
          <View style={s.sectionHead}>
            <MaterialCommunityIcons name="cash-multiple" size={16} color="#0E9F6E" />
            <Text style={s.sectionTitle}>Payment Breakdown</Text>
          </View>
          <Row label="Gross salary (worker)"   value={gross ? `${Math.round(gross).toLocaleString()} ${currency}` : '—'} />
          <Row label="Your commission (10%)"   value={`${amount.toLocaleString()} ${currency}`} highlight />
          <Row label="Platform fee (5% of gross, household pays)" value={platform ? `${platform.toLocaleString()} ${currency}` : '—'} />
          {netWorker && (
            <Row label="Worker take-home (~95%)" value={`${netWorker.toLocaleString()} ${currency}`} />
          )}
          {!!c.payment_ref && (
            <Row label="Payment reference" value={c.payment_ref} />
          )}
        </View>

        {/* ── Status timeline ── */}
        <View style={s.section}>
          <View style={s.sectionHead}>
            <MaterialCommunityIcons name="timeline-outline" size={16} color="#9C27B0" />
            <Text style={s.sectionTitle}>Status</Text>
          </View>
          <View style={[s.statusCard, {backgroundColor: status.bg, borderColor: status.color}]}>
            <MaterialCommunityIcons name={status.icon} size={24} color={status.color} />
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={[s.statusCardTitle, {color: status.color}]}>
                {status.label}
              </Text>
              <Text style={s.statusCardSub}>
                {c.status === 'paid'
                  ? `Payment received via ${c.payment_method || 'transfer'}.`
                  : c.status === 'overdue'
                  ? 'Payment is overdue. Follow up with the household.'
                  : 'Waiting for household to complete payment.'}
              </Text>
            </View>
          </View>
        </View>

        {/* ── How it works ── */}
        <View style={s.infoCard}>
          <MaterialCommunityIcons name="information-outline" size={16} color={color.primary} />
          <Text style={s.infoText}>
            Your 10% commission is calculated on the worker's first-month salary.
            The household pays a separate 5% platform fee — your commission is
            independent and paid directly to you.
          </Text>
        </View>

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   {flex: 1, backgroundColor: color.white},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24},
  emptyTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(15), marginTop: 12},

  hero: {
    backgroundColor: '#fff', borderRadius: 18, padding: 20,
    alignItems: 'center', marginBottom: 12, elevation: 2,
    borderTopWidth: 4,
  },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, marginBottom: 12,
  },
  statusText:  {fontFamily: 'Nunito-Bold', fontSize: scale(12)},
  heroAmount:  {fontFamily: 'Nunito-Bold', fontSize: scale(32), color: '#111827'},
  heroLabel:   {fontFamily: 'Kanit-Regular', fontSize: scale(13), color: color.textGray, marginTop: 4},
  heroRate:    {fontFamily: 'Kanit-Regular', fontSize: scale(11), color: color.textGray, marginTop: 2},

  section: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    marginBottom: 12, elevation: 2,
    shadowColor: '#0B1F3A', shadowOffset: {width:0, height:2},
    shadowOpacity: 0.05, shadowRadius: 6,
  },
  sectionHead: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginBottom: 12, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: '#F0F4FA',
  },
  sectionTitle: {fontFamily: 'Nunito-Bold', fontSize: scale(14), color: '#111827'},

  row: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F8F9FA',
  },
  rowLabel: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: color.textGray, flex: 1},
  rowValue: {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#111827', flex: 1.2, textAlign: 'right'},

  statusCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    borderWidth: 1.5, borderRadius: 14, padding: 14,
  },
  statusCardTitle: {fontFamily: 'Nunito-Bold',   fontSize: scale(14)},
  statusCardSub:   {fontFamily: 'Kanit-Regular', fontSize: scale(12), color: '#6B7280', marginTop: 3, lineHeight: scale(17)},

  infoCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#EEF4FF', borderRadius: 12, padding: 12,
  },
  infoText: {flex: 1, fontFamily: 'Kanit-Regular', fontSize: scale(11), color: '#374151', lineHeight: scale(16)},
});
