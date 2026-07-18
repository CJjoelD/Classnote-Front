import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { MainTabScreenProps } from '../navigation/types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { classService } from '../services/api';

interface ClassItemType {
  id: string;
  title: string;
  status: string;
  duration: string;
  date: string;
}

export const ClassesScreen: React.FC<MainTabScreenProps<'Clases'>> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [classesList, setClassesList] = useState<ClassItemType[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Cargar clases de forma dinámica
  const fetchClasses = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const data = await classService.getClasses();
      setClassesList(data);
    } catch (error) {
      console.error('Error al cargar clases en pantalla:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Recargar al entrar en foco (cambio de pestañas)
  useFocusEffect(
    useCallback(() => {
      fetchClasses(classesList.length === 0);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchClasses(false);
  };

  const filteredClasses = classesList.filter((item) =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Listo':
        return { backgroundColor: colors.successBg };
      case 'Procesando':
        return { backgroundColor: colors.processingBg };
      case 'Pendiente':
      default:
        return { backgroundColor: colors.pendingBg };
    }
  };

  const getStatusTextStyle = (status: string) => {
    switch (status) {
      case 'Listo':
        return { color: colors.accent };
      case 'Procesando':
        return { color: colors.processingText };
      case 'Pendiente':
      default:
        return { color: colors.pendingText };
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.responsiveContainer}>
        <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {userRole === 'company' ? 'Tus Reuniones' : 'Tus Clases'}
        </Text>
        <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
          {userRole === 'company'
            ? 'Revisa las grabaciones y minutas de tu equipo'
            : 'Revisa los audios y resúmenes de tu semestre'}
        </Text>
      </View>

      {/* Search bar */}
      <View style={[styles.searchContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search" size={20} color={colors.textMuted} style={styles.searchIcon} />
        <TextInput
          placeholder={userRole === 'company' ? 'Buscar reunión...' : 'Buscar clase...'}
          placeholderTextColor={colors.textMuted}
          style={[styles.searchInput, { color: colors.text }]}
          value={searchQuery}
          onChangeText={setSearchQuery}
          keyboardAppearance={isDark ? 'dark' : 'light'}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.loaderText, { color: colors.textMuted }]}>Cargando clases...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredClasses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name={userRole === 'company' ? 'briefcase-outline' : 'folder-open-outline'}
                size={60}
                color={colors.textMuted}
              />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {userRole === 'company' ? 'No encontramos reuniones grabadas' : 'No encontramos clases grabadas'}
              </Text>
              <Text style={[styles.emptySubText, { color: colors.textMuted }]}>
                {userRole === 'company'
                  ? 'Graba una reunión para iniciar el análisis.'
                  : 'Graba una clase para iniciar el análisis.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                if (item.status === 'Listo') {
                  (navigation as any).navigate('ClassDetail', { classId: item.id, title: item.title });
                }
              }}
              style={[styles.classItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.itemLeft}>
                <View style={[styles.iconCircle, { backgroundColor: colors.card }]}>
                  <Ionicons
                    name="document-text-outline"
                    size={20}
                    color={item.status === 'Listo' ? colors.accent : colors.textMuted}
                  />
                </View>
                <View>
                  <Text style={[styles.classItemTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.classItemMeta, { color: colors.textMuted }]}>
                    {item.date} · {item.duration}
                  </Text>
                </View>
              </View>

              {/* Status Badge */}
              <View style={[styles.statusBadge, getStatusStyle(item.status)]}>
                <Text style={[styles.statusBadgeText, getStatusTextStyle(item.status)]}>
                  {item.status}
                </Text>
              </View>
            </TouchableOpacity>
          )}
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
  responsiveContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  header: {
    padding: 20,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 20,
    marginBottom: 16,
    height: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  classItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  classItemTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  classItemMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  loaderText: {
    fontSize: 14,
    marginTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 15,
    marginTop: 12,
    fontWeight: '500',
  },
  emptySubText: {
    fontSize: 12,
    marginTop: 4,
  },
});
