import { NavigatorScreenParams } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';

// 1. Parámetros para la pila de Autenticación
export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

// 2. Parámetros para las pestañas principales (Bottom Tab Bar)
export type MainTabParamList = {
  Inicio: undefined;
  Grabar: undefined;
  Clases: undefined;
  Tareas: undefined;
  Calendario: undefined;
};

// 3. Parámetros para la pila raíz del sistema
export type RootStackParamList = {
  AuthStack: NavigatorScreenParams<AuthStackParamList>;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  ClassDetail: { classId: string; title: string };
  Profile: undefined;
  CompanyAdmin: undefined;
};

// Props de navegación helper para ser consumidas directamente en las pantallas (screens)
export type RootStackScreenProps<T extends keyof RootStackParamList> = 
  NativeStackScreenProps<RootStackParamList, T>;

export type AuthStackScreenProps<T extends keyof AuthStackParamList> = 
  NativeStackScreenProps<AuthStackParamList, T>;

export type MainTabScreenProps<T extends keyof MainTabParamList> = 
  BottomTabScreenProps<MainTabParamList, T>;
