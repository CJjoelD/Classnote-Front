import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'flat' | 'gradient' | 'outline';
  onPress?: () => void;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  variant = 'flat',
  onPress,
}) => {
  const { colors, isDark } = useTheme();
  const CardContainer = onPress ? TouchableOpacity : View;
  const containerProps = onPress ? { onPress, activeOpacity: 0.95 } : {};

  if (variant === 'gradient') {
    return (
      <CardContainer {...containerProps} style={[styles.touchableWrapper, style]}>
        <LinearGradient
          colors={isDark ? ['#282828', '#181818'] : ['#FFFFFF', '#F1F3F5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.gradientCard,
            { borderColor: isDark ? 'rgba(29, 185, 84, 0.15)' : 'rgba(29, 185, 84, 0.08)' }
          ]}
        >
          {children}
        </LinearGradient>
      </CardContainer>
    );
  }

  if (variant === 'outline') {
    return (
      <CardContainer
        {...containerProps}
        style={[
          styles.baseCard,
          styles.outlineCard,
          { borderColor: colors.borderCard },
          style
        ]}
      >
        {children}
      </CardContainer>
    );
  }

  return (
    <CardContainer
      {...containerProps}
      style={[
        styles.baseCard,
        styles.flatCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.borderCard,
          shadowColor: isDark ? '#000' : '#000',
          shadowOpacity: isDark ? 0.2 : 0.05,
        },
        style
      ]}
    >
      {children}
    </CardContainer>
  );
};

const styles = StyleSheet.create({
  touchableWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: 8,
  },
  gradientCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  baseCard: {
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 5,
    elevation: 4,
  },
  flatCard: {
    borderWidth: 1,
  },
  outlineCard: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
  },
});

