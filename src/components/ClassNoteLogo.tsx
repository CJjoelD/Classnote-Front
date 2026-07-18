import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface ClassNoteLogoProps {
  size?: number;
}

export const ClassNoteLogo: React.FC<ClassNoteLogoProps> = ({ size = 80 }) => {
  const { colors } = useTheme();
  
  // Proportions optimized to prevent awkward overlaps and look like a cohesive emblem
  const capSize = size * 0.48;
  const cSize = size * 0.7;
  const bookSize = size * 0.44;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Graduation Cap on top */}
      <Ionicons
        name="school"
        size={capSize}
        color={colors.accent}
        style={[styles.cap, { top: -size * 0.04 }]}
      />
      {/* Styled letter C */}
      <View style={styles.centerWrapper}>
        <Text style={[styles.letterC, { fontSize: cSize, lineHeight: cSize * 1.1 }]}>C</Text>
      </View>
      {/* Book outline at bottom */}
      <Ionicons
        name="book"
        size={bookSize}
        color={colors.accent}
        style={[styles.book, { bottom: -size * 0.02 }]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 12,
  },
  cap: {
    position: 'absolute',
    zIndex: 5,
  },
  centerWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    zIndex: 10,
  },
  letterC: {
    fontWeight: '900',
    color: '#B8C0B7', // Silver grey color
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'ArialRoundedMTBold' : 'sans-serif-medium',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 4,
  },
  book: {
    position: 'absolute',
    zIndex: 5,
  },
});

