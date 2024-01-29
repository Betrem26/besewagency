import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import React, {useContext, useState} from 'react';
import {Alert, Image, Text, TouchableOpacity, View} from 'react-native';

import Entypo from 'react-native-vector-icons/Entypo';
import {scale} from 'react-native-size-matters';

import Button from '../../../../components/Button/Button';
import {color, textStyles} from '../../../../styles/Styles';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import CustomTextInput from '../../../../components/Input/CustomTextInput';
import BottomConfirmation from '../../../../components/modal/BottomConfirmation';
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';
import CustomDropDown from '../../../../components/Input/CustomDropDown';

function TransferAgency({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [showDetails, setshowDetails] = useState(true);
  const [confirmTransfer, setConfirmTransfer] = useState(false);
  const [transferConfirmationModal, settransferConfirmationModal] =
    useState(false);
  const [jobDetails, setjobDetails] = useState([
    {
      curent_job: 'sales',
      new_job: '',
    },
  ]);

  const [successModal, setSuccessModal] = useState({
    visibility: false,
    message: '',
    fail: false,
    title: '',
    id: '',
  });
  const handleDecline = val => {
    setSuccessModal({
      visibility: true,
      message: 'abebe transfer cancelled',
      title: 'transfer_cancelled',

      fail: true,
    });
    setConfirmTransfer(false);
    //  navigation.navigate('candidates-screen')
    // setTimeout(() => {
    //   setSuccessModal({ visibility: false });
    //   navigation.navigate('Home');
    //         setConfirmTransfer(false), navigation.navigate('candidates-screen');
    // }, 4000);
  };
  const handeAccept = () => {
    setSuccessModal({
      visibility: true,
      message: 'abebe succesfuly transfered',
      title: 'agency_transfered',
      id: 'Confirmation ID : J000001',
      fail: false,
    });
    setConfirmTransfer(false);
    // setTimeout(() => {
    //   setSuccessModal({ visibility: false });
    //   navigation.navigate('Home');
    // }, 1000);
  };
 const handleClose = () => {
   navigation.navigate('candidates-screen');
 };

  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'transfer_job'} />
      <View style={[{justifyContent: 'space-between', flex: 1}]}>
        <View>
          <View
            style={[
              {
                backgroundColor: color.white_primary,
                borderRadius: scale(15),
                padding: 10,
              },
            ]}>
            <View
              style={[
                {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                },
              ]}>
              <View style={[{}]}>
                <View style={[{flexDirection: 'row'}]}>
                  <Image
                    style={{width: scale(50), height: scale(50)}}
                    source={require('../../../../assets/images/profile10.png')}
                  />
                  <View style={[{paddingLeft: 10}]}>
                    <Text
                      style={[
                        textStyles.text_regular,
                        {color: color.blue_black, fontSize: scale(16)},
                      ]}>
                      Abebe abebe
                    </Text>
                    <Text
                      style={[
                        textStyles.text_regular,
                        {color: color.textGray, fontSize: scale(16)},
                      ]}>
                      Addis Ababa
                    </Text>
                    <Text
                      style={[
                        textStyles.text_regular,
                        {color: color.textGray, fontSize: scale(16)},
                      ]}>
                      Gender :Male
                    </Text>
                  </View>
                </View>
              </View>

              <View
                style={[
                  {alignItems: 'flex-end', justifyContent: 'space-between'},
                ]}>
                <Text
                  style={[
                    {
                      fontSize: scale(16),
                      textTransform: 'capitalize',
                      backgroundColor: color.yellow,
                      paddingHorizontal: 20,
                      paddingVertical: 5,
                      borderRadius: 20,
                    },
                  ]}>
                  {translate('sales')}
                </Text>

                <Text
                  style={[
                    textStyles.text_regular_gray,
                    {
                      padding: 0,
                      textTransform: 'capitalize',
                    },
                  ]}>
                  +251-912345678
                </Text>

                <Text
                  style={[
                    textStyles.text_regular_gray,
                    {
                      padding: 0,
                      textTransform: 'capitalize',
                    },
                  ]}>
                  {translate('education')} : Degree
                </Text>
              </View>
            </View>

            <View>
              <View
                style={[
                  {flexDirection: 'row', paddingVertical: 10, padding: 20},
                ]}>
                <Text style={[textStyles.text_regular]}>Skills: </Text>
                <Text
                  style={[textStyles.text_regular, {color: color.blue_black}]}>
                  Communication, Adaptability, Time managment, punctuality
                </Text>
              </View>
            </View>
            <View
              style={[{flexDirection: 'row', justifyContent: 'space-around'}]}>
              <TouchableOpacity
                style={[
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 10,
                  },
                ]}>
                <Entypo name="attachment" size={24} color="black" />
                <Text style={[{textTransform: 'capitalize'}]}>
                  {translate('upload_new_cv')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 10,
                  },
                ]}>
                <Entypo name="attachment" size={24} color="black" />
                <Text style={[{textTransform: 'capitalize'}]}>
                  {translate('id')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <View
            style={[
              {
                paddingHorizontal: 20,
              },
            ]}>
            <View style={[{width: '100%'}]}>
              <CustomDropDown
                currentSelected={{id: 1, name: 'ethio agency'}}
                label={'current_agency'}
                data={[
                  {id: 1, name: 'yes agency'},
                  {id: 2, name: 'ethio agency'},
                ]}
                // value={candidateData.gender}
                // setSelected={input => {
                //   setcandidateData({...candidateData, gender: input});
                //   setinputError({
                //     ...inputError,
                //     gender: '',
                //   });
                // }}
                // error={inputError?.gender}
              />
            </View>
            <View style={[{width: '100%'}]}>
              <CustomDropDown
                currentSelected={{id: 1, name: 'yes agency'}}
                label={'new agency'}
                data={[
                  {id: 1, name: 'yes agency'},
                  {id: 2, name: 'ethio aency'},
                ]}
                // value={candidateData.gender}
                // setSelected={input => {
                //   setcandidateData({...candidateData, gender: input});
                //   setinputError({
                //     ...inputError,
                //     gender: '',
                //   });
                // }}
                // error={inputError?.gender}
              />
            </View>
          </View>
        </View>
        <View style={[{padding: 20}]}>
          <Button
            theme={'primary'}
            label={'transfer_agency'}
            height={40}
            onPress={() => {
              setConfirmTransfer(true);

              // Alert.alert('job transfered'), navigation.goBack();
            }}
          />
        </View>
      </View>
      <BottomConfirmation
        modalVisible={confirmTransfer}
        setModalVisible={setConfirmTransfer}
        message={"confirm abebe's transfer of job from ethio to yes agency"}
        handleDecline={() => {
          handleDecline();
        }}
        handeAccept={() => {
          handeAccept();
          // settransferConfirmationModal(true);
          // setConfirmTransfer(false), navigation.navigate('candidates-screen');
        }}
      />
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: value})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={() => {
          handleClose();
        }}
      />
    </View>
  );
}

export default TransferAgency;
