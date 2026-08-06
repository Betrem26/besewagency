import React, {useContext, useState} from 'react';
import {Alert, Dimensions, Image, Text, TouchableOpacity, View} from 'react-native';
import {PreferenceContext} from '../../../../../Hooks/useContext/Preference';
import {color, textStyles} from '../../../../../styles/Styles';
import Radio from '../../../../../components/Select/Radio';
import SuccessFailModal from '../../../../../components/modal/SuccessFailModal';
import {CANDIDATE_URL} from '../../../../../config/api';

function Apply({candidateData, selected, setSelectedPayment, flex, navigation}) {
  const {translate} = useContext(PreferenceContext);

  const payment = [
    {
      bank: 'BOA',
      logo: require('../../../../../assets/images/boa.png'),
    },
    {
      bank: 'CBE',
      logo: require('../../../../../assets/images/cbe.jpg'),
    },
    {
      bank: 'Awash Bank',
      logo: require('../../../../../assets/images/awash.png'),
    },
    {
      bank: 'Tele Birr',
      logo: require('../../../../../assets/images/telebirr.png'),
    },
  ];
   const [successModal, setSuccessModal] = useState({
     visibility: false,
     message: '',
     fail: false,
     title: '',
     id: '',
   });


    const addCandidate = async () => {
      const requestData = {
        first_name: 'abebe',
        last_name: 'kebede',
        phone_number: 'string',
        gender: 'male',
        region: 'string',
        city: 'string',
        education_level: '10+',
        education: 'string',
        id_type: 'kebele',
        id_num: 'string',
        photo: candidateData.photo,
        cv: candidateData.cv,
        has_point: 'string',
        job_category: 'string',
        job_title: 'string',
        experience: '0-2',
        professional_skills: 'string',
        personal_skills: 'string',
        payment_time: 'when_hired',
        payment_method: 'telebirr',
        added_date: 'string',
      };
      console.log(requestData);
      try {
        const response = await fetch(
          CANDIDATE_URL + '/candidate-profiles',
          {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestData),
          },
        );
        const data = await response.json();
        console.log(data);
        if (!response.ok) {
          //  setSuccessModal({
          //    visibility: true,
          //    message: 'catagory add error',
          //    title: 'failed to add',
          //    fail: true,
          //  });
          //  setTimeout(() => {
          //    setSuccessModal({
          //      visibility: false,
          //      message: '',
          //      title: '',
          //      fail: false,
          //    });
          //  }, 2000);
        } else {
          //  setshowaddCatagory(false);
          //  setcategory('');
          //  fetchCatagory();
        }
      } catch (error) {
        console.log(error);
      }
    };

   const handeAccept = () => {
    addCandidate();


    //  setSuccessModal({
    //    visibility: true,
    //    message: 'abebe sucessfuly added',
    //    title: 'new_candidate_added',
    //    id: 'Confirmation ID : J000001',
    //    fail: false,
    //  });

   };
      const handleClose = () => {
       navigation.navigate('candidates-screen');
      };
  return (
    <View>
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: value})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={()=>handleClose()}
      />
      <Text
        style={[
          textStyles.text_regular,
          {
            backgroundColor: color.white_primary,
            padding: 5,
            marginBottom: 10,
            textTransform: 'capitalize',
          },
        ]}>
        {translate('choose_payment_method')}
      </Text>
      <View
        style={[
          {
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 20,
          },
        ]}>
        {payment &&
          payment.map((bank, index) => {
            return (
              <TouchableOpacity
                key={index}
                onPress={() => {
                  handeAccept();
                  // navigation.navigate('candidates-screen');
                }}
                style={[
                  {
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: color.light_primary,
                    padding: 20,
                    borderRadius: 10,
                  },
                ]}>
                <Image
                  style={[
                    {
                      width: Dimensions.get('window').width / 4,
                      height: Dimensions.get('window').width / 4,
                    },
                  ]}
                  resizeMode={'contain'}
                  source={bank.logo}
                  //   source={require('../../../../../assets/images/boa.png')}
                />
                <Text>{bank.bank}</Text>
              </TouchableOpacity>
            );
          })}
      </View>
    </View>
  );
}

export default Apply;
