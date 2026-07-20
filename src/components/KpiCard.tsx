import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface KpiCardProps {
  icon: string;
  value: string | number;
  label: string;
  color: string;
  subtitle?: string;
  onPress?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  icon,
  value,
  label,
  color,
  subtitle,
  onPress,
}) => {
  const { colors, isDark } = useTheme();
  const Container = onPress ? TouchableOpacity : View;
  const containerProps = onPress ? { onPress, activeOpacity: 0.85 } : {};

  return (
    <Container {...containerProps} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
      <View style={[styles.iconWrap, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      {subtitle && <Text style={[styles.subtitle, { color }]}>{subtitle}</Text>}
    </Container>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    marginHorizontal: 4,
    minWidth: 0,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
});
