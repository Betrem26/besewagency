import React, {useContext, useState} from 'react';
import {
  View,
  Button,
  Image,
  ScrollView,
  TextInput,
  Dimensions,
  TouchableOpacity,
  Text,
  StyleSheet,
} from 'react-native';
import TopNavigationBar from '../../../../components/TopNavigation/TopNavigationBar';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import {color, textStyles} from '../../../../styles/Styles';
import PercentData from '../../../../components/PercentBar/PercentData';
import {scale} from 'react-native-size-matters';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;

function Dashboard({navigation, AccountInfo}) {
  const width = Dimensions.get('window').width;
  const {translate} = useContext(PreferenceContext);

  // const [AccountInfo, setAccountInfo] = useState(route.params.AccountInfo);
  const next = () => {
    navigation.navigate('profile');
  };

  return (
    <View>
      <ScrollView contentContainerStyle={[{}]}>
        <View
          style={[
            {
              width: '100%',
              flexDirection: 'row',
              gap: 10,
              paddingVertical: 5,
            },
          ]}>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('manage-employees', {AccountInfo})
            }
            style={[
              styles.percentData,
              {width: width / 4, justifyContent: 'flex-end'},
            ]}>
            <Text style={[textStyles.text_regular, {fontSize: scale(25)}]}>
              50
            </Text>
            <Text
              style={[textStyles.text_regular, {textTransform: 'capitalize', fontSize:scale(12)}]}>
              {translate('employees')}
            </Text>
          </TouchableOpacity>
          <View style={[styles.percentData, {width: width / 1.5 - 20}]}>
            <PercentData
              title={'scheduled'}
              filter={true}
              data={[
                {title: 'today', amount: 12, color: '#00A36C'},
                {title: 'this_week', amount: 19, color: '#FFC300'},
                {title: 'this_month', amount: 22, color: '#ECA4F8'},
              ]}
            />
          </View>
        </View>
        <View style={[styles.percentData]}>
          <PercentData
            title={'jobs'}
            data={[
              {title: 'verified', amount: 19, color: '#FFC300'},
              {title: 'scheduled', amount: 12, color: '#00A36C'},
              {title: 'unverified', amount: 22, color: '#ECA4F8'},
              {title: 'transfer_requests', amount: 16, color: '#36A7F8'},
              {title: 'new_added_jobs', amount: 22, color: '#014E85'},
            ]}
          />
        </View>
        <View style={[styles.percentData]}>
          <PercentData
            title={'candidates'}
            data={[
              {title: 'applied', amount: 12, color: '#00A36C'},
              {title: 'selected', amount: 19, color: '#FFC300'},
              {title: 'matched', amount: 22, color: '#ECA4F8'},
              {title: 'interviewed', amount: 16, color: '#36A7F8'},
              {title: 'employed', amount: 22, color: '#014E85'},
            ]}
          />
        </View>
      </ScrollView>
    </View>
  );
}
  const styles = StyleSheet.create({
      percentData: {
        backgroundColor: color.light_primary,
        padding: 10,
        borderRadius: scale(10),
        marginVertical:5
      },
    });
export default Dashboard;