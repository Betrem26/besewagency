/**
 * Worker Rating Screen
 * Worker rates the household monthly across 4 categories.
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
import {FeedbackContext} from '../../../Hooks/useContext/FeedbackContext';
import {AuthContext} from '../../../Hooks/useContext/AuthContext';

const RATING_CATEGORIES = [
  {
    key: 'fair_treatment',
    label: 'Fair Treatment',
    icon: 'hand-heart-outline',
    color: '#E91E63',
    desc: 'Respectful behaviour, reasonable workload',
  },
  {
    key: 'timely_payment',
    label: 'Timely Payment',
    icon: 'cash-check',
    color: '#4CAF50',
    desc: 'Salary paid on time, no unauthorized deductions',
  },
  {
    key: 'safe_environment',
    label: 'Safe Working Environment',
    icon: 'shield-home-outline',
    color: '#9C27B0',
    desc: 'Safe conditions, appropriate accommodation',
  },
  {
    key: 'clear_expectations',
    label: 'Clear Expectations',
    icon: 'clipboard-list-outline',
    color: '#FF9800',
    desc: 'Well-defined duties, reasonable working hours',
  },
];

const MONTH_OPTIONS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

export default function WorkerRatingScreen({navigation, route}) {
  const {householdId, householdName, workerId, workerName} = route?.params || {};
  const {submitWorkerFeedback} = useContext(FeedbackContext);
  const {userInfo} = useContext(AuthContext);

  // Brokers are not allowed to rate households
  const isBroker = (userInfo?.appRole || '').toString() === 'broker' || (userInfo?.account_type === 2);

  const currentMonth = MONTH_OPTIONS[new Date().getMonth()];

  const [ratings, setRatings] = useState({
    fair_treatment:     0,
    timely_payment:     0,
    safe_environment:   0,
    clear_expectations: 0,
  });
  const [overall, setOverall] = useState(0);
  const [wouldWorkAgain, setWouldWorkAgain] = useState(null);
  const [wouldRecommend, setWouldRecommend] = useState(null);
  const [writtenFeedback, setWrittenFeedback] = useState('');
  const [month, setMonth] = useState(currentMonth);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [modal, setModal] = useState({visible: false, fail: false, title: '', message: ''});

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
    if (wouldWorkAgain === null) e.work_again = 'Please select';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (isBroker) {
      setModal({visible: true, fail: true, title: 'Not allowed', message: 'Brokers cannot rate households.'});
      return;
    }
    if (!validate()) return;
    setIsLoading(true);
    try {
      const feedback = {
        household_id:     householdId,
        household_name:   householdName || 'Household',
        worker_id:        workerId,
        worker_name:      workerName || 'Worker',
        month,
        year:             new Date().getFullYear(),
        ...ratings,
        overall_rating:   overall,
        would_work_again: wouldWorkAgain,
        would_recommend:  wouldRecommend,
        written_feedback: writtenFeedback,
      };

      const result = await submitWorkerFeedback(householdId || 'demo', feedback);
      if (!result?.success) {
        throw new Error(result?.message || 'Could not submit rating.');
      }

      setModal({
        visible: true, fail: false,
        title: 'Rating Submitted',
        message: `Your rating for ${householdName || 'the household'} has been submitted. Thank you for your feedback!`,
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
      {errors[cat.key] && <Text style={styles.errorText}>{errors[cat.key]}</Text>}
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
                borderColor:     opt.val ? color.green : color.red,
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
      <TransparentNav back backLabel="back" title="rate_household" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Household card */}
        <View style={styles.householdCard}>
          <View style={styles.householdInfo}>
            <View style={[styles.avatar, {backgroundColor: '#E8F5E9'}]}>
              <MaterialCommunityIcons name="home-account" size={32} color="#4CAF50" />
            </View>
            <View style={{flex: 1, marginLeft: 12}}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(16)}]}>
                {householdName || 'Household'}
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize: scale(12)}]}>
                Monthly rating · {month} {new Date().getFullYear()}
              </Text>
            </View>
          </View>
          {overall > 0 && (
            <View style={[styles.overallChip, {
              backgroundColor: overall >= 4 ? color.light_green : overall >= 3 ? color.light_yellow : color.light_red,
            }]}>
              <Text style={[textStyles.text_Bold, {fontSize: scale(22),
                color: overall >= 4 ? color.green : overall >= 3 ? color.yellow : color.red}]}>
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
            <View style={{flexDirection: 'row', gap: 6}}>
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
            label="Would you work for this household again?"
            value={wouldWorkAgain}
            onChange={setWouldWorkAgain}
            errorKey="work_again"
          />
          <YesNoRow
            label="Would you recommend this household to other workers?"
            value={wouldRecommend}
            onChange={setWouldRecommend}
            errorKey="hh_recommend"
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
              placeholder="Share your experience — improvements, positive aspects..."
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

        {/* Rights reminder */}
        <View style={styles.rightsBox}>
          <MaterialCommunityIcons name="gavel" size={16} color={color.primary} />
          <Text style={[textStyles.text_regular, {fontSize: scale(11), flex: 1, marginLeft: 8, color: color.textGray}]}>
            Your feedback is anonymous and used to improve household compliance. Workers have the right to fair treatment under Ethiopian Labor Law.
          </Text>
        </View>

        <View style={{marginBottom: 40}}>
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
  householdCard: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2,
  },
  householdInfo: {flexDirection: 'row', alignItems: 'center'},
  avatar: {width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center'},
  overallChip: {
    flexDirection: 'row', alignItems: 'center',
    alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 12, marginTop: 10,
  },
  monthCard: {
    backgroundColor: color.white, borderRadius: 14, padding: 14, marginBottom: 14, elevation: 2,
  },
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
    paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, borderColor: color.outline, gap: 4,
  },
  textArea: {borderWidth: 1.5, borderRadius: 10, padding: 10},
  rightsBox: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: color.white_primary, borderRadius: 10, padding: 12, marginBottom: 14,
  },
  errorText: {color: color.red, fontSize: scale(11), marginTop: 4, fontFamily: 'Kanit-Regular'},
});
