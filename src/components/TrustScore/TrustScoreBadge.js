import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {getTrustTier} from '../../Hooks/useContext/TrustScoreContext';
import {textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';

/**
 * Reusable badge showing tier + score.
 * Props:
 *  score     {number}  0-100
 *  size      'sm' | 'md' | 'lg'   default 'md'
 *  showScore {boolean} default true
 */
const TrustScoreBadge = ({score = 0, size = 'md', showScore = true, showTierLabel = true}) => {
  const tierInfo = getTrustTier(score);

  const sizes = {
    sm: {badge: scale(9),  circle: scale(28), label: scale(8)},
    md: {badge: scale(11), circle: scale(36), label: scale(10)},
    lg: {badge: scale(18), circle: scale(52), label: scale(12)},
  };
  const s = sizes[size] || sizes.md;

  return (
    <View style={[styles.wrapper]}>
      {/* Circular score meter */}
      <View
        style={[
          styles.circle,
          {
            width: s.circle,
            height: s.circle,
            borderRadius: s.circle / 2,
            borderColor: tierInfo.color,
            backgroundColor: tierInfo.bg,
          },
        ]}>
        {showScore ? (
          <Text
            style={[
              textStyles.text_Bold,
              {color: tierInfo.color, fontSize: s.badge},
            ]}>
            {score}
          </Text>
        ) : null}
      </View>
      {/* Tier label */}
      {showTierLabel && (
        <View
          style={[
            styles.tierLabel,
            {backgroundColor: tierInfo.bg, borderColor: tierInfo.color},
          ]}>
          <Text style={[{color: tierInfo.color, fontSize: s.label, fontFamily: 'Kanit-Regular'}]}>
            {tierInfo.label}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 4,
  },
  circle: {
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierLabel: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
});

export default TrustScoreBadge;
