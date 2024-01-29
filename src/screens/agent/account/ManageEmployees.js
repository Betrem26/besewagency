import React, {useContext, useState} from 'react';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Entypo from 'react-native-vector-icons/Entypo';
import FastImage from '../../../components/image/FastImage';
import Button from '../../../components/Button/Button';
import BottomModal from '../../../components/modal/BottomModal';
import CustomModal from '../../../components/modal/CustomModal';

function ManageEmployees({navigation, route}) {
  const {translate} = useContext(PreferenceContext);
  const [account, setAccount] = useState(route.params.AccountInfo);
  const [selectedEmployee, setselectedEmployee] = useState('');
  const [showSuspend, setShowSuspend] = useState(false);
  const [showConfirm, setshowConfirm] = useState(false);
  const [showTerminate, setshowTerminate] = useState(false);

  const [showConfirmMessage, setshowConfirmMessage] = useState('');

  const handleSave = (message) => {
    setshowConfirm(true);
    setShowSuspend(false)
    setTimeout(() => {
      setshowConfirm(false);
    }, 1000);
  };

console.log({'selectedEmployee':selectedEmployee});
  return (
    <View style={[{flex: 1}]}>
      <CustomModal
        modalVisibility={showConfirm}
        setModalVisibility={setshowConfirm}
        innerModal={
          <View style={[{padding: 30}]}>
            <Text
              style={[
                textStyles.text_Bold,
                {
                  textTransform: 'capitalize',
                  fontSize: scale(20),
                  textAlign: 'center',
                },
              ]}>
              {translate('account_suspended')}
            </Text>
          </View>
        }
      />
      <CustomModal
        modalVisibility={showTerminate}
        setModalVisibility={setshowTerminate}
        innerModal={
          <View style={[{padding: 30}]}>
            <Text
              style={[
                textStyles.text_Bold,
                {
                  textTransform: 'capitalize',
                  fontSize: scale(20),
                  textAlign: 'center',
                },
              ]}>
              {translate('account_terminated')}
            </Text>
          </View>
        }
      />
      <BottomModal
        modalVisible={showSuspend}
        setModalVisible={setShowSuspend}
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
                {fontSize: scale(18), padding: 20},
              ]}>
              {translate(
                'For how long do you want to suspend this account for',
              )}{' '}
              ?
            </Text>
            <View
              style={[
                {
                  justifyContent: 'space-between',
                  width: '100%',
                  paddingVertical: 20,
                },
              ]}>
              <View style={[{paddingHorizontal: 20, gap: 20}]}>
                <Button
                  theme={'secondary'}
                  label={'a_month'}
                  height={45}
                  onPress={() => {
                    handleSave('a_month');
                  }}
                />
                <Button
                  theme={'secondary'}
                  label={'a_week'}
                  height={45}
                  onPress={() => {
                    handleSave('a_week');
                  }}
                />
                <Button
                  theme={'secondary'}
                  label={'custom'}
                  height={45}
                  onPress={() => {
                    handleSave('a_week');
                  }}
                />
              </View>
            </View>
          </View>
        }
      />
      <TransparentNav
        back={true}
        backLabel={'manage_employees'}
        rightBtns={
          <View>
            <TouchableOpacity onPress={() => {}}>
              <FontAwesome name="plus" size={24} color={color.primary} />
            </TouchableOpacity>
          </View>
        }
      />
      <ScrollView
        contentContainerStyle={{
          flex: 1,
          backgroundColor: color.white,
        }}>
        {account.employees &&
          account.employees.map((item, index) => {
            return (
              <View>
                <View
                  key={index}
                  style={[
                    {
                      padding: 20,
                      flexDirection: 'row',
                      gap: 10,
                      justifyContent: 'space-between',
                      borderBottomWidth: 1,
                      borderColor: color.white_primary,
                    },
                  ]}>
                  <View style={[{flexDirection: 'row', gap: 10}]}>
                    <FastImage
                      image={require('../../../assets/images/profile10.png')}
                      width={scale(50)}
                      height={scale(50)}
                      avatar={true}
                    />
                    <View>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {textTransform: 'capitalize', fontSize: scale(18)},
                        ]}>
                        {item.first_name} {item.last_name}
                      </Text>
                      <View style={[{flexDirection: 'row'}]}>
                        <Text
                          style={[
                            textStyles.text_regular_gray,
                            {textTransform: 'capitalize'},
                          ]}>
                          {translate('phone_number')}:
                        </Text>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {textTransform: 'capitalize'},
                          ]}>
                          {item.phone_number}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      selectedEmployee == item.id
                        ? setselectedEmployee('')
                        : setselectedEmployee(item.id)
                    }
                    style={[{padding: 10, paddingTop: 0}]}>
                    <Entypo
                      name="dots-three-vertical"
                      size={20}
                      color={color.textGray}
                    />
                  </TouchableOpacity>
                </View>
                {selectedEmployee == item.id ? (
                  <View
                    style={[
                      {
                        position: 'absolute',
                        right: scale(60),
                        top: scale(0),
                        backgroundColor: color.white,
                        paddingHorizontal: 10,
                        backgroundColor: color.white_primary,
                        borderRadius: 10,
                      },
                    ]}>
                    <TouchableOpacity
                      onPress={() => {
                        setselectedEmployee('')
                        navigation.navigate('edit-employee', {
                          account: account.employees.filter(
                            item => item.id == selectedEmployee,
                          ),
                        });
                      }}
                      style={[{padding: 5}]}>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {textTransform: 'capitalize'},
                        ]}>
                        {translate('edit')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setselectedEmployee('')
                        setShowSuspend(true);
                      }}
                      style={[{padding: 5}]}>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {textTransform: 'capitalize'},
                        ]}>
                        {translate('suspend')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setselectedEmployee('');
                         setshowTerminate(true);
                         setTimeout(() => {
                           setshowTerminate(false);
                           navigation.navigate('profile')
                         }, 1000);
                      }}
                      style={[{padding: 5}]}>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {textTransform: 'capitalize', color: color.red},
                        ]}>
                        {translate('terminate')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          })}
      </ScrollView>
    </View>
  );
}

export default ManageEmployees;
