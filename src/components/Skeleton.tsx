import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

export const Skeleton: React.FC<SkeletonProps> = React.memo(({
  width = '100%',
  height = 14,
  borderRadius = 6,
  style,
}) => {
  const { isDark } = useTheme();
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [isDark ? 0.06 : 0.10, isDark ? 0.12 : 0.18, isDark ? 0.06 : 0.10],
  });

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: isDark ? '#ffffff' : '#000000',
          opacity,
        },
        style,
      ]}
    />
  );
});

Skeleton.displayName = 'Skeleton';

export const SkeletonCard: React.FC<{ style?: any; variant?: 'default' | 'wide' | 'compact' }> = React.memo(({ style, variant = 'default' }) => {
  const { colors, isDark } = useTheme();
  const cardHeight = variant === 'compact' ? 64 : variant === 'wide' ? 100 : 80;

  return (
    <View style={[
      {
        backgroundColor: colors.card,
        borderRadius: 14,
        padding: variant === 'compact' ? 12 : 16,
        borderWidth: 1,
        borderColor: colors.borderCard,
        height: cardHeight,
        justifyContent: 'center',
      },
      style,
    ]}>
      <View style={styles.cardRow}>
        <Skeleton width={36} height={36} borderRadius={10} />
        <View style={styles.cardTextCol}>
          <Skeleton width="70%" height={14} borderRadius={4} />
          <Skeleton width="45%" height={10} borderRadius={4} style={{ marginTop: 6 }} />
        </View>
        {variant !== 'compact' && <Skeleton width={56} height={22} borderRadius={12} />}
      </View>
    </View>
  );
});

SkeletonCard.displayName = 'SkeletonCard';

export const SkeletonList: React.FC<{ count?: number; variant?: 'default' | 'wide' | 'compact' }> = React.memo(({ count = 4, variant = 'default' }) => {
  return (
    <View>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} variant={variant} style={{ marginBottom: 8 }} />
      ))}
    </View>
  );
});

SkeletonList.displayName = 'SkeletonList';

export const SkeletonDashboard: React.FC = () => {
  const { colors } = useTheme();
  return (
    <View style={{ padding: 16 }}>
      <Skeleton width="40%" height={20} borderRadius={6} />
      <Skeleton width="60%" height={14} borderRadius={6} style={{ marginTop: 8 }} />
      <View style={{ flexDirection: 'row', marginTop: 16, gap: 8 }}>
        <Skeleton width="48%" height={90} borderRadius={14} />
        <Skeleton width="48%" height={90} borderRadius={14} />
      </View>
      <Skeleton width="100%" height={56} borderRadius={14} style={{ marginTop: 12 }} />
      <SkeletonList count={3} />
    </View>
  );
};

SkeletonDashboard.displayName = 'SkeletonDashboard';

const styles = StyleSheet.create({
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTextCol: {
    flex: 1,
    marginLeft: 10,
  },
});
