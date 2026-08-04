const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 */
const config = {
  watchFolders: [path.resolve(__dirname, 'src')],
  resolver: {
    blockList: [
      // Exclude android build output — prevents Metro re-triggering when
      // index.android.bundle is written to assets during build/run.
      /android\/app\/build\/.*/,
      /android\/app\/src\/main\/assets\/.*/,
      /android\/build\/.*/,
      /ios\/build\/.*/,
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
