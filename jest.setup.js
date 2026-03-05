// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock Expo Vector Icons SAFELY (No react-native imports!)
// We just return a dummy empty function so React Testing Library renders nothing, which is perfect for UI tests.
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

// Mock Expo Font
jest.mock('expo-font', () => ({
  isLoaded: jest.fn().mockReturnValue(true),
  loadAsync: jest.fn().mockResolvedValue(),
}));

// Mock Expo File System
jest.mock('expo-file-system', () => ({
  documentDirectory: 'file://mock/directory/',
  cacheDirectory: 'file://mock/cache/',
  writeAsStringAsync: jest.fn(),
  readAsStringAsync: jest.fn(),
  getInfoAsync: jest.fn(() => Promise.resolve({ exists: true })),
}));

// Mock Expo Sharing
jest.mock('expo-sharing', () => ({
  shareAsync: jest.fn(),
}));

// Mock Expo Document Picker
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(),
}));

// Mock Expo SQLite
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn().mockResolvedValue({
    execAsync: jest.fn(),
    runAsync: jest.fn(),
    getAllAsync: jest.fn().mockResolvedValue([]),
    getFirstAsync: jest.fn().mockResolvedValue(null),
    closeAsync: jest.fn(),
  }),
}));