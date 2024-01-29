import React, {useContext, useState} from 'react';
import {Dimensions, ScrollView, Text, View} from 'react-native';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import {color, textStyles} from '../../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import UnderlinedFilter from '../../../../components/Menu/UnderlinedFilter';
import Graph from '../../../../components/Graph/Graph';

function Employees() {
  const {translate} = useContext(PreferenceContext);
  const width = Dimensions.get('window').width - 50;

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={[{flex: 1, paddingBottom: 300}]}>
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
            'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
          }
          name={'kirubel'}
        />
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
          name={"john"}
        />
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
            'https://images.pexels.com/photos/4350178/pexels-photo-4350178.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
          }
          name={'Betelhem'}
        />
      </View>
    </ScrollView>
  );
}

export default Employees;
