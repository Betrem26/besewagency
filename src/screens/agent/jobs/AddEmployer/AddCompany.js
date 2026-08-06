import React, {useContext, useState} from 'react';
import {View, ScrollView, Alert, TouchableOpacity, Text, Touchable, ActivityIndicator, Dimensions} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import Button from '../../../../components/Button/Button';
import {color, textStyles} from '../../../../styles/Styles';
import Entypo from 'react-native-vector-icons/Entypo';
import AntDesign from 'react-native-vector-icons/AntDesign';
import LinearGradient from 'react-native-linear-gradient';
import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import {PARTY_URL} from '../../../../config/api';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DecisionModal from '../../../../components/modal/DecisionModal';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import BottomModal from '../../../../components/modal/BottomModal';
import CustomTextInput from '../../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../../components/Input/CustomDropDown';
import FilterInput from '../../../../components/Input/FilterInput';
import GrowingTextInput from '../../../../components/Input/GrowingTextInput';
import MultiSelect from '../../../../components/Input/MultiSelect';
import Radio from '../../../../components/Select/Radio';
import FileUpload from '../../../../components/Input/FileUpload';
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';

function AddCompany({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [step, setstep] = React.useState(0);
  const [employerType, setemployerType] = useState({id: 1, name: 'Company'});
    const [isLoading, setIsLoading] = useState(false);

  const [successModal, setSuccessModal] = useState({
    visibility: false,
    message: '',
    fail: false,
    title: '',
    id: '',
  });

  const [inputError, setinputError] = useState({
    company_name: '',
    company_location: '',
    liscence_number: '',
    phone_number: '',
    logo: '',
    region: '',
    city: '',
    location: '',

    first_name: '',
    last_name: '',
    id_type: '',
    id_number: '',
  });
  const validation0 = () => {
    if (companyData.job_catagory == '') {
      setinputError({
        ...inputError,
        job_catagory: 'job_catagory_is_required',
      });
      return false;
    }
    if (companyData.job_title == '') {
      setinputError({
        ...inputError,
        job_title: 'job_title_is_required',
      });
      return false;
    }

    if (companyData.education == '') {
      setinputError({
        ...inputError,
        education: 'education_is_required',
      });
      return false;
    }

    return true;
  };


  const next = step => {
    validation0();
    if (step == 0 && validation0() == true) {
      setstep(step + 1);
    } else if (step == 1 && validation1() == false) {
      setstep(step + 1);
    } else if (step > 1) {
      setstep(step + 1);
    }
  };

  const selectedVal = val => {
    let ff = [];
    ff.push(val);

  };
  const [decisionModal, setDecisionModal] = useState(false);


  const handleValueChange = (label, value) => {
    setcompanyData({
      ...companyData,
      [label]: value,
    });
    setinputError({
      ...inputError,
      [label]: '',
    });
  };

  const setSelectedLocation = value => {
    setcompanyData({
      ...companyData,
      company_location: value,
    });
  };
  const [companyData, setcompanyData] = useState({
    employer_type: {id: 1, name: 'Company'},
    company_name: '',
    company_location: {id: 1, name: 'local'},
    liscence_number: '',
    phone_number: '',
    logo: '',
    region: '',
    city: '',
    location: '',

    first_name: '',
    last_name: '',
    id_type:'',
    id_number:'',
  });
  const validationCompany=()=>{
     if (companyData.company_name == '') {
       setinputError({
         ...inputError,
         company_name: 'please_enter_company_name',
       });
       return false;
     }
        if (companyData.liscence_number == '') {
          setinputError({
            ...inputError,
            liscence_number: 'please_enter_liscence_number',
          });
          return false;
        }   if (companyData.phone_number == '') {
          setinputError({
            ...inputError,
            phone_number: 'please_enter_phone_number',
          });
          return false;
        }   if (companyData.logo == '') {
          setinputError({
            ...inputError,
            logo: 'please_enter_logo',
          });
          return false;
        }
        if (companyData.region == '') {
          setinputError({
            ...inputError,
            region: 'please_enter_region',
          });
          return false;
        }if (companyData.city == '') {
          setinputError({
            ...inputError,
            city: 'please_enter_city',
          });
          return false;
        }
     return true
  }
   const validationCompanyHousehold = () => {
     if (companyData.first_name == '') {
       setinputError({
         ...inputError,
         first_name: 'please_enter_first_name',
       });
       return false;
     }
     if (companyData.last_name == '') {
       setinputError({
         ...inputError,
         last_name: 'please_enter_last_name',
       });
       return false;
     }
     if (companyData.phone_number == '') {
       setinputError({
         ...inputError,
         phone_number: 'please_enter_phone_number',
       });
       return false;
     }
 
     if (companyData.region == '') {
       setinputError({
         ...inputError,
         region: 'please_enter_region',
       });
       return false;
     }
     if (companyData.city == '') {
       setinputError({
         ...inputError,
         city: 'please_enter_city',
       });
       return false;
     }
      if (companyData.id_type == '') {
        setinputError({
          ...inputError,
          id_type: 'please_enter_id_type',
        });
        return false;
      } if (companyData.id_number == '') {
        setinputError({
          ...inputError,
          id_number: 'please_enter_id_number',
        });
        return false;
      }
     return true;
   };
    const addCompany = () => {
      validationCompany();
      if (validationCompany()==true){
      setIsLoading(true);
      const url = PARTY_URL + '/company-data';
      const data = {
        company_name: companyData.company_name,
        company_location: companyData.company_location.id,
        liscence_number: companyData.liscence_number,
        phone_number: companyData.phone_number,
        logo: companyData.logo,
        region: companyData.region,
        city: companyData.city,
        location: 'location xyz',
      };
      console.log(data);

      fetch(url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })
        .then(response => response.json())
        .then(result => {
          setIsLoading(false);
          console.log(result);
          if (result?.error) {
            setSuccessModal({
              visibility: true,
              message: result.message,
              title: 'failed to add company',

              fail: true,
            });
            setTimeout(() => {
              setSuccessModal({
                visibility: false,
                message: '',
                title: '',
                fail: false,
              });
            }, 3000);
          } else {
            setSuccessModal({
              ...successModal,
              visibility: true,
              message: 'comany added',
              fail: false,
              title: 'company_added',
              id: `comany ID: ${result._id}`,
            });
            setTimeout(() => {
              handleClose();
              navigation.navigate('job-screen');
            }, 2000);
            console.log(result);
            // handleDone()
          }
        })
        .catch(error => {
          console.error('Error:', error);
        });
      }else{
        return 
      }
    };
     const addCompanyHousehold = () => {
       validationCompanyHousehold();
       if (validationCompanyHousehold() == true) {
         setIsLoading(true);
         const url = PARTY_URL + '/company-households';
         const data = {
           companyName: 'Example Company',
           companyLocation: {
             id: 1,
             location: 'Street XYZ',
           },
           companyType: 'Technology',
           region: 'North',
           city: 'City ABC',
           location: 'Street XYZ',
           logo: 'https://example.com/logo.png',
         };
         console.log(data);

         fetch(url, {
           method: 'POST',
           headers: {
             Accept: 'application/json',
             'Content-Type': 'application/json',
           },
           body: JSON.stringify(data),
         })
           .then(response => response.json())
           .then(result => {
             setIsLoading(false);
             console.log(result);
             if (result?.error) {
               setSuccessModal({
                 visibility: true,
                 message: result.message,
                 title: 'failed to add company',

                 fail: true,
               });
               setTimeout(() => {
                 setSuccessModal({
                   visibility: false,
                   message: '',
                   title: '',
                   fail: false,
                 });
               }, 3000);
             } else {
               setSuccessModal({
                 ...successModal,
                 visibility: true,
                 message: 'comany added',
                 fail: false,
                 title: 'company_added',
                 id: `comany ID: ${result._id}`,
               });
               setTimeout(() => {
                 handleClose();
                 navigation.navigate('job-screen');
               }, 2000);
               console.log(result);
               // handleDone()
             }
           })
           .catch(error => {
             console.error('Error:', error);
           });
       } else {
         return;
       }
     };
    
      const handleClose = () => {
        setSuccessModal({
          ...successModal,
          visibility: false,
          message: '',
          fail: false,
          title: '',
          id: '',
        });
      };
  return (
    <View
      contentContainerStyle={{}}
      style={{backgroundColor: 'white', flex: 1}}>
      <SuccessFailModal
        modalVisibility={successModal.visibility}
        setModalVisibility={value =>
          setSuccessModal({...successModal, visibility: false})
        }
        title={successModal.title}
        message={successModal.message}
        id={successModal.id}
        fail={successModal.fail}
        handleClose={() => handleClose()}
      />
      <TransparentNav back={true} backLabel={'employer'} />
      <ScrollView
        contentContainerStyle={[
          {gap: 10, paddingBottom: 50, paddingHorizontal: 20},
        ]}
        showsVerticalScrollIndicator={false}>
        <View>
          <Text
            style={[
              textStyles.text_regular_gray,
              {textTransform: 'capitalize'},
            ]}>
            {translate('select_employer_type')}
          </Text>
          <Radio
            data={[
              {id: 1, name: 'Company'},
              {id: 2, name: 'Personal'},
            ]}
            flex={true}
            selected={companyData.employer_type?.id}
            // setSelected={setEmployerType}
            setSelected={value => {
              setcompanyData({
                ...companyData,
                employer_type: value,
              }),
                setemployerType(value);
            }}
          />
        </View>
        <View>
          {employerType.id == 1 ? (
            <View>
              <CustomTextInput
                label={'company_name'}
                placeholder={'company_name'}
                paddingVertical={5}
                input={companyData.company_name}
                setInput={text => {
                  setcompanyData({...companyData, company_name: text}),
                    setinputError({
                      ...inputError,
                      company_name: '',
                    });
                }}
                error={inputError?.company_name}
              />
              <View>
                <Text
                  style={[
                    textStyles.text_regular_gray,
                    {textTransform: 'capitalize'},
                  ]}>
                  {translate('company_location')}
                </Text>
                <Radio
                  data={[
                    {id: 1, name: 'local'},
                    {id: 2, name: 'international'},
                  ]}
                  flex={true}
                  selected={companyData?.company_location?.id}
                  setSelected={setSelectedLocation}
                />
              </View>
              <CustomTextInput
                label={'liscence_number'}
                placeholder={'liscence_number'}
                paddingVertical={5}
                input={companyData.liscence_number}
                setInput={text => {
                  setcompanyData({...companyData, liscence_number: text}),
                    setinputError({
                      ...inputError,
                      liscence_number: '',
                    });
                }}
                error={inputError?.liscence_number}
              />
              <CustomTextInput
                label={'phone_number'}
                placeholder={'phone_number'}
                paddingVertical={5}
                input={companyData.phone_number}
                keyboardType={'phone-pad'}
                setInput={text => {
                  setcompanyData({...companyData, phone_number: text}),
                    setinputError({
                      ...inputError,
                      phone_number: '',
                    });
                }}
                error={inputError?.phone_number}
              />
              <FileUpload
                label={'photo/logo'}
                placeholder={'upload_photo'}
                setImage={value => handleValueChange('logo', value)}
                error={inputError?.logo}
              />
              <View
                style={[
                  {
                    flexDirection: 'row',
                    width: '100%',
                    justifyContent: 'space-between',
                  },
                ]}>
                <View style={[{width: '48%'}]}>
                  <FilterInput
                    label={'region'}
                    handleValueChange={handleValueChange}
                    value={companyData.region}
                    data={['addis_ababa', 'amhara', 'tigray']}
                    error={inputError?.region}
                  />
                </View>
                <View style={[{width: '48%'}]}>
                  <FilterInput
                    label={'city'}
                    handleValueChange={handleValueChange}
                    value={companyData.city}
                    data={['addis_ababa', 'gondar', 'mekele']}
                    error={inputError?.city}
                  />
                </View>
              </View>
              <TouchableOpacity
                style={[
                  {
                    borderWidth: 1,
                    borderColor: color.primary,
                    padding: 10,
                    borderRadius: 10,
                    flexDirection: 'row',
                    gap: 10,
                  },
                ]}>
                <MaterialCommunityIcons
                  name="map-marker-radius-outline"
                  size={24}
                  color={color.primary}
                />
                <Text
                  style={[
                    textStyles.text_regular,
                    {textTransform: 'capitalize', color: color.primary},
                  ]}>
                  {translate('add_location')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
          {employerType.id == 2 ? (
            <View>
              <CustomTextInput
                label={'first_name'}
                placeholder={'first_name'}
                paddingVertical={5}
                input={companyData.first_name}
                setInput={text => {
                  handleValueChange('first_name', text);
                }}
                error={inputError?.first_name}
              />
              <CustomTextInput
                label={'last_name'}
                placeholder={'last_name'}
                paddingVertical={5}
                input={companyData.last_name}
                setInput={text => {
                  handleValueChange('last_name', text);
                }}
                error={inputError?.last_name}
              />
              <CustomTextInput
                label={'phone_number'}
                placeholder={'phone_number'}
                paddingVertical={5}
                input={companyData.phone_number}
                setInput={text => {
                  handleValueChange('phone_number', text);
                }}
                error={inputError?.phone_number}
              />
              <View
                style={[
                  {
                    flexDirection: 'row',
                    width: '100%',
                    justifyContent: 'space-between',
                  },
                ]}>
                <View style={[{width: '48%'}]}>
                  <FilterInput
                    label={'region'}
                    value={companyData.region}
                    handleValueChange={handleValueChange}
                    data={['addis_ababa', 'amhara', 'tigray']}
                    error={inputError?.region}
                  />
                </View>
                <View style={[{width: '48%'}]}>
                  <FilterInput
                    label={'city'}
                    handleValueChange={handleValueChange}
                    value={companyData.city}
                    data={['addis_ababa', 'gondar', 'mekele']}
                    error={inputError?.city}
                  />
                </View>
              </View>
              <View
                style={[
                  {
                    flexDirection: 'row',
                    width: '100%',
                    justifyContent: 'space-between',
                  },
                ]}>
                <View style={[{width: '48%'}]}>
                  <FilterInput
                    label={'id_type'}
                    handleValueChange={handleValueChange}
                    value={companyData.id_type}
                    data={['kebele', 'passport', 'driving_liscence']}
                    error={inputError?.id_type}
                  />
                </View>
                <View style={[{width: '48%'}]}>
                  <CustomTextInput
                    label={'id_number'}
                    placeholder={'id_number'}
                    paddingVertical={5}
                    input={companyData.id_number}
                    setInput={text => {
                      handleValueChange('id_number', text);
                    }}
                    error={inputError?.id_number}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </View>
        <Button
          label={'Submit'}
          btnBG={color.primary}
          textcolor={color.white}
          onPress={() => {
            if (companyData.employer_type.id == 1) {
              addCompany();
            } else {
              addCompanyHousehold();
            }
           
            // navigation.navigate('addJob');
            // validation0();

            // if (validation0() == true) {
            //   Alert.alert('Job Added');
            // }
          }}
        />
      </ScrollView>
      {isLoading === true ? (
        <View
          style={{
            flex: 1,
            position: 'absolute',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'transparent',
            width: Dimensions.get('window').width,
            height: Dimensions.get('window').height,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: color.white,
          }}>
          <ActivityIndicator size="large" color={color.primary} />
        </View>
      ) : null}
    </View>
  );
}

export default AddCompany;
