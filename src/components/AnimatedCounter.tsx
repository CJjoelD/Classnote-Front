import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  fontSize?: number;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  suffix = '',
  prefix = '',
  duration = 800,
  fontSize = 24,
}) => {
  const { colors } = useTheme();
  const animatedValue = useRef(new Animated.Value(0)).current;
  const currentValue = useRef(0);

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: 1,
      duration,
      useNativeDriver: false,
    }).start();

    const listener = animatedValue.addListener(({ value: animVal }) => {
      currentValue.current = Math.round(animVal * value);
    });

    return () => {
      animatedValue.removeListener(listener);
    };
  }, [value]);

  return null;
};

export const StatNumber: React.FC<{ value: string; color?: string; fontSize?: number }> = ({
  value,
  color,
  fontSize = 24,
}) => {
  const { colors } = useTheme();
  return (
    <Animated.Text
      style={[
        styles.statNumber,
        { color: color || colors.text, fontSize },
      ]}
    >
      {value}
    </Animated.Text>
  );
};

const styles = StyleSheet.create({
  statNumber: {
    fontWeight: '700',
    letterSpacing: -0.5,
  },
});
