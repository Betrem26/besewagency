/**
 * BrokerReportsScreen — View household reports filed against broker
 * Displays trust score impact and allows broker to respond
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, TextInput, Modal, ActivityIndicator,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TopNavigationBar from '../../components/TopNavigation/TopNavigationBar';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {getBrokerReports, getBrokerTrustStats, respondToReport} from '../../services/BrokerApiService';

const REPORT_STATUS_META = {
  PENDING: {label: 'Pending Review', color: '#F59E0B', bg: '#FEF3C7', icon: 'clock-outline'},
  UNDER_REVIEW: {label: 'Under Review', color: '#3680E1', bg: '#E3F2FD', icon: 'eye-outline'},
  RESOLVED_REFUNDED: {label: 'Refunded', color: '#EF4444', bg: '#FEE2E2', icon: 'cash-refund'},
  RESOLVED_NO_FAULT: {label: 'No Fault', color: '#10B981', bg: '#D1FAE5', icon: 'check-circle'},
  BROKER_FAULT: {label: 'Broker Fault', color: '#DC2626', bg: '#FEE2E2', icon: 'alert-circle'},
  WORKER_REPLACED: {label: 'Worker Replaced', color: '#8B5CF6', bg: '#EDE9FE', icon: 'account-switch'},
  DISMISSED: {label: 'Dismissed', color: '#6B7280', bg: '#F3F4F6', icon: 'close-circle'},
};

const ISSUE_TYPE_LABELS = {
  WORKER_NO_SHOW: 'Worker No-Show',
  WORKER_MISCONDUCT: 'Worker Misconduct',
  WORKER_UNQUALIFIED: 'Worker Unqualified',
  BROKER_MISREPRESENTATION: 'Misrepresentation',
  BROKER_NO_REPLACEMENT: 'No Replacement',
  CONTRACT_BREACH: 'Contract Breach',
  PAYMENT_DISPUTE: 'Payment Dispute',
  OTHER: 'Other Issue',
};

export default function BrokerReportsScreen({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const [reports, setReports] = useState([]);
  const [trustStats, setTrustStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [responseModal, setResponseModal] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const brokerId = userInfo?.party_id || userInfo?.sub || userInfo?._id;

  // Guard against concurrent loads
  const loadingRef = React.useRef(false);

  const loadData = async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    try {
      const [reportsData, stats] = await Promise.all([
        getBrokerReports(brokerId).catch(() => null),
        getBrokerTrustStats(brokerId).catch(() => null),
      ]);
      setReports(reportsData?.reports || (Array.isArray(reportsData) ? reportsData : []));
      setTrustStats(stats || {
        trust_score: 80, trust_tier: 'bronze',
        successful_placements: 0, total_reports: 0,
        reports_at_fault: 0, average_rating: 0, is_suspended: false,
      });
    } catch (_) {}
    finally {
      setLoading(false);
      loadingRef.current = false;
    }
  };

  useEffect(() => { loadData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleRespond = (report) => {
    setSelectedReport(report);
    setResponseText('');
    setResponseModal(true);
  };

  const submitResponse = async () => {
    if (!responseText.trim()) return;
    setSubmitting(true);
    try {
      await respondToReport(selectedReport.report_id, {
        broker_response: responseText.trim(),
        will_provide_replacement: false,
      });
      setResponseModal(false);
      await loadData();
    } catch (_) {}
    finally { setSubmitting(false); }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <TopNavigationBar back backLabel="Dashboard" />
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={color.primary} />
          <Text style={[textStyles.text_regular, {marginTop: 12, color: color.textGray}]}>
            Loading reports...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TopNavigationBar back backLabel="Dashboard" />
      
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>

        {/* Trust Score Summary */}
        {trustStats && (
          <View style={[styles.trustCard, {backgroundColor: getTrustTierBg(trustStats.trust_tier)}]}>
            <View style={styles.trustHeader}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>Trust Score Status</Text>
              <View style={[styles.trustBadge, {
                backgroundColor: getTrustTierColor(trustStats.trust_tier)+'20',
                borderColor: getTrustTierColor(trustStats.trust_tier)+'40',
              }]}>
                <Text style={[textStyles.text_Bold, {
                  fontSize: scale(20),
                  color: getTrustTierColor(trustStats.trust_tier)
                }]}>
                  {trustStats.trust_score}
                </Text>
              </View>
            </View>

            <View style={styles.trustStats}>
              <StatRow icon="trophy-outline" label="Trust Tier" 
                value={getTrustTierIcon(trustStats.trust_tier) + ' ' + getTrustTierLabel(trustStats.trust_tier)}
                color={getTrustTierColor(trustStats.trust_tier)} />
              <StatRow icon="check-circle" label="Successful Placements" 
                value={trustStats.successful_placements} color="#10B981" />
              <StatRow icon="alert-circle" label="Total Reports Filed" 
                value={trustStats.total_reports} color="#F59E0B" />
              <StatRow icon="alert-octagon" label="Reports At Fault" 
                value={trustStats.reports_at_fault} color="#EF4444" />
              {trustStats.average_rating > 0 && (
                <StatRow icon="star" label="Average Rating" 
                  value={trustStats.average_rating.toFixed(1) + ' / 5.0'} color="#F59E0B" />
              )}
            </View>
          </View>
        )}

        {/* Reports List */}
        <View style={styles.section}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 12}]}>
            Reports History ({reports.length})
          </Text>

          {reports.length === 0 ? (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="shield-check" size={48} color={color.green} />
              <Text style={[textStyles.text_Bold, {fontSize: scale(15), marginTop: 12}]}>
                No Reports Filed
              </Text>
              <Text style={[textStyles.text_regular, {fontSize: scale(12), color: color.textGray, marginTop: 4, textAlign: 'center'}]}>
                You have a clean record! Keep providing excellent service to maintain your trust score.
              </Text>
            </View>
          ) : (
            reports.map(report => {
              const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.PENDING;
              const canRespond = report.status === 'PENDING' && !report.broker_response;
              
              return (
                <View key={report.report_id} style={styles.reportCard}>
                  <View style={styles.reportHeader}>
                    <View style={[styles.statusBadge, {backgroundColor: meta.bg}]}>
                      <MaterialCommunityIcons name={meta.icon} size={12} color={meta.color} />
                      <Text style={[textStyles.text_regular, {fontSize: scale(9), color: meta.color, marginLeft: 4}]}>
                        {meta.label}
                      </Text>
                    </View>
                    <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray}]}>
                      {new Date(report.created_at).toLocaleDateString()}
                    </Text>
                  </View>

                  <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginTop: 8}]}>
                    {ISSUE_TYPE_LABELS[report.issue_type] || report.issue_type}
                  </Text>

                  <Text style={[textStyles.text_regular, {fontSize: scale(11), color: color.textGray, marginTop: 4}]}>
                    {report.description}
                  </Text>

                  {report.severity && (
                    <View style={styles.severityRow}>
                      <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray}]}>
                        Severity:
                      </Text>
                      <View style={{flexDirection: 'row', marginLeft: 6}}>
                        {[1,2,3,4,5].map(level => (
                          <MaterialCommunityIcons
                            key={level}
                            name="alert"
                            size={14}
                            color={level <= report.severity ? '#EF4444' : '#E5E7EB'}
                          />
                        ))}
                      </View>
                    </View>
                  )}

                  {report.trust_score_penalty && report.trust_score_penalty < 0 && (
                    <View style={styles.penaltyBadge}>
                      <MaterialCommunityIcons name="alert-circle" size={14} color="#DC2626" />
                      <Text style={[textStyles.text_Bold, {fontSize: scale(11), color: '#DC2626', marginLeft: 4}]}>
                        Trust Score: {report.trust_score_penalty} points
                      </Text>
                    </View>
                  )}

                  {report.broker_response && (
                    <View style={styles.responseBox}>
                      <Text style={[textStyles.text_Bold, {fontSize: scale(10), color: color.textGray}]}>
                        Your Response:
                      </Text>
                      <Text style={[textStyles.text_regular, {fontSize: scale(11), marginTop: 4}]}>
                        {report.broker_response}
                      </Text>
                    </View>
                  )}

                  {canRespond && (
                    <TouchableOpacity
                      style={styles.respondBtn}
                      onPress={() => handleRespond(report)}
                      activeOpacity={0.8}>
                      <MaterialCommunityIcons name="message-reply-text" size={16} color={color.white} />
                      <Text style={[textStyles.text_Bold, {fontSize: scale(12), color: color.white, marginLeft: 6}]}>
                        Submit Response
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
        </View>

        <View style={{height: 30}} />
      </ScrollView>

      {/* Response Modal */}
      <Modal
        visible={responseModal}
        transparent
        animationType="slide"
        onRequestClose={() => setResponseModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>
                Respond to Report
              </Text>
              <TouchableOpacity onPress={() => setResponseModal(false)}>
                <MaterialCommunityIcons name="close" size={24} color={color.textGray} />
              </TouchableOpacity>
            </View>

            {selectedReport && (
              <View style={styles.modalBody}>
                <Text style={[textStyles.text_regular, {fontSize: scale(11), color: color.textGray, marginBottom: 12}]}>
                  Issue: {ISSUE_TYPE_LABELS[selectedReport.issue_type]}
                </Text>

                <TextInput
                  style={styles.responseInput}
                  placeholder="Explain your side of the situation..."
                  placeholderTextColor={color.textGray}
                  multiline
                  numberOfLines={6}
                  value={responseText}
                  onChangeText={setResponseText}
                  textAlignVertical="top"
                />

                <TouchableOpacity
                  style={[styles.submitBtn, !responseText.trim() && styles.submitBtnDisabled]}
                  onPress={submitResponse}
                  disabled={!responseText.trim() || submitting}
                  activeOpacity={0.8}>
                  {submitting ? (
                    <ActivityIndicator size="small" color={color.white} />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="send" size={16} color={color.white} />
                      <Text style={[textStyles.text_Bold, {fontSize: scale(13), color: color.white, marginLeft: 6}]}>
                        Submit Response
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function StatRow({icon, label, value, color: iconColor}) {
  return (
    <View style={styles.statRow}>
      <MaterialCommunityIcons name={icon} size={16} color={iconColor} />
      <Text style={[textStyles.text_regular, {fontSize: scale(11), color: color.textGray, marginLeft: 8, flex: 1}]}>
        {label}
      </Text>
      <Text style={[textStyles.text_Bold, {fontSize: scale(12)}]}>
        {value}
      </Text>
    </View>
  );
}

const getTrustTierColor = (tier) => {
  const colors = {
    gold: '#F59E0B', silver: '#94A3B8', bronze: '#D97706',
    at_risk: '#F59E0B', suspended: '#EF4444',
  };
  return colors[tier] || '#6B7280';
};

const getTrustTierBg = (tier) => {
  const bgs = {
    gold: '#FFFBEB', silver: '#F8FAFC', bronze: '#FFFBEB',
    at_risk: '#FEF3C7', suspended: '#FEF2F2',
  };
  return bgs[tier] || '#F9FAFB';
};

const getTrustTierIcon = (tier) => {
  const icons = {
    gold: '⭐', silver: '🥈', bronze: '🥉',
    at_risk: '⚠️', suspended: '🚫',
  };
  return icons[tier] || '•';
};

const getTrustTierLabel = (tier) => {
  const labels = {
    gold: 'Gold Trust', silver: 'Silver Trust', bronze: 'Bronze',
    at_risk: 'At Risk', suspended: 'Suspended',
  };
  return labels[tier] || tier;
};

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  scroll: {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  loading: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  trustCard: {backgroundColor: color.white, borderRadius: 14, padding: 16, marginBottom: 16, elevation: 2},
  trustHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16},
  trustBadge: {alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 2},
  trustStats: {gap: 10},
  statRow: {flexDirection: 'row', alignItems: 'center'},
  section: {marginBottom: 16},
  empty: {alignItems: 'center', padding: 40, backgroundColor: color.white, borderRadius: 14, elevation: 2},
  reportCard: {backgroundColor: color.white, borderRadius: 12, padding: 14, marginBottom: 12, elevation: 2},
  reportHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  statusBadge: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6},
  severityRow: {flexDirection: 'row', alignItems: 'center', marginTop: 8},
  penaltyBadge: {flexDirection: 'row', alignItems: 'center', marginTop: 8, padding: 8, backgroundColor: '#FEE2E2', borderRadius: 8},
  responseBox: {marginTop: 12, padding: 10, backgroundColor: '#F3F4F6', borderRadius: 8},
  respondBtn: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12, padding: 12, backgroundColor: color.primary, borderRadius: 10},
  modalOverlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end'},
  modalContent: {backgroundColor: color.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 30},
  modalHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderColor: '#E5E7EB'},
  modalBody: {padding: 20},
  responseInput: {borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, padding: 12, fontSize: scale(12), fontFamily: 'Kanit-Regular', minHeight: 120},
  submitBtn: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16, padding: 14, backgroundColor: color.primary, borderRadius: 10},
  submitBtnDisabled: {opacity: 0.5},
});
