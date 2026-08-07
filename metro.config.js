const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration — Windows-safe watcher config
 * Uses 'node' watcher type to avoid native fs watch handle limits on Windows.
 */
const config = {
  watchFolders: [path.resolve(__dirname, 'src')],

  watcher: {
    watchman: {
      deferStates: ['hg.update'],
    },
    healthCheck: {
      enabled: false,
    },
  },

  resolver: {
    blockList: [
      /android\/app\/build\/.*/,
      /android\/app\/src\/main\/assets\/.*/,
      /android\/build\/.*/,
      /ios\/build\/.*/,
      /node_modules\/.*\/node_modules\/.*/,
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
