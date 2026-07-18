import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { ClassNoteLogo } from '../components/ClassNoteLogo';

export const SplashScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  
  // Dynamic gradient colors for a premium, textured look
  const gradientColors = isDark
    ? ['#161A17', '#111311', '#0C0D0C'] as const // Ultra premium deep dark sage gradient
    : ['#FFFFFF', '#F2F6F3', '#E9EFEA'] as const; // Soft light sage gradient

  // Animation values
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.75)).current;
  const textOpacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Run logo animations
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Fade in text after a short delay
    Animated.timing(textOpacityAnim, {
      toValue: 1,
      duration: 800,
      delay: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <LinearGradient colors={gradientColors} style={styles.container}>
      <View style={styles.centerBox}>
        {/* Animated Crest Logo */}
        <Animated.View
          style={[
            styles.logoWrapper,
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <ClassNoteLogo size={130} />
        </Animated.View>

        {/* Animated Brand name & Subtitle */}
        <Animated.View style={[styles.textWrapper, { opacity: textOpacityAnim }]}>
          <Text style={[styles.brandTitle, { color: colors.text }]}>
            ClassNote <Text style={{ color: colors.accent }}>Box</Text>
          </Text>
          <Text style={[styles.brandSubtitle, { color: colors.textMuted }]}>
            Tus clases y apuntes organizados por IA
          </Text>
        </Animated.View>
      </View>

      {/* Loading indicator at bottom */}
      <View style={styles.bottomLoader}>
        <ActivityIndicator size="small" color={colors.accent} style={{ marginBottom: 10 }} />
        <Text style={[styles.loaderText, { color: colors.textMuted }]}>
          Iniciando aplicación...
        </Text>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginTop: 40,
  },
  logoWrapper: {
    marginBottom: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrapper: {
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: 'bold',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 30,
  },
  bottomLoader: {
    position: 'absolute',
    bottom: 50,
    alignItems: 'center',
  },
  loaderText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
