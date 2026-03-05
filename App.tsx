import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AppProvider, useAppContext } from './src/context/AppContext'; // Import context hook
import Ionicons from '@expo/vector-icons/Ionicons';

// Screens
import DashboardScreen from './src/screens/DashboardScreen';
import InventoryScreen from './src/screens/InventoryScreen';
import SalesScreen from './src/screens/SalesScreen';
import ExpensesScreen from './src/screens/ExpensesScreen';
import ProfileScreen from './src/screens/ProfileScreen'; // NEW

const Tab = createBottomTabNavigator();

// Create a Header Component that uses the context
const GlobalHeader = () => {
    const { shopName } = useAppContext();
    return (
        <View style={styles.headerContainer}>
            <Text style={styles.shopName}>{shopName}</Text>
        </View>
    );
};

// Main Navigation Component
const MainNavigator = () => {
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['top']}>
            <StatusBar style="dark" />
            
            {/* GLOBAL HEADER */}
            <GlobalHeader />

            <NavigationContainer>
                <Tab.Navigator
                    screenOptions={({ route }) => ({
                        headerShown: false,
                        tabBarIcon: ({ focused, color, size }) => {
                            let iconName: any;
                            if (route.name === 'Dashboard') iconName = focused ? 'grid' : 'grid-outline';
                            else if (route.name === 'Inventory') iconName = focused ? 'cube' : 'cube-outline';
                            else if (route.name === 'Sales') iconName = focused ? 'cart' : 'cart-outline';
                            else if (route.name === 'Expenses') iconName = focused ? 'wallet' : 'wallet-outline';
                            else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';
                            return <Ionicons name={iconName} size={size} color={color} />;
                        },
                        tabBarActiveTintColor: '#2e7d32',
                    })}
                >
                    <Tab.Screen name="Dashboard" component={DashboardScreen} />
                    <Tab.Screen name="Inventory" component={InventoryScreen} />
                    <Tab.Screen name="Sales" component={SalesScreen} />
                    <Tab.Screen name="Expenses" component={ExpensesScreen} />
                    <Tab.Screen name="Profile" component={ProfileScreen} />
                </Tab.Navigator>
            </NavigationContainer>
        </SafeAreaView>
    );
};

export default function App() {
  return (
    <AppProvider>
      <SafeAreaProvider>
         <MainNavigator />
      </SafeAreaProvider>
    </AppProvider>
  );
}

const styles = StyleSheet.create({
    headerContainer: { padding: 15, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', alignItems: 'center' },
    shopName: { fontSize: 20, fontWeight: 'bold', color: '#2e7d32', textTransform: 'uppercase', letterSpacing: 1 }
});