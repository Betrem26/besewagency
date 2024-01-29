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
const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;
// import { IndexPath, Layout, Select, SelectItem ,Radio, RadioGroup,Toggle} from '@ui-kitten/components';
import Input from '../../../components/Input/Input';
import { useNavigation } from '@react-navigation/native';
import { Calendar } from 'react-native-ethiopian-calendar';
import TransparentNav from '../../../components/TopNavigation/TransparentNav/TransparentNav';
import Feather from 'react-native-vector-icons/Feather';

import Ionicons from 'react-native-vector-icons/Ionicons';

import Entypo from 'react-native-vector-icons/Entypo';
import AntDesign from 'react-native-vector-icons/AntDesign';

import { color, textStyles } from '../../../styles/Styles';
import { scale } from 'react-native-size-matters';
import SearchBar from '../../../components/search/SearchBar';
import TopFilterMenu from '../../../components/Menu/TopFilterMenu';
import JobCard from '../../../components/Cards/JobCard';
import { PreferenceContext } from '../../../Hooks/useContext/Preference';
import BottomModal from '../../../components/modal/BottomModal';
import CustomDropDown from '../../../components/Input/CustomDropDown';
import FilterInput from '../../../components/Input/FilterInput';
import CustomTextInput from '../../../components/Input/CustomTextInput';
import Button from '../../../components/Button/Button';
import CompanyCard from '../../../components/Cards/Companies/CompanyCard';
import FastImage from '../../../components/image/FastImage';
// import CompanyCard from '../../../components/Cards/Companies/CompanyCard';
// import * as Location from "expo-location";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";




function Commision({ navigation, route }) {
    const { translate } = useContext(PreferenceContext);
    const [filter, setFilter] = useState('add_jobs');
    const width = Dimensions.get('window').width
    const companies = [
        {
            id: 1,
            company_id: 1,
            address: 'yeka, addis ababa',
            status: 'paid',
            vacancies: '10',
            image: 'https://static.flight-report.com/media/compagnie/ET_150px.png',
            company: 'ethiopian airlines',
        },
        {
            id: 2,
            company_id: 2,
            address: 'bole, addis ababa',
            status: 'pending payment',
            vacancies: '15',
            image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSIUE5GgrqSQV0DrxDKXSxX_6yMXmAs2hl_NCJjb2QvSA&s',
            company: 'gift real estate',
        },
        {
            id: 3,
            company_id: 1,
            address: 'yeka, addis ababa',
            status: 'paid',
            vacancies: '10',
            image: 'https://static.flight-report.com/media/compagnie/ET_150px.png',
            company: 'ethiopian airlines',
        },
    ];
    const selectedCompany = route?.params?.item
    const vacancyData = [{
        vacancy_id: 1,
        jobTitle: "customer service",
        applicats_needed: 10
    }, {
        vacancy_id: 2,
        jobTitle: "duty free sales",
        applicats_needed: 7
    }, {
        vacancy_id: 2,
        jobTitle: "branch manager",
        applicats_needed: 8
    }]

    return (
        <View style={[{ flex: 1 }]}>
            <TransparentNav back={true} backLabel={'company_details'} />
            <ScrollView style={[{ backgroundColor: color.white }]}>
                <View style={[
                    { backgroundColor: color.white_primary, padding: 5, fontSize: 20, paddingHorizontal: 20, textTransform: "capitalize", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
                ]}>
                    <Text
                        style={[
                            textStyles.text_regular,
                            { fontSize: scale(18), textTransform: "capitalize" },
                        ]}>
                        {translate('select_jobs')}
                    </Text>
                    <Text
                        style={[
                            textStyles.text_regular,
                            { textTransform: "capitalize" },
                        ]}>
                        {translate('total')} 25
                    </Text>

                </View>
                {vacancyData && vacancyData.map((item, index) => {
                    return <TouchableOpacity key={index} style={[{ padding: 5, fontSize: 20, paddingHorizontal: 20, textTransform: "capitalize", flexDirection: "row", alignItems: "center", justifyContent: 'space-between' }]}>
                        <View style={[{ flexDirection: "row", alignItems: "center", gap: 10 }]}>
                            <Feather name="square" size={24} color="black" />
                            <Text
                                style={[
                                    textStyles.text_regular,
                                    { textTransform: "capitalize" },
                                ]}>
                                {item.jobTitle}
                            </Text>
                        </View>
                        <Text
                            style={[
                                textStyles.text_regular,
                                { textTransform: "capitalize" },
                            ]}>
                            {item.applicats_needed} {translate('vacancies')}
                        </Text>

                    </TouchableOpacity>

                })}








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
export default Commision;
