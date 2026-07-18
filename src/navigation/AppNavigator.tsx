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

// Importar pantallas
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

const RootStack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// Pila de navegación para usuarios no autenticados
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

// Barra de pestañas inferior de Estudiante (Spotify bottom tab bar style)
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
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';

          if (route.name === 'Inicio') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Grabar') {
            iconName = focused ? 'mic' : 'mic-outline';
          } else if (route.name === 'Clases') {
            iconName = focused ? 'musical-notes' : 'musical-notes-outline';
          } else if (route.name === 'Tareas') {
            iconName = focused ? 'checkbox' : 'checkbox-outline';
          } else if (route.name === 'Calendario') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          }

          return <Ionicons name={iconName} size={22} color={color} />;
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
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

// Barra de pestañas inferior de Empresa (Clases/Minutas Administrativas)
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
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'business-outline';

          if (route.name === 'Inicio') {
            iconName = focused ? 'business' : 'business-outline';
          } else if (route.name === 'Grabar') {
            iconName = focused ? 'mic' : 'mic-outline';
          } else if (route.name === 'Clases') {
            iconName = focused ? 'briefcase' : 'briefcase-outline';
          } else if (route.name === 'Tareas') {
            iconName = focused ? 'checkbox' : 'checkbox-outline';
          } else if (route.name === 'Calendario') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          }

          return <Ionicons name={iconName} size={22} color={color} />;
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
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

export const AppNavigator = () => {
  const { userToken, userRole, isLoading } = useAuth();
  const { colors, isDark } = useTheme();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2500); // 2.5 seconds splash screen
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.body.style.backgroundColor = colors.background;
      document.documentElement.style.backgroundColor = colors.background;
      const rootEl = document.getElementById('root');
      if (rootEl) {
        rootEl.style.backgroundColor = colors.background;
      }
    }
  }, [colors.background]);

  if (showSplash) {
    return <SplashScreen />;
  }

  // Pantalla de carga al bootear o recuperar la sesión
  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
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
          {userToken === null ? (
            // Flujo de login
            <RootStack.Screen name="AuthStack" component={AuthNavigator} />
          ) : (
            // Flujo de aplicación autenticada
            <>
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
            </>
          )}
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
