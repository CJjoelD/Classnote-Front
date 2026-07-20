import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface ProgressRingProps {
  progress: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  color?: string;
  showIcon?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 80,
  strokeWidth = 6,
  label,
  sublabel,
  color,
  showIcon,
}) => {
  const { colors } = useTheme();
  const ringColor = color || colors.accent;
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  const innerSize = size - strokeWidth * 2;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Outer ring (track) */}
      <View
        style={[
          styles.outerRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: strokeWidth,
            borderColor: ringColor,
          },
        ]}
      >
        {/* Inner ring (background) */}
        <View
          style={[
            styles.innerRing,
            {
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
              backgroundColor: colors.surface,
            },
          ]}
        >
          {showIcon ? (
            <Ionicons name={showIcon as any} size={size * 0.25} color={ringColor} />
          ) : (
            <Text style={[styles.percentText, { color: colors.text, fontSize: size * 0.22 }]}>
              {clampedProgress}%
            </Text>
          )}
        </View>
      </View>
      {label && (
        <Text style={[styles.label, { color: colors.text, marginTop: 8 }]}>{label}</Text>
      )}
      {sublabel && (
        <Text style={[styles.sublabel, { color: colors.textMuted }]}>{sublabel}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  outerRing: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerRing: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentText: {
    fontWeight: '700',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  sublabel: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 1,
  },
});
