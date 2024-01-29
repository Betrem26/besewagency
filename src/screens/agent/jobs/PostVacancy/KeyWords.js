import React, { useContext, useState } from 'react'
import { Text, View } from 'react-native'
import MultiSelect from '../../../../components/Input/MultiSelect';
import { color, textStyles } from '../../../../styles/Styles';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';

function KeyWords({jobData, setJobData, currentSelected}) {
  const {translate} = useContext(PreferenceContext);
  const [filter, setfilter] = useState([]);

  return (
    <View>
      <Text
        style={[
          textStyles.text_Bold,
          {
            textTransform: 'capitalize',
            color: color.primary,
            fontSize: 18,
            paddingVertical: 10,
          },
        ]}>
        {translate('which_best_describes_your_company')}
      </Text>
      <MultiSelect
        items={[
          'modern_office',
          'professinal',
          'agile',
          'innovative',
          'vacation',
          'medical_insurance',
          'competetive_salary',
          'growth_opportunity',
          'start_up',
        ]}
        currentSelected={jobData.company_keywords}
        onSelect={selectedKeywords =>
          setJobData(prevJobData => ({
            ...prevJobData,
            company_keywords: selectedKeywords,
          }))
        }
      />

      <Text
        style={[
          textStyles.text_Bold,
          {
            textTransform: 'capitalize',
            color: color.primary,
            fontSize: 18,
            paddingTop: 30,
            paddingBottom: 10,
          },
        ]}>
        {translate('applicant_need_to_be')}
      </Text>
      <MultiSelect
        items={[
          'punctual',
          'hard_working',
          'easy_to_learn',
          'team_player',
          'creative',
          'loyal',
          'smart',
        ]}
        currentSelected={jobData.applicant_keywords}
        onSelect={selectedKeywords =>
          setJobData(prevJobData => ({
            ...prevJobData,
            applicant_keywords: selectedKeywords,
          }))
        }
      />
    </View>
  );
}

export default KeyWords