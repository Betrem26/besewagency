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
import SelectDropdown from 'react-native-select-dropdown';
import StarRating from 'react-native-star-rating-widget';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import FontAwesome5 from 'react-native-vector-icons/FontAwesome5';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import {color, textStyles} from '../../../styles/Styles';
import { scale } from 'react-native-size-matters';
import FastImage from '../../../components/image/FastImage';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import Button from '../../../components/Button/Button';
export default function Interview({navigation}) {
  const [checked, setChecked] = React.useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [rating, setRating] = useState(0);
  const [showpop, setShowPop] = useState(false);
  const [showDetail, setShowDetail]=useState([])
  function toggleShowDetail(item) {
    const updatedArray = [...showDetail];

    if (updatedArray.includes(item)) {
      updatedArray.splice(updatedArray.indexOf(item), 1);
    } else {
      updatedArray.push(item);
    }

    setShowDetail(updatedArray);
  }

  const countries = ['1', '2', '3', '4'];

  
  const candidates = [
    {
      first_name: 'abebe',
      last_name: 'abebe',
      phome_number: '',
      gender: {id: 1, name: 'male'},
      region: '',
      city: '',
      education_level: {id: 8, name: '10+'},
      education: '',
      id_type: {id: 1, name: 'kebele'},
      id_num: '',
      photo: {
        uri: 'https://t4.ftcdn.net/jpg/03/64/21/11/360_F_364211147_1qgLVxv1Tcq0Ohz3FawUfrtONzz8nq3e.jpg',
      },
      cv: '',
      has_point: '',
      job_catagory: '',
      job_title: '',
      experience: {id: 8, name: '0-2'},
      professional_skills: '',
      personal_skills: '',
      payment_time: {id: 8, name: 'when_hired'},
      payment_method: {id: 8, name: 'telebirr', image: ''},
      added_date: '',
    },
    {
      first_name: 'abebe',
      last_name: 'abebe',
      phome_number: '',
      gender: {id: 1, name: 'male'},
      region: '',
      city: '',
      education_level: {id: 8, name: '10+'},
      education: '',
      id_type: {id: 1, name: 'kebele'},
      id_num: '',
      photo: {
        uri: 'https://t4.ftcdn.net/jpg/03/64/21/11/360_F_364211147_1qgLVxv1Tcq0Ohz3FawUfrtONzz8nq3e.jpg',
      },
      cv: '',
      has_point: '',
      job_catagory: '',
      job_title: '',
      experience: {id: 8, name: '0-2'},
      professional_skills: '',
      personal_skills: '',
      payment_time: {id: 8, name: 'when_hired'},
      payment_method: {id: 8, name: 'telebirr', image: ''},
      added_date: '',
    },
    {
      first_name: 'abebe',
      last_name: 'abebe',
      phome_number: '',
      gender: {id: 1, name: 'male'},
      region: '',
      city: '',
      education_level: {id: 8, name: '10+'},
      education: '',
      id_type: {id: 1, name: 'kebele'},
      id_num: '',
      photo: {
        uri: 'https://t4.ftcdn.net/jpg/03/64/21/11/360_F_364211147_1qgLVxv1Tcq0Ohz3FawUfrtONzz8nq3e.jpg',
      },
      cv: '',
      has_point: '',
      job_catagory: '',
      job_title: '',
      experience: {id: 8, name: '0-2'},
      professional_skills: '',
      personal_skills: '',
      payment_time: {id: 8, name: 'when_hired'},
      payment_method: {id: 8, name: 'telebirr', image: ''},
      added_date: '',
    },
    {
      first_name: 'abebe',
      last_name: 'abebe',
      phome_number: '',
      gender: {id: 1, name: 'male'},
      region: '',
      city: '',
      education_level: {id: 8, name: '10+'},
      education: '',
      id_type: {id: 1, name: 'kebele'},
      id_num: '',
      photo: {
        uri: 'https://t4.ftcdn.net/jpg/03/64/21/11/360_F_364211147_1qgLVxv1Tcq0Ohz3FawUfrtONzz8nq3e.jpg',
      },
      cv: '',
      has_point: '',
      job_catagory: '',
      job_title: '',
      experience: {id: 8, name: '0-2'},
      professional_skills: '',
      personal_skills: '',
      payment_time: {id: 8, name: 'when_hired'},
      payment_method: {id: 8, name: 'telebirr', image: ''},
      added_date: '',
    },
  ];
  const {translate} = useContext(PreferenceContext);
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav
        back={true}
        backLabel={'interview'}
        rightBtns={
          <View style={[{flexDirection: 'row', gap: 10}]}>
            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {}}>
              <Feather name="filter" size={20} color={color.primary} />
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.primary, textTransform: 'capitalize'},
                ]}>
                {translate('filter')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {}}>
              <FontAwesome5 name="question" size={20} color={color.primary} />
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.primary, textTransform: 'capitalize'},
                ]}>
                {translate('interview')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[{alignItems: 'center'}]}
              onPress={() => {}}>
              <MaterialCommunityIcons
                name="certificate"
                size={20}
                color={color.textGray}
              />
              <Text
                style={[
                  textStyles.text_regular,
                  {color: color.textGray, textTransform: 'capitalize'},
                ]}>
                {translate('KSA')}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
      <ScrollView
        contentContainerStyle={{}}
        style={{backgroundColor: 'white'}}>
        <View
          style={[
            {
              backgroundColor: color.white_primary,
              padding: 10,
              paddingHorizontal: 20,
              flexDirection: 'row',
              justifyContent: 'space-between',
            },
          ]}>
          <Text
            style={[
              textStyles.text_regular,
              {
                textTransform: 'capitalize',
                color: color.blue_black,
              },
            ]}>
            {translate('vacancy')}: Receptionist
          </Text>
        </View>

        {candidates &&
          candidates.map((item, index) => {
            return (
              <View>
                <TouchableOpacity
                  onPress={() => {
                    toggleShowDetail(index);
                  }}
                  style={[
                    {
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      borderRadius: 10,
                      padding: 10,
                      borderBottomWidth: 0.5,
                      paddingHorizontal: 20,
                    },
                  ]}>
                  <View
                    style={[
                      {flexDirection: 'row', alignItems: 'center', gap: 10},
                    ]}>
                    <View
                      style={[
                        {
                          borderRadius: 40,
                          backgroundColor: color.textGray,
                          width: scale(40),
                        },
                      ]}>
                      <FastImage
                        image={item.photo}
                        width={scale(40)}
                        height={scale(40)}
                        avatar={true}
                      />
                    </View>

                    <Text
                      style={[
                        textStyles.text_regular,
                        {textTransform: 'capitalize'},
                      ]}>
                      {item.first_name} {item.last_name}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[{alignItems: 'center'}]}
                    onPress={() => {}}>
                    <FontAwesome5
                      name="question"
                      size={20}
                      color={color.primary}
                    />
                    <Text
                      style={[
                        textStyles.text_regular,
                        {color: color.primary, textTransform: 'capitalize'},
                      ]}>
                      {translate('interview')}
                    </Text>
                  </TouchableOpacity>
                </TouchableOpacity>
                {showDetail.includes(index) ? (
                  <View
                    style={[
                      {paddingHorizontal: 20, gap: 10, paddingBottom: 20},
                    ]}>
                    <Text style={[textStyles.text_regular, {}]}>
                      Can you describe your experience with [specific skill or
                      task relevant to the job]
                    </Text>
                    <View
                      style={[
                        {
                          borderWidth: 1,
                          borderColor: color.outline,
                          borderRadius: 15,
                          padding: 10,
                        },
                      ]}>
                      <TextInput
                      // placeholder={translate('enter_here')}
                      ></TextInput>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {paddingLeft: 10, textTransform: 'capitalize'},
                        ]}>
                        {translate('rate_answer')}
                      </Text>
                      <StarRating
                        rating={rating}
                        onChange={setRating}
                        color={color.green}
                        starSize={20}
                      />
                    </View>

                    <Text style={[textStyles.text_regular, {}]}>
                      What skills do you possess that make you a good fit for
                      this role?
                    </Text>
                    <View
                      style={[
                        {
                          borderWidth: 1,
                          borderColor: color.outline,
                          borderRadius: 15,
                          padding: 10,
                        },
                      ]}>
                      <TextInput
                      // placeholder={translate('enter_here')}
                      ></TextInput>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {paddingLeft: 10, textTransform: 'capitalize'},
                        ]}>
                        {translate('rate_answer')}
                      </Text>
                      <StarRating
                        rating={rating}
                        onChange={setRating}
                        color={color.green}
                        starSize={20}
                      />
                    </View>

                    <View
                      style={[
                        {flexDirection: 'row', alignItems: 'center', flex: 1},
                      ]}>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {textTransform: 'capitalize', flex: 1},
                        ]}>
                        communication skills
                      </Text>
                      <View style={[{width: 80}]}>
                        <CustomDropDown
                          // currentSelected={}
                          // label={'id_type'}
                          data={[
                            {id: 1, name: '1'},
                            {id: 2, name: '2'},
                            {id: 3, name: '3'},
                            {id: 4, name: '4'},
                            {id: 5, name: '5'},
                          ]}
                          // value={candidateData.id_type}
                          setSelected={input => {}}
                          // error={inputError?.id_type}
                        />
                      </View>
                    </View>
                    <View
                      style={[
                        {flexDirection: 'row', alignItems: 'center', flex: 1},
                      ]}>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {textTransform: 'capitalize', flex: 1},
                        ]}>
                        {translate('professionalism')}
                      </Text>
                      <View style={[{width: 80}]}>
                        <CustomDropDown
                          // currentSelected={}
                          // label={'id_type'}
                          data={[
                            {id: 1, name: '1'},
                            {id: 2, name: '2'},
                            {id: 3, name: '3'},
                            {id: 4, name: '4'},
                            {id: 5, name: '5'},
                          ]}
                          // value={candidateData.id_type}
                          setSelected={input => {}}
                          // error={inputError?.id_type}
                        />
                      </View>
                    </View>
                    <View
                      style={[
                        {flexDirection: 'row', alignItems: 'center', flex: 1},
                      ]}>
                      <Text
                        style={[
                          textStyles.text_regular,
                          {textTransform: 'capitalize', flex: 1},
                        ]}>
                        {translate('listening_skills')}
                      </Text>
                      <View style={[{width: 80}]}>
                        <CustomDropDown
                          // currentSelected={}
                          // label={'id_type'}
                          data={[
                            {id: 1, name: '1'},
                            {id: 2, name: '2'},
                            {id: 3, name: '3'},
                            {id: 4, name: '4'},
                            {id: 5, name: '5'},
                          ]}
                          // value={candidateData.id_type}
                          setSelected={input => {}}
                          // error={inputError?.id_type}
                        />
                      </View>
                    </View>
                    <View>
                      <Button
                        label={'save'}
                        theme={'primary'}
                        btnBG={color.green}
                        onPress={() => toggleShowDetail(index)}
                      />
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
      </ScrollView>
    </View>
  );
}
