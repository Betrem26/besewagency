import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {color, textStyles} from '../../styles/Styles';
import {scale} from 'react-native-size-matters';

/**
 * Horizontal progress bar for a single score dimension.
 * Props: label, score, maxScore, barColor
 */
const TrustScoreBar = ({label, score, maxScore, barColor}) => {
  const pct = maxScore > 0 ? Math.min((score / maxScore) * 100, 100) : 0;

  return (
    <View style={styles.row}>
      <View style={styles.labelRow}>
        <Text style={[textStyles.text_regular, {fontSize: scale(12), flex: 1}]}>
          {label}
        </Text>
        <Text
          style={[
            textStyles.text_Bold,
            {fontSize: scale(12), color: barColor || color.primary},
          ]}>
          {score}/{maxScore}
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {width: `${pct}%`, backgroundColor: barColor || color.primary},
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {marginBottom: 10},
  labelRow: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3},
  track: {
    height: scale(8),
    backgroundColor: color.outline,
    borderRadius: 10,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 10,
  },
});

export default TrustScoreBar;
