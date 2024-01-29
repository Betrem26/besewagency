import React, { useContext, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav'
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu'
import { color, textStyles } from '../../../../styles/Styles';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';
import MatchedCandidateCard from '../../../../components/Cards/match/MatchedCandidateCard';
import Button from '../../../../components/Button/Button';

function MatchFilter({navigation}) {
  const {translate}=useContext(PreferenceContext)
  const [candidateFilter,setcandidateFilter]=useState('')
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'filter'} />
      <View
        style={[
          {
            backgroundColor: color.white,
            flex: 1,
            padding: 20,
            paddingVertical: 10,
          },
        ]}>
        <TopFilterMenu
          items={['ready', 'fltered', 'matched']}
          onSelect={val => setcandidateFilter(val)}
          bottomBorder={true}
        />
        <ScrollView style={[{flex: 1}]} showsVerticalScrollIndicator={false}>
          <Text
            style={[
              textStyles.text_Bold,
              {paddingVertical: 5, textTransform: 'capitalize'},
            ]}>
            12 {translate('candidates')}
          </Text>
          <MatchedCandidateCard matchFilter={true} />
          <MatchedCandidateCard matchFilter={true} />
          <MatchedCandidateCard matchFilter={true} />
        </ScrollView>
       <Button
       label={'next'}
       theme={'primary'}
       onPress={()=>{navigation.navigate('filtred-candidates')}}/>
      </View>
    </View>
  );
}

export default MatchFilter