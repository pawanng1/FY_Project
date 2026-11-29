const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const existingBlockList = Array.isArray(config.resolver.blockList)
  ? config.resolver.blockList
  : (config.resolver.blockList ? [config.resolver.blockList] : []);

// Tell Metro Bundler to completely ignore the admin website folder across both Windows and POSIX paths
config.resolver.blockList = [
  ...existingBlockList,
  /Areavoice admin[/\\]/
];

module.exports = config;
