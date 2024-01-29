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

import MapView, { Marker,PROVIDER_GOOGLE } from "react-native-maps";
import TransparentNav from '../TopNavigation/TransparentNav/TransparentNav';


function Map({navigation, route}) {
    const width=Dimensions.get('window').width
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
    const selectedCompany=route?.params?.item
    // console.log(route.params.item)
    const [currentLocation, setCurrentLocation] = useState(null);
    const [initialRegion, setInitialRegion] = useState(null);
  
    useEffect(() => {
      const getLocation = async () => {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          console.log("Permission to access location was denied");
          return;
        }
  
        let location = await Location.getCurrentPositionAsync({});
        setCurrentLocation(location.coords);
  
        setInitialRegion({
            latitude: 10,
          longitude: 15,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        //   latitude: location.coords.latitude,
        //   longitude: location.coords.longitude,
        //   latitudeDelta: 0.005,
        //   longitudeDelta: 0.005,
        });
      };
  
      getLocation();
    }, []);
  return (
    <View style={{flex:1}}>
        <TransparentNav
        back={true}
        backLabel={'map'}/>
              <MapView style={[styles.map,{flex:1}]} initialRegion={initialRegion} provider={PROVIDER_GOOGLE}  region={{
         latitude: 37.78825,
         longitude: -122.4324,
         latitudeDelta: 0.015,
         longitudeDelta: 0.0121,
       }}>
          {currentLocation && (
            <Marker
              coordinate={{
                latitude: currentLocation.latitude,
                longitude: currentLocation.longitude,
              }}
              title="Your Location"
            />
          )}
        </MapView>


    </View>
  )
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
export default Map