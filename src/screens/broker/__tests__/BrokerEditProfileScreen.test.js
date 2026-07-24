jest.mock('react-native-localize', () => ({
  findBestAvailableLanguage: () => ({languageTag: 'en', isRTL: false}),
  getLocales: () => [{languageCode: 'en', countryCode: 'US'}],
  getNumberFormatSettings: () => ({decimalSeparator: '.', groupingSeparator: ','}),
  getCalendar: () => 'gregorian',
  getCountry: () => 'US',
  getTemperatureUnit: () => 'celsius',
  getTimeZone: () => 'UTC',
  uses24HourClock: () => true,
  usesMetricSystem: () => true,
}));

import BrokerEditProfileScreen from '../BrokerEditProfileScreen';

describe('BrokerEditProfileScreen', () => {
  it('exports a valid screen component', () => {
    expect(typeof BrokerEditProfileScreen).toBe('function');
  });
});
