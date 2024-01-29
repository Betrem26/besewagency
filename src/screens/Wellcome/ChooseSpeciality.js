import React, {useContext, useState} from 'react';
import {
  View,

  Modal,
  Pressable,
  Image,
  ScrollView,
  TextInput,
  Dimensions,
  TouchableOpacity,
  Text,
  TouchableWithoutFeedback,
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
import StarRating from 'react-native-star-rating-widget';
import { color, textStyles } from '../../styles/Styles';
import { AuthContext } from '../../Hooks/useContext/AuthContext';
import MultiSelect from '../../components/Input/MultiSelect';
import { PreferenceContext } from '../../Hooks/useContext/Preference';
import Button from '../../components/Button/Button';
export default function ChooseSpeciality({navigation}) {
  const {setwellcomeShown,loggedIn, accountType} = useContext(AuthContext);

  const [checked, setChecked] = React.useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [rating, setRating] = useState(0);
  const [showpop, setShowPop] = useState(false);
// const {login}=useContext(AuthContext)
  const skills = [
    {
      skill: 'HealthCare',
    },
    {
      skill: 'Finance and Accounting',
    },
    {
      skill: 'Engineering',
    },
    {
      skill: 'Sales and Marketing',
    },
    {
      skill: 'Education',
    },
    {
      skill: 'Manufacturing and Operations',
    },
    {
      skill: 'Legal',
    },
   
 
    ,
   
  ];

  const popUp = () => {
    return (
      <View>
        <Modal
          transparent={true}
          onRequestClose={() => {
            setShowPop(false);
          }}>
          <Pressable
            onPress={event =>
              event.target == event.currentTarget && setShowPop(false)
            }
            style={{
              flex: 1,
              justifyContent: 'center',
              backgroundColor: 'white',
              opacity: 0.9,
            }}>
            <View
              style={{
            
                backgroundColor: 'white',
                alignSelf: 'center',
                elevation: 2,
              }}>
              <Text
                style={{
                  alignSelf: 'center',
                  marginTop: 60,
                  fontWeight: 'bold',
                  fontSize: 20,
                  color: '#273469',
                }}>
                Average Interview Result
              </Text>

              <Text
                style={{
                  alignSelf: 'center',
                  marginTop: 20,
                  fontSize: 32,
                  color: '#3680E1',
                }}>
                8/10
              </Text>
            </View>
          </Pressable>
        </Modal>
      </View>
    );
  };
  const {translate}=useContext(PreferenceContext)
  const [speciality, setSpeciality]=useState('')
  const save = () => {

  setwellcomeShown(true)
    // login()
    accountType && accountType=='agent'?navigation.navigate('agent'):navigation.navigate('employee'), setwellcomeShown(true)
  };
  const MainCont = () => {
    const rows = [];
    const cardsPerRow = 2;

    for (let i = 0; i < skills.length; i += cardsPerRow) {
      const row = (
        <View
          style={{flexDirection: 'row', alignSelf: 'center', marginTop: 20, paddingHorizontal:20}}>
          {skills.slice(i, i + cardsPerRow).map((name, index) => {
            const width = index % 2 === 0 ? 100 : 200;

            return (
              <TouchableOpacity
                key={index}
                style={{
                  height: 37,
                  borderWidth: 1,
                  borderColor: '#CDDFF7',
                  borderRadius: 10,
                  margin: 5,
                }}>
                <Text
                  style={[textStyles.text_regular,{
                    flex: 1,
                    alignSelf: 'center',
                    textAlignVertical: 'center',
                    paddingHorizontal:10

                  }]}>
           
                  {name.skill}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      );

      rows.push(row);
    }

    return <View style={[{paddingHorizontal:20}]}>{rows}</View>;
  };

  const skill = () => {
    return <View></View>;
  };
  return (
    <ScrollView
      contentContainerStyle={{flex: 1, paddingHorizontal: 20, justifyContent:'space-between'}}
      style={{backgroundColor: 'white'}}>
      <View style={{marginTop: 90}}>
        <Text
          style={[
            textStyles.text_regular,
            {
              color: '#273469',
              fontSize: 20,
              fontWeight: '500',
              textAlign: 'center',
              paddingVertical: 20,
            },
          ]}>
          Choose your field of speciality{' '}
        </Text>

        <MultiSelect
          items={[
            'HealthCare',
            'Finance and Accounting',
            'Engineering',
            'Sales and Marketing',
            'Education',
            'Manufacturing and Operations',
            'Legal',
            'Supply Chain and Logistics',
            'Nonprofit',
            'Customer Service and Support',
            'Construction and Real Estate',
            'Government and Public Sector',
          ]}
          currentSelected={speciality}
          onSelect={selectedKeywords =>
            setSpeciality(prevspeciality => ({
              ...prevspeciality,
              selectedKeywords,
            }))
          }
        />
      </View>

      <View style={[{padding: 20}]}>
        <Button theme={'primary'} label={'next'} onPress={save} />
      </View>
    </ScrollView>
  );
}
