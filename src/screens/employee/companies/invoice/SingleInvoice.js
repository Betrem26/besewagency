import React, { useContext, useRef } from 'react'
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav'
import { Text, View } from 'react-native'
import { color, textStyles } from '../../../../styles/Styles'
import { PreferenceContext } from '../../../../Hooks/useContext/Preference'
import ViewShot, { captureRef } from 'react-native-view-shot';
// import Share from 'react-native-share';
import QRCode from 'react-native-qrcode-svg';
import { scale } from 'react-native-size-matters'
import Button from '../../../../components/Button/Button'

function SingleInvoice({route}) {
    const {translate}=useContext(PreferenceContext)
    const receiptRef = useRef();
    const invoiceData = [{
        inv_id: "1",
        inv_no: '00001',
        date: '03-08-2024',
        vacancies: 25,
        total_amount: 5200,
        bank: 'commercial bank',
        account_number: '100008565767'
    }, {
        inv_id: "2",
        inv_no: '00002',
        date: '03-08-2024',
        vacancies: 2,
        total_amount: 520,
        bank: 'commercial bank',
        account_number: '100008565767'
    }, {
        inv_id: "3",
        inv_no: '00003',
        date: '03-08-2024',
        vacancies: 5,
        total_amount: 200,
        bank: 'commercial bank',
        account_number: '10000887565767'
    }, {
        inv_id: "4",
        inv_no: '00004',
        date: '03-08-2024',
        vacancies: 5,
        total_amount: 500,
        bank: 'commercial bank',
        account_number: '10000856576767'
    }]
    console.log(route.params.id)
  return (
    <View>
<TransparentNav back={'true'} backLabel={'invoice'}/>
<View style={[{padding:20}]}>
{invoiceData && invoiceData.filter(item=>item.inv_id==route.params.id).map((item, index)=>{
    return <ViewShot key={index} ref={receiptRef} >
        <View style={[{flexDirection:"row", justifyContent:'space-between', padding:20,  }]}>
        <View>
        <Text style={[textStyles.text_regular_gray,{fontSize:18}]}>{translate('invoice')} #</Text>
        <Text style={[textStyles.text_regular,{fontSize:18}]}>{item.inv_no}</Text>
        </View>
        <View>
        <Text style={[textStyles.text_regular_gray,{fontSize:18}]}>{translate('Date')}</Text>
        <Text style={[textStyles.text_regular,{fontSize:18}]}>{item.date}</Text>
        </View>

        </View>
<View style={[{backgroundColor:color.outline, height:1,margin:30}]}></View>
        <View style={[{flexDirection:"row", justifyContent:'space-between',paddingHorizontal:20, }]}>
        <View>
        <Text style={[textStyles.text_regular_gray,{fontSize:18}]}>{translate('vacancies')}</Text>
        <Text style={[textStyles.text_regular,{fontSize:18}]}>{item.vacancies}</Text>
        </View>
        <View>
        <Text style={[textStyles.text_regular_gray,{fontSize:18}]}>{translate('total')}</Text>
        <Text style={[textStyles.text_regular,{fontSize:18}]}>{item.total_amount}</Text>
        </View>
        </View>
        <View style={[{flexDirection:"row", justifyContent:'space-between',paddingHorizontal:20,}]}>
        <View>
        <Text style={[textStyles.text_regular_gray,{fontSize:18}]}>{translate('bank')}</Text>
        <Text style={[textStyles.text_regular,{fontSize:18}]}>{item.bank}</Text>
        </View>
        <View style={[{alignItems:'flex-end'}]}>
        <Text style={[textStyles.text_regular_gray,{fontSize:18}]}>{translate('account_number')}</Text>
        <Text style={[textStyles.text_regular,{fontSize:18}]}>{item.account_number}</Text>
        </View>
        </View>
        <View style={[{alignItems:"center", padding:20}]}>
        <QRCode
        size={scale(200)}
      value={JSON.stringify(item)}
    />
    </View>


        </ViewShot>
})}
    </View>
    <View style={[{padding:20}]}>
    <Button
    label={'share'}
    theme={'primary'}/>
    </View>
    </View>
  )
}

export default SingleInvoice