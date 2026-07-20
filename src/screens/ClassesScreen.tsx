import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { MainTabScreenProps } from '../navigation/types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { FilterChip } from '../components/FilterChip';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import { PressableScale } from '../components/PressableScale';
import { classService } from '../services/api';
import { getSmartTitle, getSmartSubtitle, getReadingTime, getWordCount } from '../utils/classHelpers';
import { Skeleton, SkeletonList } from '../components/Skeleton';

interface ClassItemType {
  id: string;
  title: string;
  status: string;
  duration: string;
  date: string;
  summary?: string;
  keywords?: string[];
  createdAt?: string;
}

const isToday = (dateStr?: string): boolean => {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

export const ClassesScreen: React.FC<MainTabScreenProps<'Clases'>> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'Listo' | 'Procesando' | 'Pendiente'>('all');
  const [classesList, setClassesList] = useState<ClassItemType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchClasses = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const data = await classService.getClasses();
      setClassesList(data);
    } catch (error) {
      console.error('Error al cargar clases:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchClasses(classesList.length === 0);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchClasses(false);
  };

  const filteredClasses = classesList.filter((item) => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = activeFilter === 'all' || item.status === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const listoCount = classesList.filter(c => c.status === 'Listo').length;
  const procesandoCount = classesList.filter(c => c.status === 'Procesando').length;
  const pendienteCount = classesList.filter(c => c.status === 'Pendiente').length;

  const getFilterCount = (filter: string) => {
    switch (filter) {
      case 'Listo': return listoCount;
      case 'Procesando': return procesandoCount;
      case 'Pendiente': return pendienteCount;
      default: return classesList.length;
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerSection}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {userRole === 'company' ? 'Reuniones' : 'Clases'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
              {classesList.length} grabacione{classesList.length !== 1 ? 's' : ''} en total
            </Text>
          </View>
          <View style={[styles.countCircle, { backgroundColor: colors.accent }]}>
            <Text style={styles.countText}>{classesList.length}</Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            placeholder="Buscar por nombre..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            keyboardAppearance={isDark ? 'dark' : 'light'}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Chips */}
        <View style={styles.filterRow}>
          <FilterChip
            label="Todas"
            isActive={activeFilter === 'all'}
            count={getFilterCount('all')}
            onPress={() => setActiveFilter('all')}
            icon="layers-outline"
          />
          <FilterChip
            label="Listas"
            isActive={activeFilter === 'Listo'}
            count={getFilterCount('Listo')}
            onPress={() => setActiveFilter('Listo')}
            icon="checkmark-circle-outline"
          />
          <FilterChip
            label="Procesando"
            isActive={activeFilter === 'Procesando'}
            count={getFilterCount('Procesando')}
            onPress={() => setActiveFilter('Procesando')}
            icon="sync-outline"
          />
          <FilterChip
            label="Pendientes"
            isActive={activeFilter === 'Pendiente'}
            count={getFilterCount('Pendiente')}
            onPress={() => setActiveFilter('Pendiente')}
            icon="time-outline"
          />
        </View>

        {loading ? (
          <View style={styles.loaderContainer}>
            <SkeletonList count={5} />
          </View>
        ) : (
          <FlatList
            data={filteredClasses}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />
            }
            ListEmptyComponent={
              <EmptyState
                icon={searchQuery ? 'search-outline' : 'folder-open-outline'}
                title={searchQuery ? 'Sin resultados' : 'No hay clases aún'}
                subtitle={searchQuery ? `No encontramos clases con "${searchQuery}"` : 'Graba una clase para comenzar'}
              />
            }
            renderItem={({ item }) => {
              const isReady = item.status === 'Listo';
              const isProcessing = item.status === 'Procesando';
              const statusColor = isReady ? colors.accent : isProcessing ? colors.processingText : colors.pendingText;
              const smartTitle = getSmartTitle(item);
              const smartSubtitle = getSmartSubtitle(item);
              const hasSummary = !!(item.summary && item.summary.length > 0);
              const isNew = isToday(item.createdAt);
              const wordCount = item.summary ? getWordCount(item.summary) : 0;
              const readingTime = item.summary ? getReadingTime(item.summary) : '';

              return (
                <PressableScale
                  onPress={() => {
                    (navigation as any).navigate('ClassDetail', { classId: item.id, title: smartTitle });
                  }}
                >
                  <View style={[styles.classCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
                    {/* Top Accent Line */}
                    <View style={[styles.accentLine, { backgroundColor: statusColor }]} />

                    <View style={styles.cardBody}>
                      {/* Main row: icon + title + badges */}
                      <View style={styles.cardTop}>
                        <View style={styles.cardTitleRow}>
                          <View style={[styles.iconCircle, { backgroundColor: `${statusColor}15` }]}>
                            <Ionicons
                              name={isReady ? 'document-text' : isProcessing ? 'sync' : 'time'}
                              size={18}
                              color={statusColor}
                            />
                          </View>
                          <View style={styles.titleInfo}>
                            <View style={styles.titleBadgesRow}>
                              <Text style={[styles.className, { color: colors.text }]} numberOfLines={1}>
                                {smartTitle}
                              </Text>
                              {hasSummary && (
                                <View style={[styles.miniBadge, { backgroundColor: isDark ? 'rgba(139,92,246,0.15)' : 'rgba(139,92,246,0.10)' }]}>
                                  <Ionicons name="sparkles" size={10} color="#8B5CF6" />
                                </View>
                              )}
                              {isNew && (
                                <View style={[styles.miniBadge, { backgroundColor: isDark ? 'rgba(251,191,36,0.15)' : 'rgba(251,191,36,0.10)' }]}>
                                  <Text style={styles.newBadgeText}>Nueva</Text>
                                </View>
                              )}
                            </View>
                            <Text style={[styles.classMeta, { color: colors.textMuted }]} numberOfLines={1}>
                              {smartSubtitle}
                            </Text>
                          </View>
                        </View>
                        <StatusBadge status={item.status as any} />
                      </View>

                      {/* Stats row */}
                      <View style={styles.statsRow}>
                        {item.duration && (
                          <View style={styles.statItem}>
                            <Ionicons name="time-outline" size={12} color={colors.textMuted} />
                            <Text style={[styles.statText, { color: colors.textMuted }]}>{item.duration}</Text>
                          </View>
                        )}
                        {item.summary && wordCount > 0 && (
                          <View style={styles.statItem}>
                            <Ionicons name="text-outline" size={12} color={colors.textMuted} />
                            <Text style={[styles.statText, { color: colors.textMuted }]}>{wordCount.toLocaleString()} palabras</Text>
                          </View>
                        )}
                        {readingTime && (
                          <View style={styles.statItem}>
                            <Ionicons name="book-outline" size={12} color={colors.textMuted} />
                            <Text style={[styles.statText, { color: colors.textMuted }]}>{readingTime}</Text>
                          </View>
                        )}
                      </View>

                      {/* Summary preview */}
                      {hasSummary && (
                        <Text style={[styles.summaryPreview, { color: colors.textMuted }]} numberOfLines={2}>
                          &quot;{item.summary!.slice(0, 120)}{item.summary!.length > 120 ? '...' : ''}&quot;
                        </Text>
                      )}

                      {/* Processing bar */}
                      {isProcessing && (
                        <View style={styles.processingRow}>
                          <View style={[styles.processingBar, { backgroundColor: isDark ? 'rgba(61,90,254,0.12)' : 'rgba(61,90,254,0.08)' }]}>
                            <View style={[styles.processingFill, { backgroundColor: colors.processingText }]} />
                          </View>
                          <Text style={[styles.processingLabel, { color: colors.processingText }]}>
                            Procesando con IA...
                          </Text>
                        </View>
                      )}

                      {/* Footer row */}
                      <View style={[styles.footerRow, { borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }]}>
                        <View style={styles.footerChips}>
                          {isReady && hasSummary && (
                            <View style={[styles.actionChip, { backgroundColor: isDark ? 'rgba(139,92,246,0.12)' : 'rgba(139,92,246,0.08)' }]}>
                              <Ionicons name="sparkles" size={10} color="#8B5CF6" />
                              <Text style={[styles.actionText, { color: '#8B5CF6' }]}>IA Analizada</Text>
                            </View>
                          )}
                          <View style={[styles.actionChip, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }]}>
                            <Ionicons name="hardware-chip-outline" size={10} color={colors.textMuted} />
                            <Text style={[styles.actionText, { color: colors.textMuted }]}>ClassNote Box</Text>
                          </View>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                      </View>
                    </View>
                  </View>
                </PressableScale>
              );
            }}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  headerSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  countCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countText: {
    color: '#121212',
    fontSize: 14,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 10,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    marginLeft: 8,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    marginBottom: 6,
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 4,
  },
  classCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginVertical: 6,
    overflow: 'hidden',
  },
  accentLine: {
    height: 3,
    width: '100%',
  },
  cardBody: {
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  titleInfo: {
    flex: 1,
  },
  titleBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  className: {
    fontSize: 15,
    fontWeight: '600',
    flexShrink: 1,
  },
  miniBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#D97706',
  },
  classMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    marginLeft: 50,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
  },
  summaryPreview: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10,
    marginLeft: 50,
    fontStyle: 'italic',
  },
  processingRow: {
    marginTop: 10,
  },
  processingBar: {
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  processingFill: {
    width: '60%',
    height: '100%',
    borderRadius: 1.5,
    opacity: 0.6,
  },
  processingLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 6,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 0.5,
  },
  footerChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '500',
    marginLeft: 4,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
});
