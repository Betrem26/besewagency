import React, { useContext, useState } from 'react'
import { Image, Text, TouchableOpacity, View } from 'react-native'
import { color, textStyles } from '../../styles/Styles'
import { PreferenceContext } from '../../Hooks/useContext/Preference'
import { launchImageLibrary,launchCamera } from 'react-native-image-picker';

function FileUpload({label, placeholder, labelColor,setImage, error}) {
  const {translate} = useContext(PreferenceContext);
  const [imgUri, setImgUri] = useState('')
  const options = {
    title: 'Select Image',
    type: 'library',
    options: {
      selectionLimit: 1,
      mediaType: 'photo',
      includeBase64: true,
    },
  }

  const handleSelectImage = async () => {
    const { Alert } = require('react-native');
    Alert.alert(
      'Upload Image',
      'Select image source:',
      [
        {
          text: '📷 Take Photo (Camera)',
          onPress: async () => {
            try {
              const open = await launchCamera({
                mediaType: 'photo',
                quality: 0.8,
                includeBase64: true,
              });
              if (open?.assets?.[0]) {
                setImgUri(open.assets[0].uri);
                setImage(open.assets[0].uri);
              }
            } catch (e) {
              console.log(e);
            }
          },
        },
        {
          text: '🖼️ Choose from Gallery',
          onPress: async () => {
            try {
              const open = await launchImageLibrary(options);
              if (open?.assets?.[0]) {
                setImgUri(open.assets[0].uri);
                setImage(open.assets[0].uri);
              }
            } catch (e) {
              console.log(e);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <View style={[{paddingBottom: 10}]}>
      {label ? (
        <Text
          style={[
            textStyles.text_regular_gray,
            {paddingLeft: 5, textTransform: 'capitalize', color:labelColor?labelColor:color.textGray},
          ]}>
          {label}
        </Text>
      ) : null}
      <TouchableOpacity onPress={()=>handleSelectImage()}
        style={[
          {
            borderWidth: 1.5,
            flexDirection: 'row',
            justifyContent: 'space-between',
            borderRadius: 10,
            alignItems: 'center',
            padding: 5,
            borderColor:error?color.red: color.outline,
          },
        ]}>
        {imgUri==''?<Text style={[textStyles.text_regular_gray]}>
          {placeholder ? translate(placeholder) : translate('upload_photo')}
        </Text>:
        <Image
              source={{ uri: imgUri ? imgUri :  "https://media.istockphoto.com/id/871752462/vector/default-gray-placeholder-man.jpg?s=612x612&w=0&k=20&c=4aUt99MQYO4dyo-rPImH2kszYe1EcuROC6f2iMQmn8o=" }}
              style={{
                height: 131,
                width: 131,
                borderWidth: 1,
                marginVertical: 15,
              }}
            />}

        <Text
          style={[
            textStyles.text_regular,
            {
              backgroundColor: color.outline,
              textTransform: 'capitalize',
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 10,
            },
          ]}>
            {imgUri==''?translate('upload'):translate('change')}
          {/* {translate('upload')} */}
        </Text>
        
      </TouchableOpacity>
      {error?<Text style={[textStyles.text_regular,{color:color.red, paddingLeft:10}]}>{translate(error)}</Text>:null}
    </View>
  );
}

export default FileUpload