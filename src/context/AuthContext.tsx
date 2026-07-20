import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, AuthState } from '../types';
import { authService, setAuthErrorHandler } from '../services/api';
import {
  signOut as fbSignOut,
  auth as firebaseAuth,
} from '../services/firebase';

interface AuthContextType extends AuthState {
  userRole: 'student' | 'company' | null;
  login: (email: string, password: string, role: 'student' | 'company') => Promise<void>;
  register: (name: string, email: string, password: string, role: 'student' | 'company') => Promise<void>;
  loginWithSocial: (provider: 'google' | 'facebook', idToken: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  token: '@classnote_token',
  user: '@classnote_user',
  role: '@classnote_role',
} as const;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [userToken, setUserToken] = useState<string | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<'student' | 'company' | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearLocalSession = useCallback(async () => {
    try {
      await AsyncStorage.multiRemove([STORAGE_KEYS.token, STORAGE_KEYS.user, STORAGE_KEYS.role]);
    } catch {}
    setUserToken(null);
    setUserData(null);
    setUserRole(null);
  }, []);

  useEffect(() => {
    setAuthErrorHandler(clearLocalSession);
  }, [clearLocalSession]);

  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const [token, userJSON, role] = await AsyncStorage.multiGet([
          STORAGE_KEYS.token,
          STORAGE_KEYS.user,
          STORAGE_KEYS.role,
        ]);

        const tokenVal = token[1];
        const userVal = userJSON[1];
        const roleVal = role[1];

        if (tokenVal && userVal) {
          setUserToken(tokenVal);
          setUserData(JSON.parse(userVal));
          setUserRole((roleVal as 'student' | 'company') || 'student');
        }
      } catch (e) {
        console.error('Error al restaurar sesión:', e);
        await clearLocalSession();
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapAsync();
  }, [clearLocalSession]);

  const login = async (email: string, password: string, role: 'student' | 'company') => {
    const data = await authService.login(email, password);

    await AsyncStorage.setItem(STORAGE_KEYS.token, data.token);
    await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
    await AsyncStorage.setItem(STORAGE_KEYS.role, role);

    setUserToken(data.token);
    setUserData(data.user);
    setUserRole(role);
  };

  const register = async (name: string, email: string, password: string, role: 'student' | 'company' = 'student') => {
    const data = await authService.register(name, email, password, role);

    if (data.token) {
      await AsyncStorage.setItem(STORAGE_KEYS.token, data.token);
      await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
      await AsyncStorage.setItem(STORAGE_KEYS.role, (data.user.role as 'student' | 'company') || role);

      setUserToken(data.token);
      setUserData(data.user);
      setUserRole((data.user.role as 'student' | 'company') || role);
    }
  };

  const loginWithSocial = async (provider: 'google' | 'facebook', idToken: string) => {
    const data = await authService.loginWithFirebase(idToken, provider);

    await AsyncStorage.setItem(STORAGE_KEYS.token, data.token);
    await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
    await AsyncStorage.setItem(STORAGE_KEYS.role, 'student');

    setUserToken(data.token);
    setUserData(data.user);
    setUserRole('student');
  };

  const logout = async () => {
    try {
      await fbSignOut(firebaseAuth);
    } catch {
      // Firebase sign-out may fail if not configured — proceed with local cleanup
    }

    await clearLocalSession();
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
