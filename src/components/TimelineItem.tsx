import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface TimelineItemProps {
  time: string;
  title: string;
  subtitle?: string;
  type: 'clase' | 'tarea' | 'grabacion';
  isUrgent?: boolean;
  isLast?: boolean;
  location?: string;
}

export const TimelineItem: React.FC<TimelineItemProps> = ({
  time,
  title,
  subtitle,
  type,
  isUrgent,
  isLast,
  location,
}) => {
  const { colors } = useTheme();

  const typeColor = type === 'clase'
    ? colors.accent
    : type === 'tarea'
    ? colors.pendingText
    : colors.processingText;

  const typeIcon = type === 'clase'
    ? 'school-outline'
    : type === 'tarea'
    ? 'checkbox-outline'
    : 'mic-outline';

  return (
    <View style={styles.row}>
      <View style={styles.timeCol}>
        <Text style={[styles.time, { color: colors.textMuted }]}>{time}</Text>
        <View style={[styles.node, { backgroundColor: typeColor, borderColor: colors.background }]} />
        {!isLast && <View style={[styles.line, { backgroundColor: colors.border }]} />}
      </View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.typeIconWrap, { backgroundColor: `${typeColor}15` }]}>
            <Ionicons name={typeIcon as any} size={14} color={typeColor} />
          </View>
          <Text style={[styles.typeLabel, { color: typeColor }]}>
            {type === 'clase' ? 'CLASE' : type === 'tarea' ? 'TAREA' : 'GRABACIÓN'}
          </Text>
          {isUrgent && (
            <View style={styles.urgentBadge}>
              <Text style={styles.urgentText}>URGENTE</Text>
            </View>
          )}
        </View>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {location && (
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={12} color={colors.textMuted} />
            <Text style={[styles.metaText, { color: colors.textMuted }]}>{location}</Text>
          </View>
        )}
        {subtitle && (
          <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={2}>{subtitle}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  timeCol: {
    width: 60,
    alignItems: 'flex-end',
    paddingRight: 14,
    paddingTop: 14,
  },
  time: {
    fontSize: 11,
    fontWeight: '600',
  },
  node: {
    width: 10,
    height: 10,
    borderRadius: 5,
    position: 'absolute',
    right: -5,
    top: 16,
    zIndex: 10,
    borderWidth: 2,
  },
  line: {
    width: 2,
    position: 'absolute',
    right: -1,
    top: 26,
    bottom: -4,
  },
  card: {
    flex: 1,
    marginLeft: 14,
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  typeLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  urgentBadge: {
    marginLeft: 'auto',
    backgroundColor: 'rgba(255, 51, 51, 0.15)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  urgentText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#FF3333',
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    fontSize: 11,
    marginLeft: 4,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
});
