import React from 'react';
import { Platform, Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { ToastProvider } from './src/components/Toast';
import { AppNavigator } from './src/navigation/AppNavigator';

// Polyfill para Alert.alert en plataforma Web
if (Platform.OS === 'web') {
  Alert.alert = (title, message, buttons) => {
    const messageStr = message ? `\n\n${message}` : '';
    if (buttons && buttons.length > 0) {
      // Buscar botón de confirmar (el que no es cancelar)
      const confirmButton = buttons.find(b => b.style !== 'cancel' && b.text !== 'Cancelar');
      const isConfirmed = window.confirm(`${title}${messageStr}`);
      if (isConfirmed) {
        if (confirmButton && confirmButton.onPress) {
          confirmButton.onPress();
        }
      } else {
        const cancelButton = buttons.find(b => b.style === 'cancel' || b.text === 'Cancelar');
        if (cancelButton && cancelButton.onPress) {
          cancelButton.onPress();
        }
      }
    } else {
      window.alert(`${title}${messageStr}`);
    }
  };
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <AppNavigator />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

