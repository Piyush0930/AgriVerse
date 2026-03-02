import React, { useContext } from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import HomeScreen from '../screens/HomeScreen';
import ScanScreen from '../screens/ScanScreen';
import MarketScreen from '../screens/MarketScreen';
import InsightsScreen from '../screens/InsightsScreen';
import UserProfileScreen from '../screens/UserProfileScreen';
import { ThemeContext } from '../context/ThemeContext';

const Tab = createBottomTabNavigator();

const MainTabNavigator = () => {
    const { theme } = useContext(ThemeContext);
    const currentTheme = theme;
    const navigation = useNavigation();

    // Custom Floating Scan Button Component
    const CustomScanButton = ({ onPress }) => (
        <TouchableOpacity
            style={{
                top: -18,
                justifyContent: 'center',
                alignItems: 'center',
                ...styles.professionalShadow
            }}
            onPress={onPress}
        >
            <View style={{
                width: 68,
                height: 68,
                borderRadius: 34,
                backgroundColor: currentTheme.colors.primary,
                justifyContent: 'center',
                alignItems: 'center',
            }}>
                {/* Simple Scanning + Leaf Shadow Logo */}
                <View style={{ width: 44, height: 44, justifyContent: 'center', alignItems: 'center' }}>
                    <Ionicons name="scan-outline" size={40} color="#FFF" />
                    <View style={{ position: 'absolute' }}>
                        <Ionicons name="leaf" size={20} color="rgba(0,0,0,0.3)" style={{ position: 'absolute', top: 1, left: 1 }} />
                        <Ionicons name="leaf" size={20} color="#FFF" />
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );

    const CustomTabBar = (props) => {
        const { state } = props;
        const currentRoute = state.routes[state.index].name;

        return (
            <View style={{ backgroundColor: 'transparent' }} pointerEvents="box-none">
                {currentRoute !== 'Profile' && currentRoute !== 'Home' && currentRoute !== 'Community' && (
                    <TouchableOpacity
                        style={{
                            position: 'absolute',
                            bottom: 85, // carefully placed above TabBar
                            right: 20,
                            width: 56,
                            height: 56,
                            borderRadius: 28,
                            backgroundColor: currentTheme.colors.primary,
                            justifyContent: 'center',
                            alignItems: 'center',
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.3,
                            shadowRadius: 5,
                            elevation: 6,
                            zIndex: 1000,
                        }}
                        onPress={() => navigation.navigate('CropRecommendation')}
                    >
                        <Ionicons name="leaf" size={28} color="#FFF" />
                    </TouchableOpacity>
                )}
                <BottomTabBar {...props} />
            </View>
        );
    };

    return (
        <View style={{ flex: 1 }}>
            <Tab.Navigator
                tabBar={(props) => <CustomTabBar {...props} />}
                screenOptions={{
                    headerShown: false,
                    tabBarShowLabel: true,
                    tabBarStyle: {
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        elevation: 0,
                        backgroundColor: currentTheme.colors.card,
                        borderTopWidth: 0,
                        height: 70,
                        paddingBottom: 10,
                        ...styles.shadow
                    },
                    tabBarActiveTintColor: currentTheme.colors.primary,
                    tabBarInactiveTintColor: currentTheme.colors.textSecondary,
                    tabBarLabelStyle: { fontSize: 10, fontWeight: 'bold', marginBottom: 5 }
                }}
            >
                {/* 1. Home */}
                <Tab.Screen
                    name="Home"
                    component={HomeScreen}
                    options={{
                        tabBarIcon: ({ focused, color }) => (
                            <Ionicons name={focused ? 'home' : 'home-outline'} size={24} color={color} />
                        ),
                        tabBarLabel: "Home"
                    }}
                />

                {/* 2. Market (Was Scan) */}
                <Tab.Screen
                    name="Market"
                    component={MarketScreen}
                    options={{
                        tabBarIcon: ({ focused, color }) => (
                            <Ionicons name={focused ? 'cart' : 'cart-outline'} size={24} color={color} />
                        ),
                        tabBarLabel: "Market"
                    }}
                />

                {/* 3. Scan (Middle Floating) */}
                <Tab.Screen
                    name="Scan"
                    component={ScanScreen}
                    options={{
                        tabBarIcon: ({ focused }) => (
                            <Ionicons name="search-outline" size={30} color="#FFF" />
                        ),
                        tabBarButton: (props) => (
                            <CustomScanButton {...props} />
                        ),
                        tabBarLabel: () => null
                    }}
                />

                {/* 4. Insights */}
                <Tab.Screen
                    name="Insights"
                    component={InsightsScreen}
                    options={{
                        tabBarIcon: ({ focused, color }) => (
                            <Ionicons name={focused ? 'bulb' : 'bulb-outline'} size={24} color={color} />
                        ),
                        tabBarLabel: "Insights"
                    }}
                />

                {/* 5. Profile */}
                <Tab.Screen
                    name="Profile"
                    component={UserProfileScreen}
                    options={{
                        tabBarIcon: ({ focused, color }) => (
                            <Ionicons name={focused ? 'person' : 'person-outline'} size={24} color={color} />
                        ),
                        tabBarLabel: "Profile"
                    }}
                />

            </Tab.Navigator>
        </View>
    );
};

const styles = StyleSheet.create({
    shadow: {
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 5,
        },
        shadowOpacity: 0.15,
        shadowRadius: 3.5,
        elevation: 5,
    },
    professionalShadow: {
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 6,
        },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 8,
    }
});

export default MainTabNavigator;
