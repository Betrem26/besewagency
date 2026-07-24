/**
 * Household Rating Screen
 * Household rates a worker monthly across 5 categories.
 * Submitting updates the worker's trust score.
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, TextInput,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import StarRating from 'react-native-star-rating-widget';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import TrustScoreBadge from '../../../components/TrustScore/TrustScoreBadge';
import {FeedbackContext, calcTrustImpact} from '../../../Hooks/useContext/FeedbackContext';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';

const RATING_CATEGORIES = [
  {
    key: 'quality_of_work',
    label: 'Quality of Work',
    icon: 'broom',
    color: '#3680E1',
    desc: 'Cleaning, cooking, childcare quality',
  },
  {
    key: 'reliability',
    label: 'Reliability & Punctuality',
    icon: 'clock-check-outline',
    color: '#9C27B0',
    desc: 'On-time arrival, consistent attendance',
  },
  {
    key: 'honesty',
    label: 'Honesty & Trustworthiness',
    icon: 'shield-check-outline',
    color: '#4CAF50',
    desc: 'Handling of household items, integrity',
  },
  {
    key: 'communication',
    label: 'Communication & Attitude',
    icon: 'message-text-outline',
    color: '#FF9800',
    desc: 'Respectful, willing to learn',
  },
];

const MONTH_OPTIONS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

export default function HouseholdRatingScreen({navigation, route}) {
  const {
    workerId,
    workerName,
    householdId,
    householdName,
    brokerId,
    agencyId,
    agencyName,
    contractId,
    requestId,
  } = route?.params || {};
  const {submitHouseholdFeedback} = useContext(FeedbackContext);
  const {getScore, updateScoreData} = useContext(TrustScoreContext);

  const currentMonth = MONTH_OPTIONS[new Date().getMonth()];
  const {total} = getScore(workerId || 'demo');

  const [ratings, setRatings] = useState({
    quality_of_work: 0,
    reliability: 0,
    honesty: 0,
    communication: 0,
  });
  const [overall, setOverall] = useState(0);
  const [wouldRecommend, setWouldRecommend] = useState(null);
  const [wouldExtend, setWouldExtend] = useState(null);
  const [writtenFeedback, setWrittenFeedback] = useState('');
  const [month, setMonth] = useState(currentMonth);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

  // Auto-compute overall from category average
  const computeOverall = (cats) => {
    const vals = Object.values(cats).filter(v => v > 0);
    if (!vals.length) return 0;
    return parseFloat((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
  };

  const setCategory = (key, val) => {
    const updated = {...ratings, [key]: val};
    setRatings(updated);
    setOverall(computeOverall(updated));
    setErrors(p => ({...p, [key]: ''}));
  };

  const validate = () => {
    const e = {};
    RATING_CATEGORIES.forEach(c => {
      if (!ratings[c.key]) e[c.key] = 'Please rate this category';
    });
    if (wouldRecommend === null) e.recommend = 'Please select';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      const feedback = {
        worker_id: workerId,
        worker_name: workerName || 'Worker',
        household_id: householdId,
        household_name: householdName || 'Household',
        party_id: householdId,
        broker_id: brokerId || agencyId || null,
        agency_id: agencyId || brokerId || null,
        broker_account_id: brokerId || agencyId || null,
        agency_account_id: agencyId || brokerId || null,
        agency_name: agencyName || null,
        contract_id: contractId || null,
        request_id: requestId || null,
        month,
        year: new Date().getFullYear(),
        ...ratings,
        overall_rating: overall,
        would_recommend: wouldRecommend,
        would_extend: wouldExtend,
        written_feedback: writtenFeedback,
        feedbackType: 'review',
      };

      const result = await submitHouseholdFeedback(workerId || 'demo', feedback);

      const delta = calcTrustImpact(feedback);
      await updateScoreData(workerId || 'demo', {
        avg_rating: overall,
        positive_feedback_ratio: wouldRecommend
          ? Math.min(5, (overall / 5) * 5)
          : 0,
        no_disputes: true,
      });

      const syncNote = result?.synced
        ? ' Sent to your broker via Account API.'
        : result?.message
          ? ` ${result.message}`
          : ' Saved on device.';

      setModal({
        visible: true,
        fail: false,
        title: result?.synced ? 'Feedback sent' : 'Feedback saved',
        message: `Your rating for ${
          workerName || 'the worker'
        } was recorded.${syncNote} Trust impact: ${
          delta >= 0 ? '+' : ''
        }${delta} pts.`,
      });
    } catch {
      setModal({visible: true, fail: true, title: 'Error', message: 'Could not submit rating. Please try again.'});
    } finally {
      setIsLoading(false);
    }
  };

  const StarRow = ({cat}) => (
    <View style={[styles.categoryCard, {borderLeftColor: cat.color, borderLeftWidth: 3}]}>
      <View style={styles.catHeader}>
        <MaterialCommunityIcons name={cat.icon} size={20} color={cat.color} />
        <View style={{flex: 1, marginLeft: 8}}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(13)}]}>{cat.label}</Text>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>{cat.desc}</Text>
        </View>
        {ratings[cat.key] > 0 && (
          <Text style={[textStyles.text_Bold, {color: cat.color, fontSize: scale(14)}]}>
            {ratings[cat.key].toFixed(1)}
          </Text>
        )}
      </View>
      <StarRating
        rating={ratings[cat.key]}
        onChange={v => setCategory(cat.key, v)}
        maxStars={5}
        starSize={32}
        color={cat.color}
        style={{marginTop: 6}}
      />
      {errors[cat.key] && (
        <Text style={styles.errorText}>{errors[cat.key]}</Text>
      )}
    </View>
  );

  const YesNoRow = ({label, value, onChange, errorKey}) => (
    <View style={{marginBottom: 12}}>
      <Text style={[textStyles.text_regular_gray, {fontSize: scale(12), marginBottom: 6, textTransform: 'capitalize'}]}>
        {label}
      </Text>
      <View style={styles.yesNoRow}>
        {[{val: true, label: 'Yes'}, {val: false, label: 'No'}].map(opt => (
          <TouchableOpacity
            key={opt.label}
            style={[
              styles.yesNoBtn,
              value === opt.val && {
                backgroundColor: opt.val ? color.green : color.red,
                borderColor: opt.val ? color.green : color.red,
              },
            ]}
            onPress={() => { onChange(opt.val); setErrors(p => ({...p, [errorKey]: ''})); }}>
            <AntDesign
              name={opt.val ? 'like1' : 'dislike1'}
              size={16}
              color={value === opt.val ? color.white : color.textGray}
            />
            <Text style={[textStyles.text_regular, {
              fontSize: scale(13), marginLeft: 5,
              color: value === opt.val ? color.white : color.textGray,
            }]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {errors[errorKey] && <Text style={styles.errorText}>{errors[errorKey]}</Text>}
    </View>
  );

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="rate_worker" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Worker info card */}
        <View style={styles.workerCard}>
          <View style={styles.workerInfo}>
            <View style={[styles.workerAvatar, {backgroundColor: color.light_primary}]}>
              <MaterialCommunityIcons name="account" size={32} color={color.primary} />
            </View>
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>
                {workerName || 'Worker'}
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
                Monthly rating · {month} {new Date().getFullYear()}
              </Text>
            </View>
            <TrustScoreBadge score={total} size="sm" />
          </View>

          {/* Overall score display */}
          {overall > 0 && (
            <View style={[styles.overallChip, {backgroundColor: overall >= 4 ? color.light_green : overall >= 3 ? color.light_yellow : color.light_red}]}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(22), color: overall >= 4 ? color.green : overall >= 3 ? color.yellow : color.red}]}>
                {overall.toFixed(1)}
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(11), marginLeft: 4}]}>
                / 5.0 overall
              </Text>
            </View>
          )}
        </View>

        {/* Month selector */}
        <View style={styles.monthCard}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(13), marginBottom: 8}]}>
            Rating Period
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.monthRow}>
              {MONTH_OPTIONS.map(m => (
                <TouchableOpacity
                  key={m}
                  style={[styles.monthChip, m === month && {backgroundColor: color.primary, borderColor: color.primary}]}
                  onPress={() => setMonth(m)}>
                  <Text style={[{fontSize: scale(11), fontFamily: 'Kanit-Regular',
                    color: m === month ? color.white : color.textGray}]}>
                    {m.slice(0, 3)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Category ratings */}
        <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 10, paddingHorizontal: 2}]}>
          Rate Each Category
        </Text>
        {RATING_CATEGORIES.map(cat => <StarRow key={cat.key} cat={cat} />)}

        {/* Yes/No questions */}
        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 12}]}>
            Quick Questions
          </Text>
          <YesNoRow
            label="Would you recommend this worker to others?"
            value={wouldRecommend}
            onChange={setWouldRecommend}
            errorKey="recommend"
          />
          <YesNoRow
            label="Would you extend this worker's contract?"
            value={wouldExtend}
            onChange={setWouldExtend}
            errorKey="extend"
          />
        </View>

        {/* Written feedback */}
        <View style={styles.card}>
          <Text style={[textStyles.text_Bold, {fontSize: scale(14), marginBottom: 8}]}>
            Written Feedback{' '}
            <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>(Optional)</Text>
          </Text>
          <View style={[styles.textArea, {borderColor: writtenFeedback.length > 480 ? color.red : color.outline}]}>
            <TextInput
              style={[textStyles.text_regular, {fontSize: scale(13), minHeight: 90, textAlignVertical: 'top'}]}
              placeholder="Share specific achievements, concerns, or suggestions..."
              placeholderTextColor={color.outline}
              value={writtenFeedback}
              onChangeText={v => v.length <= 500 && setWrittenFeedback(v)}
              multiline
            />
          </View>
          <Text style={[textStyles.text_regular_gray, {fontSize: scale(10), textAlign: 'right', marginTop: 4}]}>
            {writtenFeedback.length}/500
          </Text>
        </View>

        {/* Trust score impact preview */}
        {overall > 0 && (
          <View style={[styles.impactCard, {
            borderColor: overall >= 4 ? color.green : overall <= 2 ? color.red : color.yellow,
          }]}>
            <MaterialCommunityIcons
              name={overall >= 4 ? 'trending-up' : overall <= 2 ? 'trending-down' : 'trending-neutral'}
              size={20}
              color={overall >= 4 ? color.green : overall <= 2 ? color.red : color.yellow}
            />
            <View style={{flex: 1, marginLeft: 8}}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(12)}]}>
                Trust Score Impact
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(11)}]}>
                This rating will {overall >= 4 ? 'increase' : overall <= 2 ? 'decrease' : 'slightly affect'} the worker's trust score
                {overall >= 5 && wouldRecommend ? ' (+3 pts)' : overall >= 4 ? ' (+1 pt)' : overall <= 2 ? ' (-2 pts)' : ''}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.btnWrap}>
          <Button
            theme="primary"
            label={isLoading ? 'submitting...' : 'submit_rating'}
            onPress={handleSubmit}
            disabled={isLoading}
          />
        </View>
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible: v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => { setModal(p => ({...p, visible: false})); if (!modal.fail) navigation.goBack(); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: color.white},
  scroll:    {padding: 16, paddingBottom: 40, backgroundColor: '#F4F6FB'},
  workerCard: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2,
  },
  workerInfo: {flexDirection: 'row', alignItems: 'center'},
  workerAvatar: {
    width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center',
  },
  overallChip: {
    flexDirection: 'row', alignItems: 'center',
    alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 12, marginTop: 10,
  },
  monthCard: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2,
  },
  monthRow: {flexDirection: 'row', gap: 6},
  monthChip: {
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: color.outline,
  },
  categoryCard: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 10, elevation: 2,
  },
  catHeader: {flexDirection: 'row', alignItems: 'flex-start'},
  card: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 12, elevation: 2,
  },
  yesNoRow: {flexDirection: 'row', gap: 10},
  yesNoBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, borderColor: color.outline,
    gap: 4,
  },
  textArea: {
    borderWidth: 1.5, borderRadius: 10, padding: 10,
  },
  impactCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    borderWidth: 1.5, borderRadius: 12, padding: 12, marginBottom: 12,
    backgroundColor: color.white,
  },
  btnWrap: {marginTop: 4},
  errorText: {color: color.red, fontSize: scale(11), marginTop: 4, fontFamily: 'Kanit-Regular'},
});
