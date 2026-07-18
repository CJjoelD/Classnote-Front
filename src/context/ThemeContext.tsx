import React, { createContext, useState, useEffect, useContext } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  background: string;
  surface: string;
  card: string;
  text: string;
  textMuted: string;
  border: string;
  borderCard: string;
  accent: string;
  accentHover: string;
  textAccent: string;
  error: string;
  errorBg: string;
  successBg: string;
  processingBg: string;
  processingText: string;
  pendingBg: string;
  pendingText: string;
}

export const darkColors: ThemeColors = {
  background: '#121212', // Dark background
  surface: '#181818',    // Muted surface background
  card: '#282828',       // Card background
  text: '#FFFFFF',       // Primary text
  textMuted: '#A7A7A7',  // Muted gray text
  border: '#282828',
  borderCard: '#3E3E3E',
  accent: '#1DB954',     // Green accent
  accentHover: '#1ED760',
  textAccent: '#121212', // Contrast text for green elements
  error: '#FF3333',
  errorBg: 'rgba(255, 51, 51, 0.15)',
  successBg: 'rgba(29, 185, 84, 0.15)',
  processingBg: 'rgba(61, 90, 254, 0.15)',
  processingText: '#3D5AFE',
  pendingBg: 'rgba(255, 160, 0, 0.15)',
  pendingText: '#FFA000',
};

export const lightColors: ThemeColors = {
  background: '#F8F9FA', // Very light gray/white background
  surface: '#FFFFFF',    // White surface
  card: '#FFFFFF',       // White card background
  text: '#121212',       // Dark charcoal text
  textMuted: '#6C757D',  // Muted gray text
  border: '#E9ECEF',     // Light gray border
  borderCard: '#DEE2E6', // Border for cards
  accent: '#1DB954',     // Brand green accent remains
  accentHover: '#1ED760',
  textAccent: '#FFFFFF', // Contrast text for green elements in light mode
  error: '#D9534F',
  errorBg: 'rgba(219, 83, 79, 0.12)',
  successBg: 'rgba(29, 185, 84, 0.12)',
  processingBg: 'rgba(61, 90, 254, 0.12)',
  processingText: '#2B44FF',
  pendingBg: 'rgba(240, 173, 78, 0.12)',
  pendingText: '#D97706',
};

interface ThemeContextType {
  theme: ThemeMode;
  colors: ThemeColors;
  toggleTheme: () => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<ThemeMode>('dark'); // Default to dark mode as requested

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('@classnote_theme');
        if (savedTheme === 'light' || savedTheme === 'dark') {
          setTheme(savedTheme);
        } else if (systemScheme === 'light' || systemScheme === 'dark') {
          setTheme(systemScheme);
        }
      } catch (e) {
        console.error('Error loading theme:', e);
      }
    };
    loadTheme();
  }, [systemScheme]);

  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      await AsyncStorage.setItem('@classnote_theme', nextTheme);
    } catch (e) {
      console.error('Error saving theme:', e);
    }
  };

  const colors = theme === 'dark' ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme, isDark: theme === 'dark' }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme debe ser utilizado dentro de un ThemeProvider');
  }
  return context;
};
