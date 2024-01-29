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
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';


import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import BurgerSelect from '../../../../components/Select/BurgerSelect';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import MultiSelect from '../../../../components/Input/MultiSelect';
import JobCard from '../../../../components/Cards/JobCard';
import JobCardGrid from '../../../../components/Cards/JobCardGrid';
import JobTable from '../../../../components/Cards/JobTable';

function SelectLayout({data, select, setSelect, vacancy, navigation, filterJObElemets}) {
  const {translate} = useContext(PreferenceContext);

  return (
    <ScrollView style={[{flex: 1, gap: 20}]}>
      <Text style={[textStyles.text_regular, styles.topText]}>
        {translate('select_template_layout_you_want_to_use')}
      </Text>

      {data &&
        data.map((data, index) => {
          return (
            <TouchableOpacity
              key={index}
              onPress={() => setSelect(data.id)}
              style={[{flexDirection: 'row', gap: 5, alignItems: 'center'}]}>
              <MaterialIcons
                name={
                  data.id == select ? 'radio-button-on' : 'radio-button-off'
                }
                size={24}
                color={color.primary}
              />
              <View>
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate(data.title)}
                </Text>
                <Text
                  style={[
                    textStyles.text_regular_gray,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate(data.desc)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      <View style={[{paddingTop: 20}]}>
        {select == 1 ? (
          <JobCard
            JobDetail={vacancy}
            navigation={navigation}
            filter={filterJObElemets}
          />
        ) : null}
        {select == 2 ? (
          <JobCardGrid
            JobDetail={vacancy}
            navigation={navigation}
            filter={filterJObElemets}
          />
        ) : null}
        {select == 3 ? (
          <JobTable
            JobDetail={vacancy}
            navigation={navigation}
            filter={filterJObElemets}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  topText: {
    textTransform: 'capitalize',
    textAlign: 'center',
    paddingVertical:5
  },
});
export default SelectLayout;
