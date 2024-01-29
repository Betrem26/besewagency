import React, {useContext, useEffect, useState} from 'react';
import {Alert, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {PreferenceContext} from '../../Hooks/useContext/Preference';
import {color, textStyles} from '../../styles/Styles';
import FontAwesome from 'react-native-vector-icons/FontAwesome';

function BurgerSelect({title, data, index, selectedVal, selectedVacancy, filter}) {
  const {translate} = useContext(PreferenceContext);
  const [isDroppped, setIsDropped] = useState([1]);
  const [selected, setSelected] = useState([]);

  const append = output => {
    selectedVal(output);
  };
const toggle=(val)=>{
  if (isDroppped.includes(val)){
  const updated = isDroppped.filter(vacancy => vacancy !== val);
  setIsDropped(updated);
  }else{
setIsDropped([...isDroppped, val]);
  } 
}
  console.log(filter);

  return (
    <View key={index}>
      <View style={[{marginVertical: 2}]}>
        {data &&
          data
            .filter(
              (job, index, self) =>
                filter && filter=='job_catagory'
                  ? self.findIndex((j) => j.job_catagory === job.job_catagory) === index
                  : self.findIndex((j) => j.company_id === job.company_id) === index,
                // self.findIndex(j => j.company_id === job.company_id) === index,
            )
            .map(company => {
              return (
                <View>
                  <TouchableOpacity
                    onPress={() => toggle(company.company_id)}
                    style={styles.row}
                    key={company.company_id} // Add a unique key for each item in the array
                  >
                    <Text style={[textStyles.text_regular, styles.titleText]}>
                      {filter=='job_catagory' ? company.job_catagory : company.company}
                      {/* {company.company} */}
                      {/* {translate(title)} */}
                    </Text>
                    <FontAwesome
                      name={
                        isDroppped.includes(company.company_id)
                          ? 'angle-up'
                          : 'angle-down'
                      }
                      size={24}
                      color="black"
                    />
                  </TouchableOpacity>
                  {isDroppped.includes(company.company_id) ? (
                    <View>
                      {data &&
                        data
                          .filter(data => data.company_id == company.company_id)
                          .map(data => {
                            return (
                              <View style={[styles.row, styles.singleJob]}>
                                <Text
                                  style={[
                                    textStyles.text_regular,
                                    styles.titleText,
                                  ]}>
                                  {data.job_title}
                                </Text>
                                <TouchableOpacity
                                  onPress={() => append(data.id)}>
                                  <FontAwesome
                                    name={
                                      selectedVacancy.includes(data.id)
                                        ? // selected.some(
                                          //   obj =>
                                          //     obj.index === output.index &&
                                          //     obj.jobJndex === output.jobJndex,
                                          // )
                                          'check-square'
                                        : 'square-o'
                                    }
                                    size={24}
                                    color={color.green}
                                  />
                                </TouchableOpacity>
                              </View>
                            );
                          })}
                    </View>
                  ) : null}

                  {/* {isDroppped ? (
          <View>
            {data.map((data, jobJndex) => {
              const output = {index, jobJndex};
              return (
                <View key={jobJndex} style={[styles.row, styles.singleJob]}>
                  <Text style={[textStyles.text_regular, styles.titleText]}>
                    {translate(data.job)}
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      append(output)
                    }>
                    <FontAwesome name={selected.some(obj => obj.index === output.index && obj.jobJndex === output.jobJndex)?"check-square":"square-o"} size={24} color={color.green} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        ) : null} */}
                </View>
              );
            })}
        {/* {data &&
          data.map(company => {
            return (
              <TouchableOpacity
                onPress={() => setIsDropped(!isDroppped)}
                style={styles.row}>
                <Text style={[textStyles.text_regular, styles.titleText]}>
                  {company.company}
                  {translate(title)}
                </Text>
                <FontAwesome
                  name={isDroppped ? 'angle-up' : 'angle-down'}
                  size={24}
                  color="black"
                />
              </TouchableOpacity>
            );
          })} */}

        {/* <TouchableOpacity
          onPress={() => setIsDropped(!isDroppped)}
          style={styles.row}>
          <Text style={[textStyles.text_regular, styles.titleText]}>
            {translate(title)}
          </Text>
          <FontAwesome
            name={isDroppped ? 'angle-up' : 'angle-down'}
            size={24}
            color="black"
          />
        </TouchableOpacity> */}
        {/* {isDroppped ? (
          <View>
            {data.map((data, jobJndex) => {
              const output = {index, jobJndex};
              return (
                <View key={jobJndex} style={[styles.row, styles.singleJob]}>
                  <Text style={[textStyles.text_regular, styles.titleText]}>
                    {translate(data.job)}
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      append(output)
                    }>
                    <FontAwesome name={selected.some(obj => obj.index === output.index && obj.jobJndex === output.jobJndex)?"check-square":"square-o"} size={24} color={color.green} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        ) : null} */}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: {
    backgroundColor: color.light_primary,
    padding: 5,
    paddingHorizontal: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  titleText: {
    textTransform: 'capitalize',
  },
  singleJob: {
    backgroundColor: color.white,
  },
});
export default BurgerSelect;
