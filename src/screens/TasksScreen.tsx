import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { MainTabScreenProps } from '../navigation/types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { ProgressRing } from '../components/ProgressRing';
import { FilterChip } from '../components/FilterChip';
import { EmptyState } from '../components/EmptyState';
import { PressableScale } from '../components/PressableScale';
import { SkeletonList } from '../components/Skeleton';
import { taskService } from '../services/api';
import { Task } from '../types';

type FilterType = 'all' | 'urgent' | 'today' | 'upcoming';

type PriorityLevel = 'high' | 'medium' | 'low';

const PRIORITY_COLORS: Record<PriorityLevel, { dot: string; badgeBg: string; badgeText: string; label: string }> = {
  high: { dot: '#E53935', badgeBg: 'rgba(229,57,53,0.12)', badgeText: '#E53935', label: 'Alta' },
  medium: { dot: '#F59E0B', badgeBg: 'rgba(245,158,11,0.12)', badgeText: '#F59E0B', label: 'Media' },
  low: { dot: '#10B981', badgeBg: 'rgba(16,185,129,0.12)', badgeText: '#10B981', label: 'Baja' },
};

function getPriority(task: Task): PriorityLevel {
  if (task.isUrgent) return 'high';
  if (task.dueDate.toLowerCase().includes('hoy')) return 'medium';
  return 'low';
}

export const TasksScreen: React.FC<MainTabScreenProps<'Tareas'>> = () => {
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();

  const [activeTab, setActiveTab] = useState<'pending' | 'completed'>('pending');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('Hoy');
  const [isUrgent, setIsUrgent] = useState(false);
  const [tasksList, setTasksList] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const scaleAnims = useRef<Record<string, Animated.Value>>({}).current;

  const getScaleAnim = (id: string) => {
    if (!scaleAnims[id]) {
      scaleAnims[id] = new Animated.Value(1);
    }
    return scaleAnims[id];
  };

  const animateCheck = (id: string) => {
    const anim = getScaleAnim(id);
    Animated.sequence([
      Animated.timing(anim, { toValue: 0.75, duration: 100, useNativeDriver: true }),
      Animated.timing(anim, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
  };

  const fetchTasks = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const data = await taskService.getTasks();
      setTasksList(data);
    } catch (error) {
      console.error('Error al cargar tareas:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTasks(tasksList.length === 0);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTasks(false);
  };

  const handleToggleTask = async (id: string) => {
    const task = tasksList.find((t) => t.id === id);
    if (!task) return;
    animateCheck(id);
    setTogglingId(id);
    try {
      setTasksList((prev) => prev.map((t) => (t.id === id ? { ...t, isCompleted: !t.isCompleted } : t)));
      await taskService.toggleTaskStatus(id, !task.isCompleted);
    } catch (error) {
      fetchTasks(false);
    } finally {
      setTimeout(() => setTogglingId(null), 250);
    }
  };

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) {
      Alert.alert('Falta Información', 'Escribe la descripción de la tarea.');
      return;
    }
    try {
      if (editingTaskId) {
        const response = await taskService.updateTask(editingTaskId, { title: newTaskTitle, isUrgent, dueDate: taskDueDate });
        setTasksList((prev) => prev.map((t) => (t.id === editingTaskId ? response : t)));
        setEditingTaskId(null);
      } else {
        const response = await taskService.addTask(newTaskTitle, isUrgent, taskDueDate);
        setTasksList([response, ...tasksList]);
      }
      setNewTaskTitle('');
      setIsUrgent(false);
      setTaskDueDate('Hoy');
      setShowForm(false);
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar la tarea.');
    }
  };

  const handleDeleteTask = (id: string) => {
    Alert.alert('Eliminar tarea', '¿Eliminar esta tarea permanentemente?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          try {
            setTasksList((prev) => prev.filter((t) => t.id !== id));
            await taskService.deleteTask(id);
          } catch (error) {
            fetchTasks(false);
          }
        },
      },
    ]);
  };

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setNewTaskTitle(task.title);
    setIsUrgent(task.isUrgent);
    setTaskDueDate(task.dueDate);
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    setEditingTaskId(null);
    setNewTaskTitle('');
    setIsUrgent(false);
    setTaskDueDate('Hoy');
    setShowForm(false);
  };

  const pendingTasks = tasksList.filter((t) => !t.isCompleted);
  const completedTasks = tasksList.filter((t) => t.isCompleted);
  const activeTasks = activeTab === 'pending' ? pendingTasks : completedTasks;

  const filteredTasks = activeTasks.filter((t) => {
    if (activeFilter === 'urgent') return t.isUrgent;
    if (activeFilter === 'today') return t.dueDate.toLowerCase().includes('hoy');
    if (activeFilter === 'upcoming') return !t.dueDate.toLowerCase().includes('hoy');
    return true;
  });

  const progressPercent = tasksList.length > 0
    ? Math.round((completedTasks.length / tasksList.length) * 100)
    : 0;

  const urgentCount = pendingTasks.filter((t) => t.isUrgent).length;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.headerSection}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {userRole === 'company' ? 'Compromisos' : 'Tareas'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
              {pendingTasks.length} pendiente{pendingTasks.length !== 1 ? 's' : ''} · {completedTasks.length} completada{completedTasks.length !== 1 ? 's' : ''}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.accent }]}
            onPress={() => setShowForm(!showForm)}
            activeOpacity={0.8}
          >
            <Ionicons name={showForm ? 'close' : 'add'} size={22} color={colors.textAccent} />
          </TouchableOpacity>
        </View>

        <PressableScale>
          <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
            <ProgressRing progress={progressPercent} size={68} strokeWidth={5} color={colors.accent} />
            <View style={styles.statsInfo}>
              <Text style={[styles.statsTitle, { color: colors.text }]}>Progreso General</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <View style={[styles.statDot, { backgroundColor: '#F59E0B' }]} />
                  <Text style={[styles.statLabel, { color: colors.textMuted }]}>{pendingTasks.length} pendientes</Text>
                </View>
                <View style={styles.statItem}>
                  <View style={[styles.statDot, { backgroundColor: colors.accent }]} />
                  <Text style={[styles.statLabel, { color: colors.textMuted }]}>{completedTasks.length} hechas</Text>
                </View>
                {urgentCount > 0 && (
                  <View style={styles.statItem}>
                    <View style={[styles.statDot, { backgroundColor: '#E53935' }]} />
                    <Text style={[styles.statLabel, { color: colors.textMuted }]}>{urgentCount} urgentes</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </PressableScale>

        {showForm && (
          <View style={[styles.formCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
            <Text style={[styles.formTitle, { color: colors.text }]}>
              {editingTaskId ? 'Editar Tarea' : 'Nueva Tarea'}
            </Text>
            <TextInput
              placeholder="¿Qué necesitas hacer?"
              placeholderTextColor={colors.textMuted}
              value={newTaskTitle}
              onChangeText={setNewTaskTitle}
              style={[styles.taskInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderCard }]}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              autoFocus
            />
            <View style={styles.formRow}>
              <TextInput
                placeholder="Fecha"
                placeholderTextColor={colors.textMuted}
                value={taskDueDate}
                onChangeText={setTaskDueDate}
                style={[styles.dateInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderCard }]}
                keyboardAppearance={isDark ? 'dark' : 'light'}
              />
              <TouchableOpacity
                style={[styles.urgentBtn, isUrgent && { backgroundColor: '#FFA000' }]}
                onPress={() => setIsUrgent(!isUrgent)}
                activeOpacity={0.7}
              >
                <Ionicons name={isUrgent ? 'alert-circle' : 'alert-circle-outline'} size={16} color={isUrgent ? '#121212' : '#FFA000'} />
                <Text style={[styles.urgentBtnText, { color: isUrgent ? '#121212' : '#FFA000' }]}>Urgente</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.quickDates}>
              {['Hoy', 'Mañana', 'Esta semana', 'Próxima'].map((d) => (
                <TouchableOpacity
                  key={d}
                  onPress={() => setTaskDueDate(d)}
                  style={[styles.quickDateChip, { backgroundColor: colors.surface, borderColor: colors.borderCard }, taskDueDate === d && { borderColor: colors.accent, backgroundColor: isDark ? '#1C2E21' : '#EAF7EE' }]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.quickDateText, { color: colors.textMuted }, taskDueDate === d && { color: colors.accent }]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.formActions}>
              <TouchableOpacity style={[styles.cancelBtn, { borderColor: colors.borderCard }]} onPress={handleCancelEdit} activeOpacity={0.7}>
                <Text style={[styles.cancelBtnText, { color: colors.textMuted }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.accent }]} onPress={handleAddTask} activeOpacity={0.8}>
                <Text style={styles.saveBtnText}>{editingTaskId ? 'Guardar' : 'Agregar'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.tabFilterRow}>
          <View style={styles.tabRow}>
            <TouchableOpacity
              onPress={() => setActiveTab('pending')}
              style={[styles.tabBtn, activeTab === 'pending' && { borderBottomColor: colors.accent }]}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, { color: colors.textMuted }, activeTab === 'pending' && { color: colors.text }]}>
                Pendientes ({pendingTasks.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setActiveTab('completed')}
              style={[styles.tabBtn, activeTab === 'completed' && { borderBottomColor: colors.accent }]}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, { color: colors.textMuted }, activeTab === 'completed' && { color: colors.text }]}>
                Completadas ({completedTasks.length})
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {activeTab === 'pending' && (
          <View style={styles.filterRow}>
            <FilterChip label="Todas" isActive={activeFilter === 'all'} onPress={() => setActiveFilter('all')} />
            <FilterChip label="Urgentes" isActive={activeFilter === 'urgent'} icon="alert-circle-outline" onPress={() => setActiveFilter('urgent')} />
            <FilterChip label="Hoy" isActive={activeFilter === 'today'} icon="today-outline" onPress={() => setActiveFilter('today')} />
            <FilterChip label="Próximas" isActive={activeFilter === 'upcoming'} icon="calendar-outline" onPress={() => setActiveFilter('upcoming')} />
          </View>
        )}

        {loading ? (
          <View style={styles.loaderContainer}>
            <SkeletonList count={5} />
          </View>
        ) : (
          <FlatList
            data={filteredTasks}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} colors={[colors.accent]} />
            }
            ListEmptyComponent={
              <EmptyState
                icon={activeTab === 'pending' ? 'checkmark-done-circle-outline' : 'checkbox-outline'}
                title={activeTab === 'pending' ? 'Todo listo' : 'Sin completadas'}
                subtitle={activeTab === 'pending' ? 'No tienes tareas pendientes' : 'Aún no has completado ninguna tarea'}
              />
            }
            renderItem={({ item }) => {
              const isCompleted = item.isCompleted;
              const priority = getPriority(item);
              const pColors = PRIORITY_COLORS[priority];
              const checkboxScale = getScaleAnim(item.id);
              const isAnimating = togglingId === item.id;

              return (
                <PressableScale>
                  <View
                    style={[styles.taskCard, { backgroundColor: colors.card, borderColor: colors.borderCard }, isCompleted && { opacity: 0.65 }]}
                  >
                    <TouchableOpacity
                      onPress={() => handleToggleTask(item.id)}
                      activeOpacity={0.7}
                      style={styles.checkboxTouch}
                    >
                      <Animated.View
                        style={[
                          styles.checkbox,
                          isCompleted
                            ? { backgroundColor: colors.accent, borderColor: colors.accent }
                            : { borderColor: colors.textMuted },
                          { transform: [{ scale: isAnimating ? checkboxScale : 1 }] },
                        ]}
                      >
                        {isCompleted && <Ionicons name="checkmark" size={12} color={isDark ? '#121212' : '#FFFFFF'} />}
                      </Animated.View>
                    </TouchableOpacity>

                    <View style={styles.taskContent}>
                      <Text
                        style={[styles.taskTitle, { color: colors.text }, isCompleted && { textDecorationLine: 'line-through', color: colors.textMuted }]}
                        numberOfLines={2}
                      >
                        {item.title}
                      </Text>
                      <View style={styles.taskMeta}>
                        <Ionicons name="calendar-outline" size={11} color={colors.textMuted} />
                        <Text style={[styles.dueDate, { color: colors.textMuted }]}>{item.dueDate}</Text>
                        {!isCompleted && (
                          <View style={[styles.priorityBadge, { backgroundColor: pColors.badgeBg }]}>
                            <View style={[styles.priorityDot, { backgroundColor: pColors.dot }]} />
                            <Text style={[styles.priorityLabel, { color: pColors.badgeText }]}>{pColors.label}</Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <View style={styles.taskActions}>
                      <TouchableOpacity onPress={() => handleEditTask(item)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={styles.actionBtn}>
                        <Ionicons name="pencil-outline" size={16} color={colors.textMuted} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDeleteTask(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={styles.actionBtn}>
                        <Ionicons name="trash-outline" size={16} color={colors.error} />
                      </TouchableOpacity>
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
  safeArea: { flex: 1 },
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
    paddingBottom: 4,
  },
  headerTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  statsInfo: { flex: 1, marginLeft: 16 },
  statsTitle: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  statItem: { flexDirection: 'row', alignItems: 'center', marginRight: 12, marginBottom: 2 },
  statDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  statLabel: { fontSize: 11, fontWeight: '500' },
  formCard: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  formTitle: { fontSize: 14, fontWeight: '700', marginBottom: 10 },
  taskInput: {
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 14,
    fontSize: 14,
    borderWidth: 1,
  },
  formRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
  dateInput: {
    flex: 1,
    borderRadius: 10,
    height: 40,
    paddingHorizontal: 14,
    fontSize: 13,
    borderWidth: 1,
  },
  urgentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFA000',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  urgentBtnText: { fontSize: 11, fontWeight: '600', marginLeft: 4 },
  quickDates: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  quickDateChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 6,
    marginBottom: 6,
  },
  quickDateText: { fontSize: 11, fontWeight: '500' },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  cancelBtn: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  cancelBtnText: { fontSize: 12, fontWeight: '600' },
  saveBtn: { borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8 },
  saveBtnText: { fontSize: 12, fontWeight: '700', color: '#121212' },
  tabFilterRow: {
    marginTop: 12,
    marginHorizontal: 20,
  },
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(128,128,128,0.15)',
  },
  tabBtn: { paddingVertical: 10, marginRight: 20, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabText: { fontSize: 13, fontWeight: '600' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, marginTop: 8 },
  listContainer: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 6 },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 14,
    padding: 16,
    marginVertical: 5,
    borderWidth: 1,
  },
  checkboxTouch: {
    marginRight: 12,
    marginTop: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  taskContent: { flex: 1 },
  taskTitle: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
  taskMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 6, flexWrap: 'wrap' },
  dueDate: { fontSize: 11, marginLeft: 4, marginRight: 8 },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  priorityDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 4,
  },
  priorityLabel: { fontSize: 10, fontWeight: '600' },
  taskActions: { marginLeft: 8, alignItems: 'center', gap: 10 },
  actionBtn: { padding: 2 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
});
