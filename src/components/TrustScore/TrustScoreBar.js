import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {color} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';

const GRADIENT_MAP = {
  '#3680E1': ['#3B82F6', '#1D4ED8'], // Identity blue
  '#E91E63': ['#F43F5E', '#BE123C'], // Health pink/red
  '#9C27B0': ['#A855F7', '#6B21A8'], // References purple
  '#FF9800': ['#F59E0B', '#B45309'], // Performance amber
  '#4CAF50': ['#10B981', '#047857'], // Behavioral emerald
};

/**
 * Professional 10-Segment Metric Bar for Trust Score dimensions.
 * Props: label, score, maxScore, barColor
 */
const TrustScoreBar = ({label, score, maxScore, barColor}) => {
  const safeMax = maxScore > 0 ? maxScore : 100;
  const pct = Math.min(Math.max((score / safeMax) * 100, 0), 100);
  const activeSegments = Math.round((pct / 100) * 10);
  const mainColor = barColor || color.primary;
  const gradients = GRADIENT_MAP[mainColor] || [mainColor, color.primary_dark || '#1E3A8A'];

  return (
    <View style={styles.container}>
      {!!label && (
        <View style={styles.labelRow}>
          <Text style={styles.label}>{label}</Text>
          <View style={[styles.badge, {backgroundColor: score > 0 ? mainColor + '15' : '#F1F5F9'}]}>
            <Text style={[styles.badgeText, {color: score > 0 ? mainColor : '#94A3B8'}]}>
              {score}/{safeMax} pts <Text style={styles.pctText}>({Math.round(pct)}%)</Text>
            </Text>
          </View>
        </View>
      )}

      {/* 10-Segment Metric Bar */}
      <View style={styles.segmentTrack}>
        {[...Array(10)].map((_, idx) => {
          const isActive = idx < activeSegments;
          return (
            <View key={idx} style={styles.segmentWrap}>
              {isActive ? (
                <LinearGradient
                  colors={gradients}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}
                  style={styles.activeSegment}
                />
              ) : (
                <View style={styles.inactiveSegment} />
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(12),
    color: '#1E293B',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  badgeText: {
    fontFamily: 'Nunito-Bold',
    fontSize: scale(11),
  },
  pctText: {
    fontFamily: 'Kanit-Regular',
    fontSize: scale(10),
    opacity: 0.8,
  },
  segmentTrack: {
    flexDirection: 'row',
    height: scale(8),
    gap: 3,
    alignItems: 'center',
  },
  segmentWrap: {
    flex: 1,
    height: '100%',
  },
  activeSegment: {
    flex: 1,
    borderRadius: 4,
  },
  inactiveSegment: {
    flex: 1,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
});

export default TrustScoreBar;
