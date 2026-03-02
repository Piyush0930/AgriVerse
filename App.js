import React, { useContext } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { AuthContext, AuthProvider } from './src/context/AuthContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { ThemeProvider } from './src/context/ThemeContext';

// Screens
import GetStartedScreen from './src/screens/GetStartedScreen';
import LoginScreen from './src/screens/LoginScreen';
import SignupScreen from './src/screens/SignupScreen';
import LanguageSelectionScreen from './src/screens/LanguageSelectionScreen';
import MainTabNavigator from './src/navigation/MainTabNavigator';
import ResultScreen from './src/screens/ResultScreen';
import ScanDetailScreen from './src/screens/ScanDetailScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import CommunityScreen from './src/screens/CommunityScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import WeatherDetailScreen from './src/screens/WeatherDetailScreen';
import UserProfileScreen from './src/screens/UserProfileScreen';
import FollowingScreen from './src/screens/FollowingScreen';
import CropRecommendationScreen from './src/screens/CropRecommendationScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ConversationsScreen from './src/screens/ConversationsScreen';
import ChatScreen from './src/screens/ChatScreen';

const Stack = createStackNavigator();

const AppNav = () => {
  const { userToken, splashLoading } = useContext(AuthContext);

  if (splashLoading) {
    return (
      <></>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {userToken === null ? (
          // Auth Stack
          <>
            <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            <Stack.Screen name="GetStarted" component={GetStartedScreen} />
            <Stack.Screen name="LanguageSelection" component={LanguageSelectionScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        ) : (
          // App Stack
          <>
            <Stack.Screen name="MainTab" component={MainTabNavigator} />
            <Stack.Screen name="Result" component={ResultScreen} />
            <Stack.Screen name="ScanDetail" component={ScanDetailScreen} />
            <Stack.Screen name="History" component={HistoryScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="UserProfile" component={UserProfileScreen} />
            <Stack.Screen name="Community" component={CommunityScreen} />
            <Stack.Screen name="Following" component={FollowingScreen} />
            <Stack.Screen name="WeatherDetail" component={WeatherDetailScreen} />
            <Stack.Screen name="CropRecommendation" component={CropRecommendationScreen} />
            <Stack.Screen name="Conversations" component={ConversationsScreen} />
            <Stack.Screen name="Chat" component={ChatScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <ThemeProvider>
          <StatusBar style="light" />
          <AppNav />
        </ThemeProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}
