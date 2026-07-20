import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

type BadgeStatus = 'Listo' | 'Procesando' | 'Pendiente' | 'Urgente' | 'active' | 'inactive';

interface StatusBadgeProps {
  status: BadgeStatus;
  size?: 'sm' | 'md';
}

const STATUS_CONFIG: Record<BadgeStatus, { bg: string; text: string; icon?: string }> = {
  Listo: { bg: 'successBg', text: 'accent', icon: 'checkmark-circle-outline' },
  Procesando: { bg: 'processingBg', text: 'processingText', icon: 'sync-outline' },
  Pendiente: { bg: 'pendingBg', text: 'pendingText', icon: 'time-outline' },
  Urgente: { bg: 'errorBg', text: 'error', icon: 'alert-circle-outline' },
  active: { bg: 'successBg', text: 'accent', icon: 'wifi-outline' },
  inactive: { bg: 'pendingBg', text: 'pendingText', icon: 'wifi-off-outline' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const { colors } = useTheme();
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.Pendiente;

  const bgColor = (colors as any)[config.bg];
  const textColor = (colors as any)[config.text];

  return (
    <View style={[
      styles.badge,
      size === 'md' ? styles.badgeMd : styles.badgeSm,
      { backgroundColor: bgColor },
    ]}>
      {config.icon && (
        <Ionicons
          name={config.icon as any}
          size={size === 'md' ? 13 : 11}
          color={textColor}
          style={styles.icon}
        />
      )}
      <Text style={[
        styles.text,
        size === 'md' ? styles.textMd : styles.textSm,
        { color: textColor },
      ]}>
        {status === 'Listo' ? 'Listo' : status === 'Procesando' ? 'Procesando' : status === 'Pendiente' ? 'Pendiente' : status === 'Urgente' ? 'Urgente' : status === 'active' ? 'Activo' : 'Inactivo'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  badgeSm: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeMd: {
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontWeight: '600',
  },
  textSm: {
    fontSize: 11,
  },
  textMd: {
    fontSize: 12,
  },
});
