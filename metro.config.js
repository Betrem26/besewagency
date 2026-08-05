const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * Fix: "Failed to start watch mode" on Windows — caused by too many files
 * being watched. Restrict watchFolders to src only and block all build outputs.
 */
const config = {
  // Only watch src — prevents Metro from watching node_modules changes
  watchFolders: [path.resolve(__dirname, 'src')],

  watcher: {
    // Use the poll-based watcher as fallback when native fs events fail on Windows
    additionalExts: ['cjs', 'mjs'],
    watchman: {
      deferStates: ['hg.update'],
    },
    // Increase health check timeout for slow Windows file systems
    healthCheck: {
      enabled: true,
      interval: 30000,
      timeout: 10000,
      filePrefix: '.metro-health-check',
    },
  },

  resolver: {
    blockList: [
      // Exclude android build output
      /android\/app\/build\/.*/,
      /android\/app\/src\/main\/assets\/.*/,
      /android\/build\/.*/,
      /ios\/build\/.*/,
      // Exclude nested node_modules inside packages
      /node_modules\/.*\/node_modules\/.*/,
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
