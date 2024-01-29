import React, {useState, useCallback, useContext} from 'react';
import {
  View,
  Button,
  Image,
  ScrollView,
  TextInput,
  Dimensions,
  TouchableOpacity,
  Text,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;
import {
  IndexPath,
  Layout,
  Select,
  SelectItem,
  Input,
  Radio,
  RadioGroup,
  Toggle,
} from '@ui-kitten/components';
import {Pressable} from 'react-native';
import RangeSlider from 'rn-range-slider';
import {Checkbox} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import SearchBar from '../../../components/search/SearchBar';
import {color} from '../../../styles/Styles';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import { PreferenceContext } from '../../../Hooks/useContext/Preference';

export default function MatchTable({navigation}) {
  const [checked, setChecked] = React.useState(false);
  const [isnext, setIsNext] = useState(false);
  const [showFilterNodal, setShowFilterNodal] = useState(false);
  
  const [matchFilter, setmatchFilter] = useState('');
  const nav = useNavigation();
  // const obj = [
  //     'job Title','Education'
  // ]
  const {translate} = useContext(PreferenceContext);
  const candidate = [
    {
      id: 1,
      job_title: 'accountant',
      company: 'xyz agency',
      vacancies: '12',
      matched: '22',
    },
    {
      id: 1,
      job_title: 'accountant',
      company: 'xyz agency',
      vacancies: '12',

      matched: '22',
    },
    {
      id: 1,
      job_title: 'accountant',
      company: 'xyz agency',
      vacancies: '12',
      matched: '22',
    },
    {
      id: 1,
      job_title: 'accountant',
      company: 'xyz agency',
      vacancies: '12',
      matched: '22',
    },
    {
      id: 1,
      job_title: 'accountant',
      company: 'xyz agency',
      vacancies: '12',
      matched: '22',
    },
  ];
  // const selectInfo=()=>{

  // }
  const styles = StyleSheet.create({
    cell: {
      width: (Dimensions.get('window').width - 40) / 3,
      textTransform: 'capitalize',
      borderWidth: 0.5,
      borderColor: color.primary,
      padding:15
    },
  });
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav title={'match'} />
      <View
        style={[
          {
            paddingHorizontal: 20,
            paddingVertical: 10,
            backgroundColor: color.white,
            gap: 10,
          },
        ]}>
        <SearchBar showFilter={()=>setShowFilterNodal(true)}/>
        <TopFilterMenu
          items={['ready', 'filtered', 'matched']}
          onSelect={val => setmatchFilter(val)}
          bottomBorder={true}
        />
      </View>
      <ScrollView
        style={{backgroundColor: 'white'}}
        contentContainerStyle={{flex: 1}}>
        <View>
          <ScrollView
            horizontal={true}
            style={{backgroundColor: 'white'}}
            contentContainerStyle={{}}>
            {/* {mainCont()} */}

            <View style={[{}]}>
              <View
                style={[
                  {
                    flexDirection: 'row',

                    backgroundColor: color.light_primary,
                  },
                ]}>
                <Text style={[styles.cell]}>{translate('job')}</Text>
                <Text style={[styles.cell]}>{translate('employer')}</Text>
                <Text style={[styles.cell, {textAlign: 'center'}]}>
                  {translate('vacancies')}
                </Text>
                <Text style={[styles.cell, {textAlign: 'center'}]}>
                  {translate('matched')}
                </Text>
              </View>

              <View>
                {candidate &&
                  candidate.map((item, index) => {
                    return (
                      <TouchableOpacity
                        onPress={() => navigation.navigate('match-details')}
                        key={index}
                        style={[
                          {
                            flexDirection: 'row',

                            // backgroundColor:
                            //   index % 2 == 0
                            //     ? color.white
                            //     : color.white_primary,
                          },
                        ]}>
                        <Text style={[styles.cell]}>{item.job_title}</Text>
                        <Text style={[styles.cell]}>{item.company}</Text>
                        <Text style={[styles.cell, {textAlign: 'center'}]}>
                          {item.vacancies}
                        </Text>
                        <Text style={[styles.cell, {textAlign: 'center'}]}>
                          {item.matched}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}
