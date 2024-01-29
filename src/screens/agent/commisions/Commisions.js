import React, {useState, useCallback, useContext} from 'react';
import {
  View,
  ScrollView,
  Dimensions,
  Text,

} from 'react-native';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import {PreferenceContext} from '../../../Hooks/useContext/Preference';
import {color, textStyles} from '../../../styles/Styles';
import {scale} from 'react-native-size-matters';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import CommissionCard from '../../../components/Cards/commision/CommissionCard';
import BottomModal from '../../../components/modal/BottomModal';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

export default function Commisions({navigation}) {
 
  const [commissionFilter, setcommissionFilter] = useState({id: 1, name: 'sort_by_date'});
  const [selected, setSelected] = useState('');
  const [showDetail, setshowDetail] = useState(false);
  const {translate} = useContext(PreferenceContext);
  const commission = [
    {
      id: 1,
      status: 'deposit',
      amount: 200,
      date: 'jan 10/2023',
      invoice: '00001',
      customer: 'Ethio Electric Power',
      employee: 'solomon deneke',
      payment: 'telebirr',
      image: {
        uri: 'https://upload.wikimedia.org/wikipedia/en/thumb/7/7a/Ethiopian_Electric_Power.svg/1200px-Ethiopian_Electric_Power.svg.png',
      },
    },
    {
      id: 2,
      status: 'credit',
      amount: 200,
      date: 'jan 10/2023',
      invoice: '00001',
      customer: 'Ethio Electric Power',
      employee: 'solomon deneke',
      payment: 'telebirr',
      image: {
        uri: 'https://upload.wikimedia.org/wikipedia/en/thumb/7/7a/Ethiopian_Electric_Power.svg/1200px-Ethiopian_Electric_Power.svg.png',
      },
    },
    {
      id: 3,
      status: 'deposit',
      amount: 10000,
      date: 'jan 10/2023',
      invoice: '00001',
      customer: 'Tigist Cleaning Service',
      employee: 'solomon deneke',
      payment: 'telebirr',
      image: {
        uri: 'https://rest.techbehemoths.com/storage/images/users/main/baroktech-logo-631841e4ae9ab-x2.png',
      },
    },
    {
      id: 4,
      status: 'deposit',
      amount: 500,
      date: 'jan 10/2023',
      invoice: '00001',
      customer: 'Tigist Cleaning Service',
      employee: 'solomon deneke',
      payment: 'telebirr',
      image: {
        uri: 'https://rest.techbehemoths.com/storage/images/users/main/baroktech-logo-631841e4ae9ab-x2.png',
      },
    },
    {
      id: 5,
      status: 'deposit',
      amount: 200,
      date: 'jan 10/2023',
      invoice: '00001',
      customer: 'Tigist Cleaning Service',
      employee: 'solomon deneke',
      payment: 'telebirr',
      image: {
        uri: 'https://rest.techbehemoths.com/storage/images/users/main/baroktech-logo-631841e4ae9ab-x2.png',
      },
    },
    {
      id: 6,
      status: 'deposit',
      amount: 200,
      date: 'jan 10/2023',
      invoice: '00001',
      customer: 'Tigist Cleaning Service',
      employee: 'solomon deneke',
      payment: 'telebirr',
      image: {
        uri: 'https://rest.techbehemoths.com/storage/images/users/main/baroktech-logo-631841e4ae9ab-x2.png',
      },
    },
  ];
  const openDetail=(val)=>{
    setSelected(val)
    setshowDetail(true)
  }
 
     
  return (
    <View style={[{flex: 1}]}>
      <TransparentNav title={'commissions'} />
      <View style={[{backgroundColor: color.white, flex: 1}]}>
        <View
          style={[
            {
              flexDirection: 'row',
              justifyContent: 'center',
              backgroundColor: color.light_primary,
              padding: 30,
              margin: 20,
            },
          ]}>
          <Text
            style={[
              textStyles.text_Bold,
              {textTransform: 'capitalize', fontSize: scale(22)},
            ]}>
            {translate('total')} :{' '}
          </Text>
          <Text
            style={[
              textStyles.text_Bold,
              {
                textTransform: 'capitalize',
                fontSize: scale(22),
                color: color.primary,
              },
            ]}>
            5400 birr
          </Text>
        </View>
        {/* <View style={[{paddingHorizontal: 20}]}>
          <TopFilterMenu
            items={['daily', 'weekly', 'monthly', 'annually']}
            onSelect={val => setcommissionFilter(val)}
          />
        </View> */}
        <View
          style={[
            {
              paddingHorizontal: 20,
              justifyContent: 'flex-end',
              flexDirection: 'row',
            },
          ]}>
          <MaterialIcons name="filter-list" size={24} color={color.primary} />
          <CustomDropDown
            borderColor={color.white}
            maxHeight={100}
            small={true}
            noIcon={true}
            textColor={color.primary}
            currentSelected={commissionFilter}
            value={commissionFilter}
            setSelected={input => {
              setcommissionFilter(input);
            }}
            data={[
              {id: 1, name: 'sort_by_date'},
              {id: 1, name: 'sort_by_type'},
              {id: 1, name: 'sort_by_amount'},
            ]}
          />
          {/* <TouchableOpacity>
            <Text style={[textStyles.text_regular,{color:color.light_primary, textTransform:'capitalize', fontSize:scale(16)}]}>{translate('sort_by')}</Text>
          </TouchableOpacity> */}
        </View>
        <ScrollView
          style={{backgroundColor: 'white'}}
          contentContainerStyle={{padding: 20, gap: 15}}>
          {commission &&
            commission.map((commission, index) => {
              return (
                <View key={index}>
                  <CommissionCard
                    status={commission.status}
                    customer={commission.customer}
                    amount={commission.amount}
                    date={commission.date}
                    reference={commission.reference}
                    onPress={()=>navigation.navigate('commission-details',{commission})}
                    id={commission.id}
                    image={commission.image}
                  />
                </View>
              );
            })}
        </ScrollView>

        <BottomModal
          modalVisible={showDetail}
          setModalVisible={setshowDetail}
          innerModal={
            <View
              style={[
                {
                  backgroundColor: 'white',
                  borderWidth: 1,
                  borderTopLeftRadius: 20,
                  borderTopRightRadius: 20,

                  padding: 20,
                },
              ]}>
              <Text
                style={[
                  textStyles.text_Bold,
                  {textAlign: 'center', textTransform: 'capitalize'},
                ]}>
                {translate('payment_detail')}
              </Text>
              {commission
                .filter(item => item.id == selected)
                .map(item => {
                  return (
                    <View
                      key={item.id}
                      style={[{gap: 10, paddingVertical: 20}]}>
                      <View
                        style={[
                          {
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                          },
                        ]}>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {
                              color: color.primary,
                              fontSize: 18,
                              textTransform: 'capitalize',
                            },
                          ]}>
                          {translate('date')}
                        </Text>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 18, textTransform: 'capitalize'},
                          ]}>
                          {item.date}
                        </Text>
                      </View>
                      <View
                        style={[
                          {
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                          },
                        ]}>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {
                              color: color.primary,
                              fontSize: 18,
                              textTransform: 'capitalize',
                            },
                          ]}>
                          {translate('paid_by')}
                        </Text>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 18, textTransform: 'capitalize'},
                          ]}>
                          {item.customer}
                        </Text>
                      </View>
                      <View
                        style={[
                          {
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                          },
                        ]}>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {
                              color: color.primary,
                              fontSize: 18,
                              textTransform: 'capitalize',
                            },
                          ]}>
                          {translate('done_by')}
                        </Text>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 18, textTransform: 'capitalize'},
                          ]}>
                          {item.payment}
                        </Text>
                      </View>
                      <View
                        style={[
                          {
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                          },
                        ]}>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {
                              color: color.primary,
                              fontSize: 18,
                              textTransform: 'capitalize',
                            },
                          ]}>
                          {translate('amount')}
                        </Text>
                        <Text
                          style={[
                            textStyles.text_regular,
                            {fontSize: 18, textTransform: 'capitalize'},
                          ]}>
                          {item.amount}
                        </Text>
                      </View>
                    </View>
                  );
                })}
            </View>
          }
        />
      </View>
    </View>
  );
}
