module.exports = {
  preset: 'react-native',
  setupFiles: [
    '@react-native-async-storage/async-storage/jest/async-storage-mock',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-.*|@react-native-community)/)',
  ],
  moduleNameMapper: {
    '^@react-native-async-storage/async-storage$':
      '@react-native-async-storage/async-storage/jest/async-storage-mock',
    '^react-native-size-matters$':
      '<rootDir>/__mocks__/react-native-size-matters.js',
    '^react-native-vector-icons/(.*)$':
      '<rootDir>/__mocks__/vectorIconMock.js',
    '\\.(png|jpg|jpeg|gif|svg)$': '<rootDir>/__mocks__/fileMock.js',
  },
};
