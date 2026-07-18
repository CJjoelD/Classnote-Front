import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, AuthState } from '../types';
import { authService } from '../services/api';
import { 
  signInWithEmailAndPassword as fbSignIn,
  createUserWithEmailAndPassword as fbSignUp,
  auth as firebaseAuth,
  signOut as fbSignOut
} from '../services/firebase';

interface AuthContextType extends AuthState {
  userRole: 'student' | 'company' | null;
  login: (email: string, password: string, role: 'student' | 'company') => Promise<void>;
  register: (name: string, email: string, password: string, role: 'student' | 'company') => Promise<void>;
  loginWithSocial: (provider: 'google' | 'facebook', idToken: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userToken, setUserToken] = useState<string | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<'student' | 'company' | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Recuperar sesión persistente de AsyncStorage al iniciar
  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const token = await AsyncStorage.getItem('@classnote_token');
        const userJSON = await AsyncStorage.getItem('@classnote_user');
        const role = await AsyncStorage.getItem('@classnote_role');
        
        if (token && userJSON) {
          setUserToken(token);
          setUserData(JSON.parse(userJSON));
          setUserRole((role as 'student' | 'company') || 'student');
        }
      } catch (e) {
        console.error('Error al restaurar sesión desde AsyncStorage:', e);
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapAsync();
  }, []);

  // Login con email y contraseña (combina Firebase Auth y el Backend local)
  const login = async (email: string, password: string, role: 'student' | 'company') => {
    setIsLoading(true);

    try {
      // Autenticar en tu Backend local para obtener el JWT personalizado
      const data = await authService.login(email, password);
      
      // 3. Guardar sesión de forma persistente
      await AsyncStorage.setItem('@classnote_token', data.token);
      await AsyncStorage.setItem('@classnote_user', JSON.stringify(data.user));
      await AsyncStorage.setItem('@classnote_role', role);
      
      setUserToken(data.token);
      setUserData(data.user);
      setUserRole(role);
    } catch (error: any) {
      console.error('Error en el login:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Registro de nuevo usuario (combina Firebase Auth y el Backend local)
  const register = async (name: string, email: string, password: string, role: 'student' | 'company' = 'student') => {
    setIsLoading(true);
    try {
      // Registrar en tu Backend local con base de datos PostgreSQL
      const data = await authService.register(name, email, password, role);
      
      // 3. Guardar sesión
      await AsyncStorage.setItem('@classnote_token', data.token);
      await AsyncStorage.setItem('@classnote_user', JSON.stringify(data.user));
      await AsyncStorage.setItem('@classnote_role', data.user.role || role);
      
      setUserToken(data.token);
      setUserData(data.user);
      setUserRole((data.user.role as 'student' | 'company') || role);
    } catch (error: any) {
      console.error('Error en el registro:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Autenticación de Firebase Social (Google / Facebook) intercambiado por JWT local
  const loginWithSocial = async (provider: 'google' | 'facebook', idToken: string) => {
    setIsLoading(true);
    try {
      // Intercambiar token de red social en backend por JWT local
      const data = await authService.loginWithFirebase(idToken, provider);
      
      await AsyncStorage.setItem('@classnote_token', data.token);
      await AsyncStorage.setItem('@classnote_user', JSON.stringify(data.user));
      await AsyncStorage.setItem('@classnote_role', 'student');
      
      setUserToken(data.token);
      setUserData(data.user);
      setUserRole('student');
    } catch (error) {
      console.error(`Error en login social con ${provider}:`, error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Cerrar sesión limpiando el almacenamiento y estado local
  const logout = async () => {
    setIsLoading(true);
    try {
      // 1. Cerrar sesión en Firebase
      await fbSignOut(firebaseAuth);
      
      // 2. Limpiar AsyncStorage
      await AsyncStorage.removeItem('@classnote_token');
      await AsyncStorage.removeItem('@classnote_user');
      await AsyncStorage.removeItem('@classnote_role');
      
      setUserToken(null);
      setUserData(null);
      setUserRole(null);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        userToken,
        userData,
        userRole,
        isLoading,
        login,
        register,
        loginWithSocial,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
};
