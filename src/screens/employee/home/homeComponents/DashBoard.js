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
import Graph from '../../../../components/Graph/Graph';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;

function Dashboard({navigation, AccountInfo}) {
  const width = Dimensions.get('window').width;
  const {translate} = useContext(PreferenceContext);

  // const [AccountInfo, setAccountInfo] = useState(route.params.AccountInfo);
  const next = () => {
    try { navigation.navigate('profile'); } catch (_) {}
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
            },
          ]}>
          <TouchableOpacity
            onPress={() => {}}
            style={[styles.percentData, {width: '49%', paddingTop: scale(30)}]}>
            <Text style={[textStyles.text_regular, {fontSize: scale(25)}]}>
              50
            </Text>
            <Text
              style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
              {translate('total_companies')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {}}
            style={[
              styles.percentData,
              {
                width: '49%',
                paddingTop: scale(30),
                backgroundColor: color.yellow,
              },
            ]}>
            <Text style={[textStyles.text_regular, {fontSize: scale(25)}]}>
              40
            </Text>
            <Text
              style={[textStyles.text_regular, {textTransform: 'capitalize'}]}>
              {translate('total_jobs_added')}
            </Text>
          </TouchableOpacity>
        </View>
        <Graph
          dataCollection={[
            {
              daily: [
                {target: 100, achieved: 60, date: 10},
                {target: 80, achieved: 50, date: 11},
                {target: 94, achieved: 30, date: 12},
                {target: 30, achieved: 40, date: 13},
                {target: 70, achieved: 40, date: 14},
                {target: 90, achieved: 40, date: 15},
                {target: 50, achieved: 40, date: 16},
              ],
            },
            {
              weekly: [
                {target: 100, achieved: 60, date: 'week 1'},
                {target: 80, achieved: 50, date: 'week 2'},
                {target: 94, achieved: 30, date: 'week 3'},
                {target: 30, achieved: 40, date: 'week 4'},
              ],
            },
            {
              monthly: [
                {target: 400, achieved: 200, date: 'dec'},
                {target: 600, achieved: 400, date: 'jan'},
                {target: 450, achieved: 30, date: 'feb'},
                {target: 550, achieved: 40, date: 'mar'},
                {target: 660, achieved: 40, date: 'apr'},
                {target: 300, achieved: 40, date: 'may'},
              ],
            },
          ]}
          ranges={['daily', 'weekly', 'monthly']}
          image={
            'https://images.pexels.com/photos/7562313/pexels-photo-7562313.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
          }
          name={'john'}
          title={'jobs'}
          achivedTitle={'jobs registered'}
        />

        <View style={[styles.percentData]}>
          <PercentData
            title={'vacancies_registered'}
            filter={true}
            amount={true}
            data={[
              {title: 'Ethiopian Airlines', amount: 19, color: '#FFC300'},
              {title: 'Ethio Telecom', amount: 12, color: '#00A36C'},
              {title: 'Jupiter Hotel', amount: 22, color: '#ECA4F8'},
              {title: 'Sheraton Hotel', amount: 16, color: '#36A7F8'},
              {title: 'HArmony Hotel', amount: 22, color: '#014E85'},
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