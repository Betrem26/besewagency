import React, {useContext, useState} from 'react';
import {
  Dimensions,
  ScrollView,
  Text,
  Touchable,
  TouchableOpacity,
  View,
} from 'react-native';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import TopFilterMenu from '../../../../components/Menu/TopFilterMenu';
import {color, textStyles} from '../../../../styles/Styles';
import {PreferenceContext} from '../../../../Hooks/useContext/Preference';
import MatchedCandidateCard from '../../../../components/Cards/match/MatchedCandidateCard';
import Button from '../../../../components/Button/Button';
import {scale} from 'react-native-size-matters';
import MultiSelect from '../../../../components/Input/MultiSelect';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import SuccessFailModal from '../../../../components/modal/SuccessFailModal';
import Modal from '../../../../components/modal/CustomModal';
import CustomModal from '../../../../components/modal/CustomModal';

function MatchKSA({navigation}) {
  const {translate} = useContext(PreferenceContext);
  const [candidateFilter, setcandidateFilter] = useState('Knowledge');
  const [showAddMore, setshowAddMore] = useState(false);

  const width = Dimensions.get('window').width - 40;
  // const [selectedSkills,setselectedSkills]=useState({
  //     Knowledge:[],
  //     skill:[],
  //     attitude:[]

  // })
  const [selectedSkills, setselectedSkills] = useState([]);

  const skills = {
    Knowledge: ['IT', 'managment'],
    skill: [
      'leadrship_skills',
      'time_managment',
      'software_skill',
      'networking',
      'IT',
      'managment',
      'adaptability',
      'customer_service',
    ],
    attitude: ['punctual', 'respect', 'loyal'],
  };

  const moreSkills = [
    'Communication',
    'Leadership',
    'Problem-solving',
    'Teamwork',
    'Time management',
    'Adaptability',
    'Critical thinking',
    'Creativity',
    'Organizational skills',
    'Decision-making',
    'Negotiation',
    'Conflict resolution',
    'Emotional intelligence',
    'Presentation skills',
    'Project management',
    'Analytical skills',
    'Attention to detail',
    'Networking',
    'Strategic thinking',
    'Customer service',
    'Technical skills',
    'Financial literacy',
    'Research skills',
    'Interpersonal skills',
    'Multitasking',
    'Collaboration',
    'Innovation',
    'Sales skills',
    'Problem analysis',
    'Data interpretation',
    'Public speaking',
  ];
  const candidates = [
    {
      id: 1,
      name: 'abebe abebe',
      knowledge: ['leadrship_skills', 'time_managment', 'networking'],
      skills: ['leadrship_skills', 'time_managment', 'networking'],
      attitude: ['leadrship_skills', 'time_managment', 'networking'],
    },
    {
      id: 2,
      name: 'meron abebe',
      skills: ['leadrship_skills', 'networking'],
      knowledge: ['time_managment', 'networking'],
      attitude: ['leadrship_skills', 'time_managment', 'networking'],
    },
    {
      id: 3,
      name: 'haymanot abebe',
      skills: ['leadrship_skills', 'managment', 'customer_service'],
      knowledge: ['time_managment', 'networking'],
      attitude: ['leadrship_skills', 'networking'],
    },
    {
      id: 4,
      name: 'melaku abebe',
      skills: ['leadrship_skills', 'customer_service'],
      knowledge: ['time_managment', 'networking'],
      attitude: ['leadrship_skills', 'time_managment', 'networking'],
    },
    {
      id: 5,
      name: 'zelalem abebe',
      skills: ['managment', 'customer_service'],
      knowledge: ['time_managment', 'networking'],
      attitude: ['leadrship_skills', 'time_managment', 'networking'],
    },
    {
      id: 6,
      name: 'lili abebe',
      skills: ['customer_service'],
      knowledge: ['time_managment', 'networking'],
      attitude: ['leadrship_skills', 'time_managment', 'networking'],
    },
    {
      id: 7,
      name: 'daniel abebe',
      skills: ['leadrship_skills', 'managment'],
      knowledge: ['time_managment', 'networking'],
      attitude: ['leadrship_skills', 'time_managment', 'networking'],
    },
  ];
  const [selectedCandidate, setSelectedCandidate] = useState([]);
  const [showMatchSuccess, setshowMatchSuccess] = useState(false);

  const toggleCandidate = id => {
    if (selectedCandidate.includes(id)) {
      setSelectedCandidate(
        selectedCandidate.filter(candidateId => candidateId !== id),
      );
      console.log('object');
    } else {
      setSelectedCandidate(selectedCandidate.concat(id));
    }
  };

  return (
    <View style={[{flex: 1}]}>
      <TransparentNav back={true} backLabel={'matching(KSA)'} />
      <View
        style={[
          {
            backgroundColor: color.white,
            flex: 1,
            padding: 20,
            paddingVertical: 10,
          },
        ]}>
        <TopFilterMenu
          items={['Knowledge', 'skill', 'attitude']}
          onSelect={val => setcandidateFilter(val)}
          bottomBorder={true}
        />
        <View style={[{flex: 1}]} showsVerticalScrollIndicator={false}>
          <View style={[{paddingVertical: 20, flexDirection: 'row'}]}>
            {candidateFilter == 'Knowledge' ? (
              <ScrollView
                style={[{width: width / 3, gap: 10}]}
                showsVerticalScrollIndicator={false}>
                <View
                  style={[
                    {
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      width: '100%',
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
                    certifications
                  </Text>
                  <FontAwesome name="angle-down" size={24} color="black" />
                </View>
                {/* <MultiSelect
                  items={skills[candidateFilter]}
                  currentSelected={selectedSkills}
                  onSelect={selectedKeywords =>
                    setselectedSkills(selectedKeywords)
                  }
                  match={true}
                /> */}
              </ScrollView>
            ) : (
              <ScrollView
                style={[{width: width / 3, gap: 10}]}
                showsVerticalScrollIndicator={false}>
                <MultiSelect
                  items={skills[candidateFilter]}
                  currentSelected={selectedSkills}
                  onSelect={selectedKeywords =>
                    setselectedSkills(selectedKeywords)
                  }
                  match={true}
                />
                <View style={[{paddingVertical: 10}]}>
                  <Button
                    label={'add_more'}
                    theme={'primary'}
                    fontSize={13}
                    onPress={() => setshowAddMore(true)}
                  />
                </View>
              </ScrollView>
            )}
            <ScrollView
              contentContainerStyle={[
                {width: (width * 2) / 3, paddingLeft: 20, gap: 10},
              ]}
              showsVerticalScrollIndicator={false}>
              {candidates &&
                candidates
                  .sort((a, b) => {
                    const aMatchedSkills = a.skills.filter(skill =>
                      selectedSkills.includes(skill),
                    );
                    const aMatchedAttitude = a.attitude.filter(attitude =>
                      selectedSkills.includes(attitude),
                    );
                    const aMatchCount =
                      aMatchedSkills.length + aMatchedAttitude.length;

                    const bMatchedSkills = b.skills.filter(skill =>
                      selectedSkills.includes(skill),
                    );
                    const bMatchedAttitude = b.attitude.filter(attitude =>
                      selectedSkills.includes(attitude),
                    );
                    const bMatchCount =
                      bMatchedSkills.length + bMatchedAttitude.length;

                    return bMatchCount - aMatchCount;
                  })
                  .map((candidate, index) => {
                    return (
                      <TouchableOpacity
                        onPress={() => toggleCandidate(candidate.id)}
                        key={index}
                        style={[
                          {
                            borderWidth: 1,
                            borderRadius: 10,
                            paddingVertical: 5,
                            borderColor: color.light_primary,
                            paddingHorizontal: 10,
                            width: '100%',
                            gap: 5,
                          },
                        ]}>
                        <View
                          style={[
                            {
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              width: '100%',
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
                            {candidate.name}
                          </Text>
                          <FontAwesome
                            name={
                              selectedCandidate.includes(candidate.id)
                                ? 'angle-up'
                                : 'angle-down'
                            }
                            size={24}
                            color="black"
                          />
                        </View>
                        <View
                          style={[
                            {
                              display: selectedCandidate.includes(candidate.id)
                                ? 'flex'
                                : 'none',
                            },
                          ]}>
                          <View
                            style={[{flexDirection: 'row', flexWrap: 'wrap'}]}>
                            <Text
                              style={[
                                textStyles.text_regular_gray,
                                {textTransform: 'capitalize'},
                              ]}>
                              {translate('knowledge')} :{' '}
                            </Text>
                            {candidate?.knowledge &&
                              candidate.knowledge.map((item, index) => {
                                return (
                                  <Text
                                    key={index}
                                    style={[
                                      textStyles.text_regular,
                                      {
                                        color: color.primary,
                                        textTransform: 'capitalize',
                                        fontSize: scale(12),
                                      },
                                    ]}>
                                    {translate(item)},{' '}
                                  </Text>
                                );
                              })}
                          </View>
                          <View
                            style={[{flexDirection: 'row', flexWrap: 'wrap'}]}>
                            <Text
                              style={[
                                textStyles.text_regular_gray,
                                {textTransform: 'capitalize'},
                              ]}>
                              {translate('skills')} :{' '}
                            </Text>
                            {candidate?.skills &&
                              candidate.skills.map((item, index) => {
                                return (
                                  <Text
                                    key={index}
                                    style={[
                                      textStyles.text_regular,
                                      {
                                        color: color.primary,
                                        textTransform: 'capitalize',
                                        fontSize: scale(12),
                                      },
                                    ]}>
                                    {translate(item)},{' '}
                                  </Text>
                                );
                              })}
                          </View>
                          <View
                            style={[{flexDirection: 'row', flexWrap: 'wrap'}]}>
                            <Text
                              style={[
                                textStyles.text_regular_gray,
                                {textTransform: 'capitalize'},
                              ]}>
                              {translate('attitude')} :{' '}
                            </Text>
                            {candidate?.attitude &&
                              candidate.attitude.map((item, index) => {
                                return (
                                  <Text
                                    key={index}
                                    style={[
                                      textStyles.text_regular,
                                      {
                                        color: color.primary,
                                        textTransform: 'capitalize',
                                        fontSize: scale(12),
                                      },
                                    ]}>
                                    {translate(item)},{' '}
                                  </Text>
                                );
                              })}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
            </ScrollView>
          </View>
        </View>
        <Button
          label={'finish'}
          theme={'primary'}
          onPress={() => {
            setshowMatchSuccess(true);
            // navigation.navigate('match-table');
          }}
        />
      </View>
      <SuccessFailModal
        modalVisibility={showMatchSuccess}
        setModalVisibility={value => {
          setshowMatchSuccess(false), navigation.navigate('match-table');
        }}
        title={'match_completed'}
        message={
          "Matching process successfully completed for 3 candidates for the position 'Sales' at 'Safaricom' on Nov-2-2023."
        }
        id={'Match ID: M00001'}
        handleClose={() => {
          setshowMatchSuccess(false), navigation.navigate('match-table');
        }}
      />
      <CustomModal
        modalVisibility={showAddMore}
        setModalVisibility={setshowAddMore}
        innerModal={
          <View style={[{}]}>
            <Text
              style={[
                textStyles.text_Bold,
                {
                  textTransform: 'capitalize',
                  textAlign: 'center',
                  padding: 10,
                  fontSize: 20,
                },
              ]}>
              {translate('add_more_skills')}
            </Text>

            <MultiSelect
              items={moreSkills}
              currentSelected={selectedSkills}
              onSelect={selectedKeywords => setselectedSkills(selectedKeywords)}
            />
          </View>
        }
      />
    </View>
  );
}

export default MatchKSA;
