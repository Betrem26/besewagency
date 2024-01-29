import React, { useContext } from 'react'
import { Image, ScrollView, Text, View } from 'react-native'
import { PreferenceContext } from '../../../../Hooks/useContext/Preference'
import { color, textStyles } from '../../../../styles/Styles'
import { scale } from 'react-native-size-matters'
import Button from '../../../../components/Button/Button'

function CandidateProfile({navigation}) {
  const {translate} = useContext(PreferenceContext);

  const SingleData = ({title, data}) => {
    return (
      <View
        style={[
          {
            padding: 20,
            borderBottomWidth: 1,
            borderColor: color.light_primary,
            paddingVertical: 10,
          },
        ]}>
        {title && (
          <Text style={[{color: color.blue_black, fontSize: scale(16)}]}>
            {translate(title)}
          </Text>
        )}
        {data && (
          <Text style={[textStyles.text_regular]}>{translate(data)}</Text>
        )}
      </View>
    );
  };
  return (
    <ScrollView>
      <Text
        style={[
          textStyles.text_Bold,
          {
            padding: 10,
            backgroundColor: color.white_primary,
            textTransform: 'capitalize',
          },
        ]}>
        {translate('candidate_profile')}
      </Text>
      <View style={[{alignItems: 'center', padding: 20}]}>
        <Image
          style={{width: scale(50), height: scale(50)}}
          source={require('../../../../assets/images/profile10.png')}
        />
        <Text style={[textStyles.text_regular, {}]}>Abebe Kebede</Text>
        <Text style={[textStyles.text_regular, {}]}>09 65 23 47 85</Text>
      </View>

      <SingleData title={'job_title'} data={'store_keeper'} />
      <SingleData title={'address'} data={'addis ababa'} />
      <SingleData title={'education'} data={'10+'} />

      <Text
        style={[
          textStyles.text_Bold,
          {
            padding: 10,
            backgroundColor: color.white_primary,
            textTransform: 'capitalize',
          },
        ]}>
        {translate('company/employer')}
      </Text>
      <SingleData title={'company'} data={'ethio_telecom'} />
      <SingleData title={'address'} data={'yeka ,AA'} />
      <SingleData title={'phone_number'} data={'+2518944851'} />

      <View
        style={[
          {padding: 20, flexDirection: 'row', justifyContent: 'space-between'},
        ]}>
        <View style={[{width: '48%'}]}>
          <Button
            onPress={() => navigation.goBack()}
            theme={'secondary'}
            label={'cancel'}
          />
        </View>
        <View style={[{width: '48%'}]}>
          <Button
            // onPress={() => navigation.goBack()}
            theme={'primary'}
            label={'download'}
          />
        </View>
      </View>
    </ScrollView>
  );
}

export default CandidateProfile