import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { RootStackParamList, AuthStackParamList, MainTabParamList } from './types';

import { SplashScreen } from '../screens/SplashScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { CompanyHomeScreen } from '../screens/CompanyHomeScreen';
import { RecorderScreen } from '../screens/RecorderScreen';
import { ClassesScreen } from '../screens/ClassesScreen';
import { ClassDetailScreen } from '../screens/ClassDetailScreen';
import { TasksScreen } from '../screens/TasksScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { CompanyAdminScreen } from '../screens/CompanyAdminScreen';
import { PrivacyConsentScreen, checkPrivacyAccepted } from '../screens/PrivacyConsentScreen';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const AuthNavigator = () => {
  const { colors } = useTheme();
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Register" component={RegisterScreen} />
    </AuthStack.Navigator>
  );
};

const MainTabNavigator = () => {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ focused, color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';
          if (route.name === 'Inicio') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Grabar') iconName = focused ? 'mic' : 'mic-outline';
          else if (route.name === 'Clases') iconName = focused ? 'musical-notes' : 'musical-notes-outline';
          else if (route.name === 'Tareas') iconName = focused ? 'checkbox' : 'checkbox-outline';
          else if (route.name === 'Calendario') iconName = focused ? 'calendar' : 'calendar-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      })}
    >
      <Tab.Screen name="Inicio" component={HomeScreen} />
      <Tab.Screen name="Grabar" component={RecorderScreen} />
      <Tab.Screen name="Clases" component={ClassesScreen} />
      <Tab.Screen name="Tareas" component={TasksScreen} />
      <Tab.Screen name="Calendario" component={CalendarScreen} />
    </Tab.Navigator>
  );
};

const CompanyTabNavigator = () => {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ focused, color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'business-outline';
          if (route.name === 'Inicio') iconName = focused ? 'business' : 'business-outline';
          else if (route.name === 'Grabar') iconName = focused ? 'mic' : 'mic-outline';
          else if (route.name === 'Clases') iconName = focused ? 'briefcase' : 'briefcase-outline';
          else if (route.name === 'Tareas') iconName = focused ? 'checkbox' : 'checkbox-outline';
          else if (route.name === 'Calendario') iconName = focused ? 'calendar' : 'calendar-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      })}
    >
      <Tab.Screen name="Inicio" component={CompanyHomeScreen} options={{ tabBarLabel: 'Inicio Corp.' }} />
      <Tab.Screen name="Grabar" component={RecorderScreen} options={{ tabBarLabel: 'Grabar' }} />
      <Tab.Screen name="Clases" component={ClassesScreen} options={{ tabBarLabel: 'Reuniones' }} />
      <Tab.Screen name="Tareas" component={TasksScreen} options={{ tabBarLabel: 'Compromisos' }} />
      <Tab.Screen name="Calendario" component={CalendarScreen} options={{ tabBarLabel: 'Calendario' }} />
    </Tab.Navigator>
  );
};

const LoadingScreen = () => {
  const { colors } = useTheme();
  return (
    <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.accent} />
    </View>
  );
};

export const AppNavigator = () => {
  const { userToken, userRole, userData, isLoading } = useAuth();
  const { colors, isDark } = useTheme();
  const [showSplash, setShowSplash] = useState(true);
  const [privacyAccepted, setPrivacyAccepted] = useState<boolean | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (showSplash) return;

    if (!userToken) {
      setPrivacyAccepted(null);
      return;
    }

    if (userData?.id) {
      setPrivacyAccepted(null);
      checkPrivacyAccepted(userData.id).then(setPrivacyAccepted);
    }
  }, [showSplash, userToken, userData?.id]);

  if (showSplash) return <SplashScreen />;
  if (isLoading) return <LoadingScreen />;

  if (!userToken) {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <NavigationContainer>
          <RootStack.Navigator
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <RootStack.Screen name="AuthStack" component={AuthNavigator} />
          </RootStack.Navigator>
        </NavigationContainer>
      </>
    );
  }

  if (privacyAccepted === false && userData?.id) {
    return <PrivacyConsentScreen userId={userData.id} onAccepted={() => setPrivacyAccepted(true)} />;
  }

  if (privacyAccepted === null) {
    return <LoadingScreen />;
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <NavigationContainer>
        <RootStack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <RootStack.Screen
            name="MainTabs"
            component={userRole === 'company' ? CompanyTabNavigator : MainTabNavigator}
          />
          <RootStack.Screen
            name="ClassDetail"
            component={ClassDetailScreen}
            options={{
              headerShown: true,
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.text,
              headerTitleStyle: { fontWeight: 'bold' },
              headerShadowVisible: false,
            }}
          />
          <RootStack.Screen name="Profile" component={ProfileScreen} />
          <RootStack.Screen
            name="CompanyAdmin"
            component={CompanyAdminScreen}
            options={{
              headerShown: true,
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.text,
              headerTitleStyle: { fontWeight: 'bold' },
              headerShadowVisible: false,
            }}
          />
        </RootStack.Navigator>
      </NavigationContainer>
    </>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
