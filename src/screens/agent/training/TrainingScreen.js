/**
 * Bonus Feature: Training & Development
 * Free + subsidized training programs with certification
 * Trust score impact: training_completed → +3 pts behavioral
 */
import React, {useContext, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import AntDesign from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import TrustScoreBar from '../../../components/TrustScore/TrustScoreBar';
import Button from '../../../components/Button/Button';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';
import {TrustScoreContext} from '../../../Hooks/useContext/TrustScoreContext';

const COURSES = [
  {
    id:'t1', tier:'Free',
    title:'Professional Housekeeping',
    icon:'broom', color:'#3680E1',
    duration:'2 weeks', lessons:8, pts:1,
    topics:['Cleaning techniques','Organization','Hygiene standards','Equipment handling'],
    badge:'Housekeeping Certificate',
  },
  {
    id:'t2', tier:'Free',
    title:'Child Safety & Care',
    icon:'account-child-outline', color:'#E91E63',
    duration:'3 weeks', lessons:10, pts:1,
    topics:['Child development basics','Safety protocols','Nutrition','Educational activities'],
    badge:'Childcare Certificate',
  },
  {
    id:'t3', tier:'Free',
    title:'Elderly Care Basics',
    icon:'human-wheelchair', color:'#9C27B0',
    duration:'2 weeks', lessons:7, pts:1,
    topics:['Mobility assistance','Medication reminders','Communication','Emergency response'],
    badge:'Elderly Care Certificate',
  },
  {
    id:'t4', tier:'Free',
    title:'Rights & Responsibilities',
    icon:'gavel', color:'#FF9800',
    duration:'1 week', lessons:5, pts:1,
    topics:['Ethiopian Labor Law','Contract rights','Dispute resolution','Safe reporting'],
    badge:'Labor Rights Certificate',
  },
  {
    id:'t5', tier:'Subsidized',
    title:'International Cooking',
    icon:'pot-steam-outline', color:'#4CAF50',
    duration:'4 weeks', lessons:16, pts:2,
    topics:['Ethiopian cuisine','International dishes','Nutrition','Food safety'],
    badge:'Professional Cook Certificate',
    price:'500 ETB',
  },
  {
    id:'t6', tier:'Subsidized',
    title:'First Aid & CPR',
    icon:'medical-bag', color:'#F44336',
    duration:'1 week', lessons:6, pts:2,
    topics:['Basic first aid','CPR technique','Emergency calling','Wound care'],
    badge:'First Aid Certificate',
    price:'300 ETB',
  },
  {
    id:'t7', tier:'Subsidized',
    title:'Professional Etiquette',
    icon:'account-tie', color:'#673AB7',
    duration:'1 week', lessons:5, pts:1,
    topics:['Communication skills','Dress code','Household manners','Cultural sensitivity'],
    badge:'Professional Conduct Certificate',
    price:'200 ETB',
  },
  {
    id:'t8', tier:'Subsidized',
    title:'Special Needs Care',
    icon:'human-wheelchair', color:'#00BCD4',
    duration:'3 weeks', lessons:12, pts:2,
    topics:['Understanding disabilities','Daily routines','Communication methods','Support techniques'],
    badge:'Special Needs Care Certificate',
    price:'600 ETB',
  },
];

export default function TrainingScreen({navigation, route}) {
  const {workerId, workerName} = route?.params || {};
  const {updateScoreData, getScoreData, loadScoreData} = useContext(TrustScoreContext);

  const existing    = getScoreData(workerId || 'demo');
  const [enrolled, setEnrolled]   = useState(existing.enrolled_courses || []);
  const [completed, setCompleted] = useState(existing.completed_courses || []);

  React.useEffect(() => {
    if (workerId) {
      loadScoreData(workerId).catch(() => {});
    }
  }, [workerId, loadScoreData]);

  React.useEffect(() => {
    setEnrolled(existing.enrolled_courses || []);
    setCompleted(existing.completed_courses || []);
  }, [workerId, existing.enrolled_courses, existing.completed_courses]);
  const [activeTab, setActiveTab] = useState('all');
  const [modal, setModal]         = useState({visible:false, fail:false, title:'', message:''});
  const [expandedId, setExpandedId] = useState(null);

  const handleEnroll = async (course) => {
    if (enrolled.includes(course.id)) return;
    const updatedEnrolled = [...enrolled, course.id];
    setEnrolled(updatedEnrolled);
    await updateScoreData(workerId || 'demo', {enrolled_courses: updatedEnrolled});
    setModal({
      visible:true, fail:false,
      title:'Enrolled Successfully',
      message:`You are now enrolled in "${course.title}". Start learning to earn your ${course.badge}.`,
    });
  };

  const handleComplete = async (course) => {
    if (completed.includes(course.id)) return;
    const updatedCompleted = [...completed, course.id];
    setCompleted(updatedCompleted);
    const allCompleted = updatedCompleted.length;

    await updateScoreData(workerId || 'demo', {
      completed_courses:   updatedCompleted,
      training_completed:  allCompleted >= 1,
      platform_engagement: Math.min(2, Math.floor(allCompleted / 2)),
    });

    setModal({
      visible:true, fail:false,
      title:'Course Completed! 🎉',
      message:`Congratulations! You completed "${course.title}" and earned your ${course.badge}. Trust score updated +${course.pts} pts.`,
    });
  };

  const tierFilter = (t) => {
    if (activeTab === 'all')       return true;
    if (activeTab === 'free')      return t.tier === 'Free';
    if (activeTab === 'subsidized')return t.tier === 'Subsidized';
    if (activeTab === 'enrolled')  return enrolled.includes(t.id);
    if (activeTab === 'completed') return completed.includes(t.id);
    return true;
  };

  const filteredCourses = COURSES.filter(tierFilter);
  const totalPts = COURSES.filter(c => completed.includes(c.id)).reduce((a, c) => a + c.pts, 0);

  return (
    <View style={styles.container}>
      <TransparentNav back backLabel="back" title="training_development" />
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Progress summary */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <MaterialCommunityIcons name="school-outline" size={24} color={color.primary} />
            <View style={{flex:1, marginLeft:10}}>
              <Text style={[textStyles.text_Bold, {fontSize:scale(15)}]}>
                {workerName || 'Worker'}'s Training Progress
              </Text>
              <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                {completed.length}/{COURSES.length} courses · {totalPts} trust pts earned
              </Text>
            </View>
          </View>
          <TrustScoreBar
            label="Courses completed"
            score={completed.length}
            maxScore={COURSES.length}
            barColor="#4CAF50"
          />
          <View style={styles.statsRow}>
            {[
              {label:'Enrolled',   val:enrolled.length,   color:color.primary},
              {label:'Completed',  val:completed.length,  color:color.green},
              {label:'Trust Pts',  val:`+${totalPts}`,    color:'#FF9800'},
              {label:'Certs',      val:completed.length,  color:'#9C27B0'},
            ].map((s, i) => (
              <View key={i} style={[styles.miniStat, {borderTopColor:s.color}]}>
                <Text style={[textStyles.text_Bold, {fontSize:scale(16), color:s.color}]}>{s.val}</Text>
                <Text style={[textStyles.text_regular_gray, {fontSize:scale(9)}]}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:10}}>
          <View style={styles.tabRow}>
            {['all','free','subsidized','enrolled','completed'].map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.tabChip, activeTab===t && {backgroundColor:color.primary, borderColor:color.primary}]}
                onPress={() => setActiveTab(t)}>
                <Text style={[{fontSize:scale(11), fontFamily:'Kanit-Regular',
                  color:activeTab===t ? color.white : color.textGray, textTransform:'capitalize'}]}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Course cards */}
        {filteredCourses.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons name="school-outline" size={40} color={color.outline} />
            <Text style={[textStyles.text_regular_gray, {marginTop:8, textAlign:'center', fontSize:scale(13)}]}>
              No courses in this category yet.
            </Text>
          </View>
        ) : (
          filteredCourses.map(course => {
            const isEnrolled  = enrolled.includes(course.id);
            const isDone      = completed.includes(course.id);
            const isExpanded  = expandedId === course.id;

            return (
              <View key={course.id} style={[styles.courseCard,
                isDone   && {borderLeftColor: color.green, borderLeftWidth:4},
                isEnrolled && !isDone && {borderLeftColor: color.primary, borderLeftWidth:4},
              ]}>
                {/* Free/Subsidized badge */}
                <View style={[styles.tierBadge, {
                  backgroundColor: course.tier==='Free' ? color.light_green : color.light_yellow,
                }]}>
                  <Text style={[{fontSize:scale(9), fontFamily:'Kanit-Regular',
                    color: course.tier==='Free' ? color.green : color.yellow}]}>
                    {course.tier}{course.price ? ` · ${course.price}` : ' · FREE'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.courseHeader}
                  onPress={() => setExpandedId(isExpanded ? null : course.id)}>
                  <View style={[styles.courseIcon, {backgroundColor: course.color + '18'}]}>
                    <MaterialCommunityIcons name={course.icon} size={24} color={course.color} />
                  </View>
                  <View style={{flex:1, marginLeft:10}}>
                    <Text style={[textStyles.text_Bold, {fontSize:scale(13)}]}>{course.title}</Text>
                    <Text style={[textStyles.text_regular_gray, {fontSize:scale(11)}]}>
                      {course.duration} · {course.lessons} lessons · +{course.pts} trust pts
                    </Text>
                  </View>
                  {isDone ? (
                    <AntDesign name="checkcircle" size={22} color={color.green} />
                  ) : (
                    <AntDesign name={isExpanded ? 'up' : 'down'} size={16} color={color.textGray} />
                  )}
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.courseBody}>
                    <Text style={[textStyles.text_regular_gray, {fontSize:scale(11), marginBottom:6}]}>
                      Topics covered:
                    </Text>
                    {course.topics.map((topic, i) => (
                      <View key={i} style={styles.topicRow}>
                        <AntDesign name="checkcircle" size={12} color={course.color} />
                        <Text style={[textStyles.text_regular, {fontSize:scale(12), marginLeft:6}]}>
                          {topic}
                        </Text>
                      </View>
                    ))}
                    <View style={[styles.certChip, {backgroundColor: course.color + '18'}]}>
                      <MaterialCommunityIcons name="certificate-outline" size={14} color={course.color} />
                      <Text style={[{color:course.color, fontSize:scale(11),
                        fontFamily:'Kanit-Regular', marginLeft:5}]}>
                        Earns: {course.badge}
                      </Text>
                    </View>
                    <View style={styles.courseBtns}>
                      {!isEnrolled && !isDone && (
                        <Button theme="secondary" label="enroll" onPress={() => handleEnroll(course)} />
                      )}
                      {isEnrolled && !isDone && (
                        <Button theme="primary" label="mark_completed"
                          btnBG={color.green} onPress={() => handleComplete(course)} />
                      )}
                      {isDone && (
                        <View style={styles.doneTag}>
                          <AntDesign name="checkcircle" size={16} color={color.green} />
                          <Text style={[{color:color.green, fontSize:scale(13),
                            fontFamily:'Nunito-Bold', marginLeft:6}]}>
                            Completed · Certificate Earned
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                )}
              </View>
            );
          })
        )}

        {/* Benefits reminder */}
        <View style={styles.benefitsCard}>
          <Text style={[textStyles.text_Bold, {fontSize:scale(13), marginBottom:8}]}>
            Why Complete Training?
          </Text>
          {[
            'Earn Trust Score points (+1 to +2 per course)',
            'Get a verified skill badge on your profile',
            'Access higher-paying household placements',
            'Improve your Gold tier chances (85+ score)',
          ].map((b, i) => (
            <View key={i} style={styles.benefitRow}>
              <AntDesign name="checkcircle" size={13} color={color.primary} />
              <Text style={[textStyles.text_regular, {fontSize:scale(12), marginLeft:8}]}>{b}</Text>
            </View>
          ))}
        </View>

        <View style={{height:30}} />
      </ScrollView>

      <SuccessFailModal
        modalVisibility={modal.visible}
        setModalVisibility={v => setModal(p => ({...p, visible:v}))}
        fail={modal.fail} title={modal.title} message={modal.message}
        handleClose={() => setModal(p => ({...p, visible:false}))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:  {flex:1, backgroundColor:color.white},
  scroll:     {padding:16, paddingBottom:40, backgroundColor:'#F4F6FB'},
  progressCard: {
    backgroundColor:color.white, borderRadius:14, padding:14, marginBottom:14, elevation:2,
  },
  progressHeader: {flexDirection:'row', alignItems:'center', marginBottom:10},
  statsRow:   {flexDirection:'row', gap:6, marginTop:10},
  miniStat: {
    flex:1, backgroundColor:'#F8F9FA', borderRadius:10, padding:8,
    alignItems:'center', borderTopWidth:2,
  },
  tabRow:    {flexDirection:'row', gap:6, paddingHorizontal:2},
  tabChip: {
    paddingHorizontal:12, paddingVertical:6, borderRadius:20,
    borderWidth:1, borderColor:color.outline,
  },
  emptyBox: {
    backgroundColor:color.white, borderRadius:14, padding:40,
    alignItems:'center', elevation:2,
  },
  courseCard: {
    backgroundColor:color.white, borderRadius:14,
    padding:14, marginBottom:10, elevation:2, position:'relative',
  },
  tierBadge: {
    alignSelf:'flex-start', paddingHorizontal:8, paddingVertical:2,
    borderRadius:8, marginBottom:8,
  },
  courseHeader: {flexDirection:'row', alignItems:'center'},
  courseIcon: {
    width:44, height:44, borderRadius:22, alignItems:'center', justifyContent:'center',
  },
  courseBody: {marginTop:12, paddingTop:12, borderTopWidth:1, borderColor:color.light_primary},
  topicRow:   {flexDirection:'row', alignItems:'center', marginBottom:6},
  certChip: {
    flexDirection:'row', alignItems:'center',
    borderRadius:8, padding:8, marginTop:10,
  },
  courseBtns: {marginTop:10},
  doneTag: {flexDirection:'row', alignItems:'center', justifyContent:'center', padding:8},
  benefitsCard: {
    backgroundColor:color.white_primary, borderRadius:14, padding:14, marginTop:6,
  },
  benefitRow: {flexDirection:'row', alignItems:'center', marginBottom:8},
});
