import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { getSmartTitle, getSmartSubtitle } from '../utils/classHelpers';

interface RecordingCardProps {
  title: string;
  date: string;
  duration: string;
  status: string;
  summary?: string;
  keywords?: string[];
  createdAt?: string;
  onPress?: () => void;
}

export const RecordingCard: React.FC<RecordingCardProps> = ({
  title,
  date,
  duration,
  status,
  summary,
  keywords,
  createdAt,
  onPress,
}) => {
  const { colors, isDark } = useTheme();
  const isReady = status === 'Listo';
  const isProcessing = status === 'Procesando';

  const statusColor = isReady ? colors.accent : isProcessing ? colors.processingText : colors.pendingText;
  const statusBg = isReady ? colors.successBg : isProcessing ? colors.processingBg : colors.pendingBg;

  const displayTitle = getSmartTitle({ title, summary, createdAt });
  const displayMeta = getSmartSubtitle({ status, duration, createdAt });

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.85 : 1}
      disabled={!onPress}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{displayTitle}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: statusBg }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>{status}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Ionicons name="calendar-outline" size={12} color={colors.textMuted} />
        <Text style={[styles.metaText, { color: colors.textMuted }]}>{displayMeta}</Text>
      </View>

      {summary && isReady && (
        <Text style={[styles.summary, { color: colors.textMuted }]} numberOfLines={2}>{summary}</Text>
      )}

      {keywords && keywords.length > 0 && isReady && (
        <View style={styles.keywordsRow}>
          {keywords.slice(0, 3).map((kw, i) => (
            <View key={i} style={[styles.keywordChip, { backgroundColor: colors.accent + '12' }]}>
              <Text style={[styles.keywordText, { color: colors.accent }]}>{kw}</Text>
            </View>
          ))}
          {keywords.length > 3 && (
            <Text style={[styles.moreText, { color: colors.textMuted }]}>+{keywords.length - 3}</Text>
          )}
        </View>
      )}

      {isProcessing && (
        <View style={styles.processingRow}>
          <Ionicons name="sync-outline" size={14} color={colors.processingText} />
          <Text style={[styles.processingText, { color: colors.processingText }]}>Procesando con IA...</Text>
        </View>
      )}

      {isReady && (
        <View style={styles.footer}>
          <View style={[styles.footerChip, { backgroundColor: colors.surface }]}>
            <Ionicons name="hardware-chip-outline" size={10} color={colors.textMuted} />
            <Text style={[styles.footerText, { color: colors.textMuted }]}>ClassNote Box</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginLeft: 18,
  },
  metaText: {
    fontSize: 12,
    marginLeft: 4,
  },
  summary: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10,
    marginLeft: 18,
  },
  keywordsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
    marginLeft: 18,
  },
  keywordChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginRight: 6,
    marginBottom: 4,
  },
  keywordText: {
    fontSize: 10,
    fontWeight: '600',
  },
  moreText: {
    fontSize: 10,
    fontWeight: '600',
    alignSelf: 'center',
  },
  processingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginLeft: 18,
  },
  processingText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },
  footer: {
    flexDirection: 'row',
    marginTop: 10,
    marginLeft: 18,
  },
  footerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  footerText: {
    fontSize: 10,
    fontWeight: '500',
  },
});
