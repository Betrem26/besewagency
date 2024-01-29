import React, { useContext, useEffect, useState } from 'react';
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
    StyleSheet,
    Alert,
} from 'react-native';
import { PreferenceContext } from '../../../../Hooks/useContext/Preference';
import TransparentNav from '../../../../components/TopNavigation/TransparentNav/TransparentNav';
import SettingButton from '../../../../components/Button/SettingButton';
import { color } from '../../../../styles/Styles';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons'
import FontAwesome from 'react-native-vector-icons/FontAwesome'





function Invoice({ navigation, route }) {
    const { translate } = useContext(PreferenceContext);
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


    return (
        <View style={[{ flex: 1 }]}>
            <TransparentNav back={true} backLabel={'company_details'} />
            <ScrollView style={[{ backgroundColor: color.white }]}>
                <View style={[{ padding: 20, gap: 10 }]}>
                    {invoiceData && invoiceData.map((inv, index) => {
                        return <TouchableOpacity key={index} onPress={()=>navigation.navigate('single-invoice', {id:inv.inv_id})}style={[{ flexDirection: "row", alignItems: "center", justifyContent: 'space-between', padding: 10, backgroundColor: color.white_primary }]}>
                            <View style={[{ flexDirection: "row", alignItems: "center", gap: 5 }]}>
                                <MaterialIcons
                                    name="receipt-long"
                                    size={24}
                                    color={color.primary}
                                />
                                <Text>invoice {inv.inv_no}</Text>
                            </View>
                            <FontAwesome name="angle-right" size={30} color="black" />
                        </TouchableOpacity>

                    })}


                </View>

            </ScrollView>
        </View>
    );
}
const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    map: {
        width: "100%",
        height: "100%",
    },
});
export default Invoice;
