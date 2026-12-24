const path = require('node:path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
// The app and the site share chord formatting, transposition and TXT import.
config.watchFolders = [...config.watchFolders, path.resolve(__dirname, '../lib')]

module.exports = config
