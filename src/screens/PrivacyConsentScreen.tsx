import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  ScrollView,
  Platform,
  BackHandler,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';

const STORAGE_PREFIX = '@classnote_privacy_accepted_';

export const checkPrivacyAccepted = async (userId: string): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    return value === 'true';
  } catch {
    return false;
  }
};

interface PrivacyConsentProps {
  userId: string;
  onAccepted: () => void;
}

export const PrivacyConsentScreen: React.FC<PrivacyConsentProps> = ({ userId, onAccepted }) => {
  const { colors, isDark } = useTheme();
  const [isChecked, setIsChecked] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const checkboxScale = useRef(new Animated.Value(1)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => backHandler.remove();
  }, []);

  const animateCheckbox = () => {
    Animated.sequence([
      Animated.timing(checkboxScale, { toValue: 0.8, duration: 100, useNativeDriver: true }),
      Animated.spring(checkboxScale, { toValue: 1, friction: 4, tension: 200, useNativeDriver: true }),
    ]).start();
  };

  const animateButton = () => {
    Animated.sequence([
      Animated.timing(buttonScale, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.spring(buttonScale, { toValue: 1, friction: 5, useNativeDriver: true }),
    ]).start();
  };

  const handleAccept = async () => {
    if (!isChecked || isProcessing) return;
    animateButton();
    setIsProcessing(true);
    try {
      await AsyncStorage.setItem(`${STORAGE_PREFIX}${userId}`, 'true');
      onAccepted();
    } catch {}
  };

  const handleCancel = () => {
    if (Platform.OS === 'web') {
      window.alert('La aplicación se cerrará para aceptar la política de privacidad.');
    } else {
      BackHandler.exitApp();
    }
  };

  const overlayBg = isDark ? 'rgba(0,0,0,0.85)' : 'rgba(0,0,0,0.6)';

  return (
    <Animated.View style={[styles.overlay, { backgroundColor: overlayBg, opacity: fadeAnim }]}>
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? '#1E1E2E' : '#FFFFFF',
            borderColor: isDark ? '#2A2A3A' : '#E5E5EA',
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Shield Icon */}
          <View style={[styles.iconContainer, { backgroundColor: colors.accent + '15' }]}>
            <Ionicons name="shield-checkmark" size={40} color={colors.accent} />
          </View>

          {/* Title */}
          <Text style={[styles.title, { color: colors.text }]}>
            Bienvenido a ClassNote
          </Text>

          {/* Subtitle */}
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Antes de utilizar la aplicación necesitamos informarte sobre el tratamiento de datos.
          </Text>

          {/* Divider */}
          <View style={[styles.divider, { backgroundColor: isDark ? '#2A2A3A' : '#E5E5EA' }]} />

          {/* Privacy Text */}
          <Text style={[styles.bodyText, { color: colors.text }]}>
            ClassNote utiliza grabaciones de audio únicamente para generar transcripciones, resúmenes y material de apoyo mediante inteligencia artificial.
          </Text>

          <Text style={[styles.confirmTitle, { color: colors.text }]}>
            Al continuar usted confirma que:
          </Text>

          {[
            'Tiene autorización para realizar la grabación.',
            'Los participantes conocen que la sesión será grabada.',
            'El audio será utilizado únicamente con fines académicos.',
            'La información será tratada de forma confidencial.',
          ].map((item, i) => (
            <View key={i} style={styles.bulletRow}>
              <View style={[styles.bulletDot, { backgroundColor: colors.accent }]} />
              <Text style={[styles.bulletText, { color: colors.text }]}>{item}</Text>
            </View>
          ))}

          {/* Divider */}
          <View style={[styles.divider, { backgroundColor: isDark ? '#2A2A3A' : '#E5E5EA' }]} />

          {/* Checkbox */}
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => {
              setIsChecked(!isChecked);
              animateCheckbox();
            }}
            activeOpacity={0.7}
          >
            <Animated.View
              style={[
                styles.checkbox,
                {
                  borderColor: isChecked ? colors.accent : isDark ? '#4A4A5A' : '#C7C7CC',
                  backgroundColor: isChecked ? colors.accent : 'transparent',
                  transform: [{ scale: checkboxScale }],
                },
              ]}
            >
              {isChecked && (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              )}
            </Animated.View>
            <Text style={[styles.checkboxLabel, { color: colors.text }]}>
              He leído y acepto el aviso de privacidad.
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Buttons */}
        <View style={[styles.buttonRow, { borderTopColor: isDark ? '#2A2A3A' : '#E5E5EA' }]}>
          <TouchableOpacity
            style={[styles.cancelButton, { borderColor: isDark ? '#4A4A5A' : '#C7C7CC' }]}
            onPress={handleCancel}
            activeOpacity={0.7}
          >
            <Text style={[styles.cancelText, { color: colors.textMuted }]}>Cancelar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.acceptButton,
              {
                backgroundColor: isChecked ? colors.accent : isDark ? '#2A2A3A' : '#E5E5EA',
                opacity: isProcessing ? 0.7 : 1,
              },
            ]}
            onPress={handleAccept}
            activeOpacity={0.8}
            disabled={!isChecked || isProcessing}
          >
            <Text
              style={[
                styles.acceptText,
                { color: isChecked ? '#FFFFFF' : colors.textMuted },
              ]}
            >
              {isProcessing ? 'Guardando...' : 'Aceptar y continuar'}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '85%',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.3,
    shadowRadius: 40,
    elevation: 20,
  },
  scrollContent: {
    padding: 28,
    paddingBottom: 16,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    marginBottom: 16,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 16,
  },
  confirmTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    paddingLeft: 4,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
    marginRight: 10,
  },
  bulletText: {
    fontSize: 13.5,
    lineHeight: 20,
    flex: 1,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
    lineHeight: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    padding: 16,
    gap: 10,
  },
  cancelButton: {
    flex: 0.4,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  acceptButton: {
    flex: 0.6,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  acceptText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
