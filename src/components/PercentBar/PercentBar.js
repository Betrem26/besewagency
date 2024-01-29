import React from 'react'
import { View } from 'react-native';

function PercentBar({data}) {
    function sumAmountValues(data) {
      const sum = data?.reduce((total, item) => total + item.amount, 0);
      return sum;
    }
    const percent=(amount)=>{
        result = amount/sumAmountValues(data) * 100;
        return result.toFixed(2)+'%';
    }
  
    
  return (
    <View>
      <View style={[{flexDirection:'row', paddingVertical:5}]}>
        {data &&
          data.map((item,index) => {
            return (
              <View
                style={[
                  {
                    backgroundColor: item.color,
                    width: percent(item.amount),
                    height: 10,
                    borderTopLeftRadius: index == 0 ? 5 : 0,
                    borderBottomLeftRadius: index == 0 ? 5 : 0,
                    borderTopRightRadius: index == data.length - 1 ? 5 : 0,
                    borderBottomRightRadius: index == data.length - 1 ? 5 : 0,
                  },
                ]}
                key={index}></View>
            );
          })}
      </View>
    </View>
  );
}

export default PercentBar