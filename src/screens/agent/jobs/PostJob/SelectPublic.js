import React, {useContext, useState} from 'react';
import {
  View,
  ScrollView,
  Alert,
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../../components/Button/Button';
import {color, textStyles} from '../../../../styles/Styles';
import Entypo from 'react-native-vector-icons/Entypo';

import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import BurgerSelect from '../../../../components/Select/BurgerSelect';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import MultiSelect from '../../../../components/Input/MultiSelect';

function SelectPublic({filterJObElemets, setfilterJObElemets}) {
  const {translate} = useContext(PreferenceContext);
  // const [selectInfo, setSelectInfo] = useState([filterJObElemets]);
  console.log({'kkkkk':filterJObElemets});
  return (
    <ScrollView style={[{flex: 1, gap: 20}]}>
      <Text style={[textStyles.text_regular, styles.topText]}>
        {translate('select_the_information_you_want_to_make_public')}
      </Text>
      <MultiSelect
        items={[
          'job_title',
          'job_location',
          'appplicants_needed',
          'job_type',
          'working_location',
          'deadline',

          'education_level',
          'education',
          'min_experience',
          'max_experience',
          'professional_skills',
          'personal_skills',

          'company_keywords',
          'applicant_keywords',
          'company_background',
          'min_salary',
          'max_salary',
          'deadline',
          "contact"
        ]}
        currentSelected={filterJObElemets}
        onSelect={
          selectedKeywords => setfilterJObElemets(selectedKeywords)
          //   setfilterJObElemets(prevselectInfo => ({
          //     ...prevselectInfo,
          //     selectedKeywords,
          //   }))
        }
      />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  topText: {
    textTransform: 'capitalize',
    textAlign: 'center',
  },
});
export default SelectPublic;
