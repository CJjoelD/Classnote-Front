import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface DeviceStatusCardProps {
  deviceName?: string;
  isOnline?: boolean;
  status?: 'active' | 'inactive';
  lastSeen?: string;
  onRefresh?: () => void;
}

export const DeviceStatusCard: React.FC<DeviceStatusCardProps> = ({
  deviceName = 'ClassNote Box',
  isOnline: isOnlineProp,
  status,
  lastSeen,
  onRefresh,
}) => {
  const { colors, isDark } = useTheme();
  const isActive = isOnlineProp !== undefined ? isOnlineProp : status === 'active';

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: isActive ? colors.successBg : colors.pendingBg }]}>
          <Ionicons
            name={isActive ? 'hardware-chip-outline' : 'hardware-chip-outline'}
            size={20}
            color={isActive ? colors.accent : colors.pendingText}
          />
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.text }]}>{deviceName}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: isActive ? colors.accent : colors.pendingText }]} />
            <Text style={[styles.statusText, { color: isActive ? colors.accent : colors.pendingText }]}>
              {isActive ? 'Conectado' : 'Desconectado'}
            </Text>
            {lastSeen && (
              <Text style={[styles.lastSeen, { color: colors.textMuted }]}> · {lastSeen}</Text>
            )}
          </View>
        </View>
        {onRefresh && (
          <TouchableOpacity onPress={onRefresh} activeOpacity={0.7} style={styles.refreshBtn}>
            <Ionicons name="refresh-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
      {isActive && (
        <View style={[styles.liveBar, { backgroundColor: colors.accent }]} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  lastSeen: {
    fontSize: 11,
  },
  refreshBtn: {
    padding: 8,
  },
  liveBar: {
    height: 3,
    borderRadius: 1.5,
    marginTop: 10,
    opacity: 0.6,
  },
});
