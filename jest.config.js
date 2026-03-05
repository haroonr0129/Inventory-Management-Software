module.exports = {
  // 1. Change preset to jest-expo
  preset: 'jest-expo', 
  setupFiles: ['<rootDir>/jest.setup.js'],
  setupFilesAfterEnv: ['@testing-library/jest-native/extend-expect'],
  // 2. Add expo-modules-core and expo-sqlite to the ignore patterns so Jest knows to transform them
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|expo-modules-core|expo-sqlite)'
  ],
  clearMocks: true,
};