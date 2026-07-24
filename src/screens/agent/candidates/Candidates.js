import React, {useContext, useEffect, useState} from 'react';
import {
  View,
  Image,
  Modal,
  ScrollView,
  Pressable,
  TextInput,
  Dimensions,
  TouchableOpacity,
  Text,
  TouchableWithoutFeedback,

} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';

import FontAwesome from 'react-native-vector-icons/FontAwesome';


import SearchBar from '../../../components/search/SearchBar';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import CandidateCard from '../../../components/Cards/CandidateCard';
import BottomModal from '../../../components/modal/BottomModal';
import {scale} from 'react-native-size-matters';
import {color, textStyles} from '../../../styles/Styles';
import Button from '../../../components/Button/Button';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import BottomConfirmation from '../../../components/modal/BottomConfirmation';
import SuccessFailModal from '../../../components/modal/SuccessFailModal';

// Demo candidates shown when API is unavailable
const DEMO_CANDIDATES = [
  {
    _id: 'demo_c1',
    first_name: 'Tigist',
    last_name: 'Bekele',
    phone_number: '+251911223344',
    education: 'High School',
    region: 'Addis Ababa',
    city: 'Addis Ababa',
    job_category: 'Housemaid',
    personal_skills: 'Cleaning, Cooking, Childcare',
    photo: null,
  },
  {
    _id: 'demo_c2',
    first_name: 'Almaz',
    last_name: 'Hailu',
    phone_number: '+251922334455',
    education: 'College',
    region: 'Addis Ababa',
    city: 'Addis Ababa',
    job_category: 'Nanny',
    personal_skills: 'Childcare, Elderly Care, Cooking',
    photo: null,
  },
  {
    _id: 'demo_c3',
    first_name: 'Birke',
    last_name: 'Tadesse',
    phone_number: '+251933445566',
    education: 'TVET',
    region: 'Oromia',
    city: 'Adama',
    job_category: 'Cook',
    personal_skills: 'Cooking, Baking, Catering',
    photo: null,
  },
];

export default function Candidates({navigation}) {
  const [search, setSearch] = useState('');
  const [candidateFilter, setcandidateFilter] = useState('job_type');
  const [showRequestModal, setshowRequestModal] = useState(false);
  const [showTransferModal, setshowTransferModal] = useState(false);
  const [candidatesList, setcandidatesList] = useState('');
      const [isLoading, setIsLoading] = useState(true);


  const {translate} = useContext(PreferenceContext);


  const showRequest = val => {
    setshowRequestModal(true);
  };
  const Transfer = () => {
    setshowTransferModal(true);
  };
   const edit = () => {

     navigation.navigate('edit-candidate')
   };


     const [successModal, setSuccessModal] = useState({
       visibility: false,
       message: '',
       fail: false,
       title: '',
       id: '',
     });

     const handeAccept = () => {
       setSuccessModal({
         visibility: true,
         message: 'Request accepted',
         title: 'request_accepted',
        //  id: 'Confirmation ID : J000001',
         fail: false,
       });
       //  navigation.navigate('candidates-screen');
     };
     const handleClose = () => {
       navigation.navigate('candidates-screen');
        setSuccessModal({...successModal, visibility: false});
     };


      useEffect(() => {
        const url = 'https://candidate.besewonline.com/candidate-profiles';
        setIsLoading(true);
        fetch(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        })
          .then(response => {
            if (!response.ok) {
              // API unavailable — use demo data instead of crashing
              console.warn(`Candidates API: HTTP ${response.status} — using demo data`);
              setcandidatesList(DEMO_CANDIDATES);
              setIsLoading(false);
              return null;
            }
            return response.json();
          })
          .then(data => {
            if (data) {
              setIsLoading(false);
              setcandidatesList(Array.isArray(data) ? data : DEMO_CANDIDATES);
            }
          })
          .catch(error => {
            console.error('Candidates fetch error:', error);
            setIsLoading(false);
            // Show demo data on network error so screen is usable
            setcandidatesList(DEMO_CANDIDATES);
          });
      }, []);

  return (
    <View
      contentContainerStyle={{flexGrow: 1}}
      style={{backgroundColor: 'white'}}>
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: value})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={() => handleClose()}
      />

      <TransparentNav
        back={true}
        backLabel={'My Domestic Workers'}
        rightBtns={
          <View style={[{flexDirection: 'row', gap: 15, alignItems: 'center'}]}>
            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {
                navigation.navigate('add-candidate');
              }}>
              <AntDesign
                name="pluscircle"
                size={scale(24)}
                color={color.primary}
              />
              <Text
                style={[
                  textStyles.text_regular_gray,
                  {fontSize: scale(12), textTransform: 'capitalize'},
                ]}>
                Add
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('post-candidates')}
              style={[{alignItems: 'center'}]}>
              <FontAwesome name="send" size={24} color={color.primary} />
              <Text
                style={[
                  textStyles.text_regular_gray,
                  {fontSize: scale(12), textTransform: 'capitalize'},
                ]}>
                {translate('post')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
      <View style={[{padding: 20, gap: 10}]}>
        <SearchBar
          search={search}
          setSearch={setSearch}
          placeholder={'Search for Job'}
        />
        <TopFilterMenu
          items={['job_type', 'applicants', 'education']}
          onSelect={val => setcandidateFilter(val)}
        />
        <ScrollView>
          <View style={[{flex:1, margin:5}]}>
            <CandidateCard
              items={candidatesList}
              showRequest={() => showRequest()}
              Transfer={Transfer}
              edit={() => edit()}
            />
            <CandidateCard
              items={candidatesList}
              showRequest={() => showRequest()}
              Transfer={Transfer}
              edit={() => edit()}
            />
          </View>
        </ScrollView>
        {/* <CandidateCard showRequest={() => showRequest()} Transfer={Transfer} edit={edit} />
        <CandidateCard showRequest={() => showRequest()} Transfer={Transfer} edit={edit} /> */}
      </View>

      {/* show request modal  */}
      <BottomModal
        modalVisible={showRequestModal}
        setModalVisible={setshowRequestModal}
        innerModal={
          <View
            style={[
              {
                backgroundColor: 'white',

                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,

                padding: 20,
                alignItems: 'center',
              },
            ]}>
            <Text
              style={[
                textStyles.text_regular,
                {fontSize: scale(20), padding: 20},
              ]}>
              Request
            </Text>
            <Image
              style={{width: scale(50), height: scale(50)}}
              source={require('../../../assets/images/profile10.png')}
            />
            <View
              style={[
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: 'white',
                  marginTop: -10,
                },
              ]}>
              <MaterialIcons name="star" size={30} color="green" />
              <MaterialIcons name="star" size={30} color="green" />
              <MaterialIcons name="star-border" size={30} color="orange" />
              <MaterialIcons name="star-border" size={30} color="orange" />
              <MaterialIcons name="star-border" size={30} color="red" />
              <MaterialIcons name="star-border" size={30} color="red" />
              <Text style={[textStyles.text_regular, {fontSize: 20}]}>
                80/100
              </Text>
            </View>
            <Text
              style={[
                textStyles.text_regular,
                {fontSize: scale(18), paddingBottom: 20},
              ]}>
              Tewodros Abera
            </Text>
            <View
              style={[
                {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  width: '100%',
                },
              ]}>
              <View>
                <Text style={[textStyles.text_regular_gray]}>Phone Number</Text>
                <Text style={[textStyles.text_regular]}>+251-913245678</Text>
              </View>
              <View>
                <Text style={[textStyles.text_regular_gray]}>Address</Text>
                <Text style={[textStyles.text_regular]}>AA</Text>
              </View>
            </View>

            <View style={[{width: '100%', paddingVertical: 20}]}>
              <Button
                theme={'primary'}
                label={'Accept'}
                height={40}
                onPress={() => {
                  handeAccept(), setshowRequestModal(false);
                }}
              />
            </View>
          </View>
        }
      />
      {/* transfer modal  */}
      <BottomModal
        modalVisible={showTransferModal}
        setModalVisible={setshowTransferModal}
        innerModal={
          <View
            style={[
              {
                backgroundColor: 'white',
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                padding: 20,
                alignItems: 'center',
              },
            ]}>
            <Text
              style={[
                textStyles.text_regular,
                {fontSize: scale(20), padding: 20},
              ]}>
              {translate('what_do_you_want_to_transfer')} ?
            </Text>
            <View
              style={[
                {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  width: '100%',
                  paddingVertical: 20,
                },
              ]}>
              <View style={[{width: '45%'}]}>
                <Button
                  theme={'secondary'}
                  label={'job'}
                  height={40}
                  onPress={() => {
                    navigation.navigate('transfer-job');
                  }}
                />
              </View>
              <View style={[{width: '45%'}]}>
                <Button
                  theme={'secondary'}
                  label={'other_agency'}
                  height={40}
                  onPress={() => {
                    navigation.navigate('transfer-agency');
                    setshowTransferModal(false);
                  }}
                />
              </View>
            </View>
          </View>
        }
      />
    </View>
  );
}
