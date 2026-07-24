/**
 * Feedback History Screen
 * Shows all past ratings for a worker with trend analysis.
 */
import React, {useContext, useEffect, useState} from 'react';
import {View, Text, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import StarRating from 'react-native-star-rating-widget';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import Button from '../../../components/Button/Button';
import {FeedbackContext, calcAverageRating} from '../../../Hooks/useContext/FeedbackContext';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';

const CATEGORY_LABELS = {
  quality_of_work:    {label: 'Quality of Work',   icon: 'broom',                  color: '#3680E1'},
  reliability:        {label: 'Reliability',        icon: 'clock-check-outline',    color: '#9C27B0'},
  honesty:            {label: 'Honesty',            icon: 'shield-check-outline',   color: '#4CAF50'},
  communication:      {label: 'Communication',      icon: 'message-text-outline',   color: '#FF9800'},
};

export default function FeedbackHistoryScreen({navigation, route}) {
  const {workerId, workerName} = route?.params || {};
  const {
    getWorkerFeedbacks,
    getWorkerStats,
    loadFeedbacks,
    loadBrokerInbox,
    getBrokerInbox,
  } = useContext(FeedbackContext);
  const {userInfo} = useContext(AuthContext);
  const isBroker =
    (userInfo?.appRole || '').toString() === 'broker' ||
    userInfo?.account_type === 2;
  const {getScore} = useContext(TrustScoreContext);
  const [activeTab, setActiveTab] = useState('received');
  const [inbox, setInbox] = useState([]);

  const brokerId =
    userInfo?.account_id ||
    userInfo?.id ||
    userInfo?.party_id ||
    userInfo?._id ||
    null;
  const isBrokerInbox = !workerId;

  useEffect(() => {
    if (workerId) {
      loadFeedbacks(workerId, 'worker');
    } else {
      loadBrokerInbox(brokerId).then(list => setInbox(list || []));
    }
  }, [workerId, brokerId, loadFeedbacks, loadBrokerInbox]);

  const feedbacks = isBrokerInbox
    ? inbox.length
      ? inbox
      : getBrokerInbox(brokerId)
    : getWorkerFeedbacks(workerId || 'demo');
  const stats = isBrokerInbox
    ? {
        avg: calcAverageRating(feedbacks),
        total: feedbacks.length,
        recommend: feedbacks.filter(f => f.would_recommend === true).length,
      }
    : getWorkerStats(workerId || 'demo');
  const {total} = getScore(workerId || 'demo');

  // Category averages across all feedbacks
  const catAverages = Object.keys(CATEGORY_LABELS).reduce((acc, key) => {
    const vals = feedbacks.map(f => f[key]).filter(Boolean);
    acc[key] = vals.length ? parseFloat((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : 0;
    return acc;
  }, {});

  const StarDisplay = ({rating, size = 18, color: c = color.yellow}) => (
    <StarRating
      rating={rating}
      onChange={() => {}}
      maxStars={5}
      starSize={size}
      color={c}
      starStyle={{marginHorizontal: 1}}
    />
  );

  return (
    <View style={styles.container}>
      <TransparentNav
        back
        backLabel="back"
        title={isBrokerInbox ? 'household_feedback' : 'feedback_history'}
      />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Worker / broker inbox hero */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <View style={[styles.avatar, {backgroundColor: color.light_primary}]}>
              <MaterialCommunityIcons
                name={isBrokerInbox ? 'home-heart' : 'account'}
                size={36}
                color={color.primary}
              />
            </View>
            <View style={{marginLeft: 12}}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(17)}]}>
                {isBrokerInbox
                  ? 'Household feedback'
                  : workerName || 'Worker'}
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
                {isBrokerInbox
                  ? `${stats.total} rating${stats.total !== 1 ? 's' : ''} from households`
                  : `${stats.total} rating${stats.total !== 1 ? 's' : ''} received`}
              </Text>
              <View style={{marginTop: 4}}>
                <StarDisplay rating={stats.avg} size={16} />
              </View>
            </View>
          </View>
          {!isBrokerInbox ? <TrustScoreBadge score={total} size="md" /> : null}
        </View>

        {/* Summary stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statBox, {backgroundColor: '#E3F2FD'}]}>
            <Text style={[textStyles.text_Bold, {fontSize: scale(22), color: color.primary}]}>
              {stats.avg || '—'}
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>Avg Rating</Text>
          </View>
          <View style={[styles.statBox, {backgroundColor: '#E8F5E9'}]}>
            <Text style={[textStyles.text_Bold, {fontSize: scale(22), color: color.green}]}>
              {stats.total}
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>Total Reviews</Text>
          </View>
          <View style={[styles.statBox, {backgroundColor: '#FFF3E0'}]}>
            <Text style={[textStyles.text_Bold, {fontSize: scale(22), color: color.yellow}]}>
              {stats.total > 0
                ? `${Math.round((stats.recommend / stats.total) * 100)}%`
                : '—'}
            </Text>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(10)}]}>Recommend</Text>
          </View>
        </View>

        {/* Category averages */}
        {stats.total > 0 && (
          <View style={styles.card}>
            <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 10}]}>
              Category Averages
            </Text>
            {Object.entries(catAverages).map(([key, avg]) => (
              <View key={key} style={{marginBottom: 8}}>
                <View style={styles.catRow}>
                  <MaterialCommunityIcons
                    name={CATEGORY_LABELS[key].icon} size={16}
                    color={CATEGORY_LABELS[key].color}
                  />
                  <Text style={[textStyles.text_regular, {fontSize: scale(12), marginLeft: 6, flex: 1}]}>
                    {CATEGORY_LABELS[key].label}
                  </Text>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(12), color: CATEGORY_LABELS[key].color}]}>
                    {avg > 0 ? avg.toFixed(1) : '—'}/5
                  </Text>
                </View>
                <TrustScoreBar
                  label="" score={avg} maxScore={5}
                  barColor={CATEGORY_LABELS[key].color}
                />
              </View>
            ))}
          </View>
        )}

        {/* Tabs */}
        <View style={styles.tabBar}>
          {['received', 'given'].map((tab, i) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}>
              <Text style={[textStyles.text_regular, {
                fontSize: scale(13),
                color: activeTab === tab ? color.primary : color.textGray,
                textTransform: 'capitalize',
              }]}>
                {tab === 'received' ? 'Ratings Received' : 'Ratings Given'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Feedback list */}
        {feedbacks.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons name="star-off-outline" size={40} color={color.outline} />
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(13), marginTop: 8, textAlign: 'center'}]}>
              {isBrokerInbox
                ? 'No household feedback yet. When a household rates a placed worker, it appears here for you.'
                : 'No feedback yet. Ratings will appear here after each monthly review.'}
            </Text>
          </View>
        ) : (
          feedbacks.slice().reverse().map((fb, i) => (
            <View key={i} style={styles.feedbackCard}>
              <View style={styles.fbHeader}>
                <View style={[styles.fbAvatar, {backgroundColor: color.light_primary}]}>
                  <MaterialCommunityIcons name="home-account" size={22} color={color.primary} />
                </View>
                <View style={{flex: 1, marginLeft: 8}}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(13)}]}>
                    {isBrokerInbox
                      ? fb.worker_name || 'Worker'
                      : fb.household_name || 'Household'}
                  </Text>
                  <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>
                    {isBrokerInbox
                      ? `From ${fb.household_name || 'Household'}${
                          fb.month ? ` · ${fb.month} ${fb.year || ''}` : ''
                        }`
                      : `${fb.month || ''} ${fb.year || ''}`.trim() || 'Rating'}
                  </Text>
                </View>
                <View style={[styles.ratingChip, {
                  backgroundColor: (fb.overall_rating || fb.overall || 0) >= 4 ? color.light_green :
                    (fb.overall_rating || fb.overall || 0) >= 3 ? color.light_yellow : color.light_red,
                }]}>
                  <Text style={[textStyles.text_Bold, {fontSize: scale(14),
                    color: (fb.overall_rating || fb.overall || 0) >= 4 ? color.green :
                      (fb.overall_rating || fb.overall || 0) >= 3 ? color.yellow : color.red}]}>
                    {Number(fb.overall_rating || fb.overall || 0).toFixed(1)}
                  </Text>
                </View>
              </View>

              <StarDisplay rating={fb.overall_rating || 0} size={16} />

              <View style={styles.fbTags}>
                {fb.would_recommend !== null && (
                  <View style={[styles.tag, {backgroundColor: fb.would_recommend ? color.light_green : color.light_red}]}>
                    <AntDesign name={fb.would_recommend ? 'like1' : 'dislike1'} size={11}
                      color={fb.would_recommend ? color.green : color.red} />
                    <Text style={[{fontSize: scale(10), marginLeft: 3, fontFamily: 'Kanit-Regular',
                      color: fb.would_recommend ? color.green : color.red}]}>
                      {fb.would_recommend ? 'Recommended' : 'Not recommended'}
                    </Text>
                  </View>
                )}
                {fb.would_extend !== null && fb.would_extend && (
                  <View style={[styles.tag, {backgroundColor: color.light_primary}]}>
                    <MaterialCommunityIcons name="refresh" size={11} color={color.primary} />
                    <Text style={[{fontSize: scale(10), marginLeft: 3, fontFamily: 'Kanit-Regular', color: color.primary}]}>
                      Contract extended
                    </Text>
                  </View>
                )}
              </View>

              {fb.written_feedback ? (
                <View style={styles.writtenFb}>
                  <Text style={[textStyles.text_regular, {fontSize: scale(12), color: color.textGray, fontStyle: 'italic'}]}>
                    "{fb.written_feedback}"
                  </Text>
                </View>
              ) : null}

              <Text style={[textStyles.text_regular_gray, {fontSize: scale(10), marginTop: 6}]}>
                Submitted: {new Date(fb.submitted_at).toLocaleDateString()}
              </Text>
            </View>
          ))
        )}

        {/* Action buttons — brokers only view feedback, they cannot submit ratings here */}
        {!isBroker && (
          <View style={styles.actionsRow}>
            <View style={{flex: 1}}>
              <Button
                theme="primary"
                label="rate_worker"
                fontSize={scale(13)}
                onPress={() => navigation.navigate('household-rating', {workerId, workerName})}
              />
            </View>
            <View style={{flex: 1}}>
              <Button
                theme="secondary"
                label="worker_rates_household"
                fontSize={scale(13)}
                onPress={() => navigation.navigate('worker-rating', {workerId, workerName})}
              />
            </View>
          </View>
        )}
        {isBroker && (
          <View style={{marginTop: 8}}>
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
              Brokers can view household feedback for workers here. Only households and workers can submit ratings.
            </Text>
          </View>
        )}

        <View style={{height: 30}} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:  {flex: 1, backgroundColor: color.white},
  scroll:     {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  heroCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 12, elevation: 2,
  },
  heroLeft:   {flexDirection: 'row', alignItems: 'center', flex: 1},
  avatar:     {width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center'},
  statsRow:   {flexDirection: 'row', gap: 8, marginBottom: 12},
  statBox: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    borderRadius: 12, padding: 12, elevation: 1,
  },
  card: {backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 12, elevation: 2},
  catRow:     {flexDirection: 'row', alignItems: 'center', marginBottom: 4},
  tabBar: {
    flexDirection: 'row', backgroundColor: color.white,
    borderRadius: 12, padding: 4, marginBottom: 12, elevation: 1,
  },
  tab: {
    flex: 1, alignItems: 'center', paddingVertical: 8,
    borderRadius: 10,
  },
  tabActive:  {backgroundColor: color.light_primary},
  emptyBox: {
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.white, borderRadius: 14, padding: 32,
    marginBottom: 12, elevation: 1,
  },
  feedbackCard: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 10, elevation: 2,
  },
  fbHeader:   {flexDirection: 'row', alignItems: 'center', marginBottom: 8},
  fbAvatar:   {width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center'},
  ratingChip: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10},
  fbTags:     {flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap'},
  tag: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
  },
  writtenFb: {
    backgroundColor: '#F8F9FA', borderRadius: 8, padding: 10, marginTop: 8,
    borderLeftWidth: 3, borderLeftColor: color.outline,
  },
  actionsRow: {flexDirection: 'row', gap: 10, marginTop: 8},
});
