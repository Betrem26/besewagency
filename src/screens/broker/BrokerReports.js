/**
 * BrokerReports — View household reports filed against this broker
 * Displays trust score, recent reports, and response functionality
 */
import React, {useContext, useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, TextInput, Modal, ActivityIndicator,
} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import TransparentNav from '../../components/TopNavigation/TransparentNav/TransparentNav';
import {AuthContext} from '../../Hooks/useContext/AuthContext';
import {getBrokerReports, getReportById, respondToReport, getBrokerTrustStats} from '../../services/BrokerApiService';
import SuccessFailModal from '../../components/modal/SuccessFailModal';

const REPORT_STATUS_META = {
  PENDING: {label: 'Pending Review', color: '#F59E0B', bg: '#FEF3C7', icon: 'clock-outline'},
  UNDER_REVIEW: {label: 'Under Review', color: '#3680E1', bg: '#E3F2FD', icon: 'eye-outline'},
  RESOLVED_REFUNDED: {label: 'Refunded', color: '#EF4444', bg: '#FEE2E2', icon: 'alert-circle'},
  RESOLVED_NO_FAULT: {label: 'No Fault', color: '#10B981', bg: '#D1FAE5', icon: 'check-circle'},
  BROKER_FAULT: {label: 'Broker Fault', color: '#EF4444', bg: '#FEE2E2', icon: 'alert-octagon'},
  WORKER_REPLACED: {label: 'Replaced', color: '#10B981', bg: '#D1FAE5', icon: 'account-switch'},
  DISMISSED: {label: 'Dismissed', color: '#6B7280', bg: '#F3F4F6', icon: 'cancel'},
};

const ISSUE_TYPE_LABELS = {
  WORKER_NO_SHOW: 'Worker No-Show',
  WORKER_MISCONDUCT: 'Worker Misconduct',
  WORKER_UNQUALIFIED: 'Worker Unqualified',
  BROKER_MISREPRESENTATION: 'Broker Misrepresentation',
  BROKER_NO_REPLACEMENT: 'No Replacement Provided',
  CONTRACT_BREACH: 'Contract Breach',
  PAYMENT_DISPUTE: 'Payment Dispute',
  OTHER: 'Other Issue',
};

export default function BrokerReports({navigation}) {
  const {userInfo} = useContext(AuthContext);
  const [reports, setReports] = useState([]);
  const [trustStats, setTrustStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [responseModal, setResponseModal] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [willProvideReplacement, setWillProvideReplacement] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successModal, setSuccessModal] = useState({visible: false, fail: false, title: '', message: ''});

  const brokerId = userInfo?.party_id || userInfo?.sub || userInfo?._id;

  const loadData = async () => {
    try {
      const [reportsData, trustData] = await Promise.all([
        getBrokerReports(brokerId, {page: 1, limit: 50}),
        getBrokerTrustStats(brokerId),
      ]);
      setReports(reportsData.reports || []);
      setTrustStats(trustData);
    } catch (e) {
      console.warn('Failed to load broker reports:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleReportPress = async (reportId) => {
    try {
      const report = await getReportById(reportId);
      setSelectedReport(report);
    } catch (e) {
      console.warn('Failed to load report:', e.message);
    }
  };

  const handleSubmitResponse = async () => {
    if (!responseText.trim()) {
      setSuccessModal({
        visible: true,
        fail: true,
        title: 'Error',
        message: 'Please enter a response',
      });
      return;
    }

    setSubmitting(true);
    try {
      await respondToReport(selectedReport.report_id, {
        broker_response: responseText,
        will_provide_replacement: willProvideReplacement,
      });
      setSuccessModal({
        visible: true,
        fail: false,
        title: 'Response Submitted',
        message: 'Your response has been sent to the admin for review.',
      });
      setResponseModal(false);
      setSelectedReport(null);
      setResponseText('');
      setWillProvideReplacement(false);
      await loadData();
    } catch (e) {
      setSuccessModal({
        visible: true,
        fail: true,
        title: 'Error',
        message: e.message || 'Failed to submit response',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pendingReports = reports.filter(r => r.status === 'PENDING' || r.status === 'UNDER_REVIEW');
  const resolvedReports = reports.filter(r => !['PENDING', 'UNDER_REVIEW'].includes(r.status));

  if (loading) {
    return (
      <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
        <ActivityIndicator size="large" color={color.primary} />
      </View>
    );
  }

  return (
    <View style={{flex: 1, backgroundColor: '#F4F6FB'}}>
      <SuccessFailModal
        modalVisibility={successModal.visible}
        setModalVisibility={v => setSuccessModal(p => ({...p, visible: v}))}
        title={successModal.title}
        message={successModal.message}
        fail={successModal.fail}
      />
      <TransparentNav back backLabel="Dashboard" />
      
      <ScrollView
        contentContainerStyle={{padding: 14, paddingBottom: 40}}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>

        {/* Trust Score Summary */}
        {trustStats && (
          <View style={[styles.trustCard, {backgroundColor: getTrustTierBg(trustStats.trust_tier)}]}>
            <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 10}}>
              <View style={[styles.trustBadge, {
                backgroundColor: getTrustTierColor(trustStats.trust_tier) + '20',
                borderColor: getTrustTierColor(trustStats.trust_tier) + '40',
              }]}>
                <Text style={[textStyles.text_Bold, {
                  fontSize: scale(28),
                  color: getTrustTierColor(trustStats.trust_tier)
                }]}>
                  {trustStats.trust_score}
                </Text>
              </View>
              <View style={{marginLeft: 12, flex: 1}}>
                <Text style={[textStyles.text_Bold, {fontSize: scale(16), color: '#111827'}]}>
                  Your Trust Score
                </Text>
                <Text style={[textStyles.text_regular, {
                  fontSize: scale(12),
                  color: getTrustTierColor(trustStats.trust_tier),
                  textTransform: 'capitalize'
                }]}>
                  {getTrustTierIcon(trustStats.trust_tier)} {trustStats.trust_tier} Tier
                </Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={[textStyles.text_Bold, {fontSize: scale(18), color: '#10B981'}]}>
                  {trustStats.successful_placements}
                </Text>
                <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray}]}>
                  Successful
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[textStyles.text_Bold, {fontSize: scale(18), color: '#F59E0B'}]}>
                  {trustStats.total_reports}
                </Text>
                <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray}]}>
                  Reports
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={[textStyles.text_Bold, {fontSize: scale(18), color: '#EF4444'}]}>
                  {trustStats.reports_at_fault}
                </Text>
                <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray}]}>
                  At Fault
                </Text>
              </View>
              {trustStats.average_rating > 0 && (
                <View style={styles.statBox}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(18), color: '#F59E0B'}]}>
                    {trustStats.average_rating.toFixed(1)}⭐
                  </Text>
                  <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray}]}>
                    Avg Rating
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Pending Reports Section */}
        {pendingReports.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="alert-circle-outline" size={18} color={color.primary} />
              <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginLeft: 6}]}>
                Pending Reports ({pendingReports.length})
              </Text>
            </View>
            {pendingReports.map((report, i) => (
              <ReportCard
                key={i}
                report={report}
                onPress={() => handleReportPress(report.report_id)}
                onRespond={() => {
                  setSelectedReport(report);
                  setResponseModal(true);
                }}
              />
            ))}
          </>
        )}

        {/* Resolved Reports Section */}
        {resolvedReports.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="check-circle-outline" size={18} color={color.textGray} />
              <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginLeft: 6}]}>
                Resolved Reports ({resolvedReports.length})
              </Text>
            </View>
            {resolvedReports.map((report, i) => (
              <ReportCard
                key={i}
                report={report}
                onPress={() => handleReportPress(report.report_id)}
              />
            ))}
          </>
        )}

        {reports.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="clipboard-check-outline" size={60} color={color.outline} />
            <Text style={[textStyles.text_Bold, {fontSize: scale(16), marginTop: 12, color: '#111827'}]}>
              No Reports Filed
            </Text>
            <Text style={[textStyles.text_regular, {
              fontSize: scale(12),
              color: color.textGray,
              textAlign: 'center',
              marginTop: 6
            }]}>
              Great work! No household has filed any issues against you.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Report Details Modal */}
      {selectedReport && !responseModal && (
        <Modal visible={true} animationType="slide" onRequestClose={() => setSelectedReport(null)}>
          <View style={{flex: 1, backgroundColor: '#F4F6FB'}}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setSelectedReport(null)}>
                <AntDesign name="close" size={24} color={color.textBlack} />
              </TouchableOpacity>
              <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>Report Details</Text>
              <View style={{width: 24}} />
            </View>

            <ScrollView contentContainerStyle={{padding: 16}}>
              <ReportDetailCard report={selectedReport} onRespond={() => setResponseModal(true)} />
            </ScrollView>
          </View>
        </Modal>
      )}

      {/* Response Modal */}
      {responseModal && selectedReport && (
        <Modal visible={true} animationType="slide" onRequestClose={() => setResponseModal(false)}>
          <View style={{flex: 1, backgroundColor: '#F4F6FB'}}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setResponseModal(false)}>
                <AntDesign name="close" size={24} color={color.textBlack} />
              </TouchableOpacity>
              <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>Submit Response</Text>
              <View style={{width: 24}} />
            </View>

            <ScrollView contentContainerStyle={{padding: 16}}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 8}]}>
                Your Response
              </Text>
              <TextInput
                style={styles.responseInput}
                value={responseText}
                onChangeText={setResponseText}
                placeholder="Explain your side of the situation..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />

              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setWillProvideReplacement(!willProvideReplacement)}>
                <View style={[styles.checkbox, willProvideReplacement && styles.checkboxChecked]}>
                  {willProvideReplacement && <AntDesign name="check" size={14} color={color.white} />}
                </View>
                <Text style={[textStyles.text_regular, {fontSize: scale(12), flex: 1, marginLeft: 10}]}>
                  I will provide a replacement worker
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitBtn, submitting && {opacity: 0.6}]}
                onPress={handleSubmitResponse}
                disabled={submitting}>
                {submitting ? (
                  <ActivityIndicator color={color.white} />
                ) : (
                  <>
                    <MaterialCommunityIcons name="send" size={18} color={color.white} />
                    <Text style={[textStyles.text_Bold, {fontSize: scale(14), color: color.white, marginLeft: 8}]}>
                      Submit Response
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </Modal>
      )}
    </View>
  );
}

function ReportCard({report, onPress, onRespond}) {
  const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.PENDING;
  const canRespond = ['PENDING', 'UNDER_REVIEW'].includes(report.status) && !report.broker_response;

  return (
    <TouchableOpacity
      style={[styles.reportCard, {borderLeftColor: meta.color}]}
      onPress={onPress}
      activeOpacity={0.85}>
      <View style={styles.reportHeader}>
        <View style={{flex: 1}}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(13), color: '#111827'}]}>
            {ISSUE_TYPE_LABELS[report.issue_type] || report.issue_type}
          </Text>
          <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray, marginTop: 2}]}>
            {report.report_id} • {new Date(report.created_at).toLocaleDateString()}
          </Text>
        </View>
        <View style={[styles.statusBadge, {backgroundColor: meta.bg}]}>
          <MaterialCommunityIcons name={meta.icon} size={12} color={meta.color} />
          <Text style={[textStyles.text_regular, {fontSize: scale(10), color: meta.color, marginLeft: 4}]}>
            {meta.label}
          </Text>
        </View>
      </View>

      <Text style={[textStyles.text_regular, {fontSize: scale(12), color: color.textGray, marginTop: 8}]} numberOfLines={2}>
        {report.description}
      </Text>

      {report.trust_score_penalty && report.trust_score_penalty < 0 && (
        <View style={styles.penaltyBadge}>
          <MaterialCommunityIcons name="alert-decagram" size={14} color="#EF4444" />
          <Text style={[textStyles.text_Bold, {fontSize: scale(11), color: '#EF4444', marginLeft: 4}]}>
            {report.trust_score_penalty} points penalty
          </Text>
        </View>
      )}

      {canRespond && onRespond && (
        <TouchableOpacity style={styles.respondBtn} onPress={onRespond}>
          <MaterialCommunityIcons name="reply" size={14} color={color.primary} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(11), color: color.primary, marginLeft: 4}]}>
            Respond
          </Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

function ReportDetailCard({report, onRespond}) {
  const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.PENDING;
  const canRespond = ['PENDING', 'UNDER_REVIEW'].includes(report.status) && !report.broker_response;

  return (
    <View style={styles.detailCard}>
      <View style={[styles.statusBadge, {backgroundColor: meta.bg, alignSelf: 'flex-start'}]}>
        <MaterialCommunityIcons name={meta.icon} size={14} color={meta.color} />
        <Text style={[textStyles.text_Bold, {fontSize: scale(12), color: meta.color, marginLeft: 6}]}>
          {meta.label}
        </Text>
      </View>

      <Text style={[textStyles.text_Bold, {fontSize: scale(16), marginTop: 12, marginBottom: 4}]}>
        {ISSUE_TYPE_LABELS[report.issue_type] || report.issue_type}
      </Text>
      <Text style={[textStyles.text_regular, {fontSize: scale(11), color: color.textGray}]}>
        Report ID: {report.report_id}
      </Text>
      <Text style={[textStyles.text_regular, {fontSize: scale(11), color: color.textGray}]}>
        Filed: {new Date(report.created_at).toLocaleDateString('en-US', {year: 'numeric', month: 'long', day: 'numeric'})}
      </Text>

      <View style={styles.divider} />

      <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginBottom: 6}]}>Description</Text>
      <Text style={[textStyles.text_regular, {fontSize: scale(12), color: color.textGray, lineHeight: 18}]}>
        {report.description}
      </Text>

      {report.broker_response && (
        <>
          <View style={styles.divider} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginBottom: 6}]}>Your Response</Text>
          <Text style={[textStyles.text_regular, {fontSize: scale(12), color: color.textGray, lineHeight: 18}]}>
            {report.broker_response}
          </Text>
          <Text style={[textStyles.text_regular, {fontSize: scale(10), color: color.textGray, marginTop: 4}]}>
            Submitted: {new Date(report.broker_response_at).toLocaleDateString()}
          </Text>
        </>
      )}

      {report.resolution_notes && (
        <>
          <View style={styles.divider} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginBottom: 6}]}>Admin Resolution</Text>
          <Text style={[textStyles.text_regular, {fontSize: scale(12), color: color.textGray, lineHeight: 18}]}>
            {report.resolution_notes}
          </Text>
          {report.trust_score_penalty && report.trust_score_penalty < 0 && (
            <View style={[styles.penaltyBadge, {marginTop: 8}]}>
              <MaterialCommunityIcons name="alert-decagram" size={14} color="#EF4444" />
              <Text style={[textStyles.text_Bold, {fontSize: scale(11), color: '#EF4444', marginLeft: 4}]}>
                Trust score penalty: {report.trust_score_penalty} points
              </Text>
            </View>
          )}
        </>
      )}

      {canRespond && (
        <TouchableOpacity style={[styles.submitBtn, {marginTop: 16}]} onPress={onRespond}>
          <MaterialCommunityIcons name="reply" size={18} color={color.white} />
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), color: color.white, marginLeft: 8}]}>
            Submit Response
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// Helper functions (same as dashboard)
const getTrustTierColor = (tier) => {
  const colors = {gold: '#F59E0B', silver: '#94A3B8', bronze: '#D97706', at_risk: '#F59E0B', suspended: '#EF4444'};
  return colors[tier] || '#6B7280';
};

const getTrustTierBg = (tier) => {
  const bgs = {gold: '#FFFBEB', silver: '#F8FAFC', bronze: '#FFFBEB', at_risk: '#FEF3C7', suspended: '#FEF2F2'};
  return bgs[tier] || '#F9FAFB';
};

const getTrustTierIcon = (tier) => {
  const icons = {gold: '⭐', silver: '🥈', bronze: '🥉', at_risk: '⚠️', suspended: '🚫'};
  return icons[tier] || '•';
};

const styles = StyleSheet.create({
  trustCard: {backgroundColor: color.white, borderRadius: 16, padding: 16, marginBottom: 16, elevation: 3},
  trustBadge: {alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: 14, borderWidth: 2, minWidth: 80},
  statsRow: {flexDirection: 'row', justifyContent: 'space-around', marginTop: 12, paddingTop: 12,
    borderTopWidth: 1, borderColor: 'rgba(0,0,0,0.06)'},
  statBox: {alignItems: 'center'},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', marginBottom: 10, marginTop: 8},
  reportCard: {backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 10, elevation: 2,
    borderLeftWidth: 4},
  reportHeader: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between'},
  statusBadge: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8},
  penaltyBadge: {flexDirection: 'row', alignItems: 'center', marginTop: 8, padding: 6, backgroundColor: '#FEE2E2',
    borderRadius: 8},
  respondBtn: {flexDirection: 'row', alignItems: 'center', marginTop: 10, paddingTop: 10, borderTopWidth: 1,
    borderColor: '#F3F4F6'},
  emptyState: {alignItems: 'center', padding: 40},
  modalHeader: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16,
    backgroundColor: color.white, borderBottomWidth: 1, borderColor: '#F3F4F6'},
  detailCard: {backgroundColor: color.white, borderRadius: 16, padding: 16, elevation: 2},
  divider: {height: 1, backgroundColor: '#F3F4F6', marginVertical: 16},
  responseInput: {backgroundColor: color.white, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB',
    padding: 12, fontSize: scale(13), fontFamily: 'Kanit-Regular', minHeight: 120, color: '#111827'},
  checkboxRow: {flexDirection: 'row', alignItems: 'center', marginTop: 16, padding: 12, backgroundColor: color.white,
    borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB'},
  checkbox: {width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: color.outline,
    alignItems: 'center', justifyContent: 'center'},
  checkboxChecked: {backgroundColor: color.primary, borderColor: color.primary},
  submitBtn: {flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: color.primary,
    borderRadius: 12, paddingVertical: 14, marginTop: 16},
});
