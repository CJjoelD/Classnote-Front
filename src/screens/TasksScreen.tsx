import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { MainTabScreenProps } from '../navigation/types';
import { TaskItem } from '../components/TaskItem';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/Card';
import { taskService } from '../services/api';
import { Task } from '../types';

export const TasksScreen: React.FC<MainTabScreenProps<'Tareas'>> = () => {
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'pending' | 'completed'>('pending');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('Hoy');
  const [isUrgent, setIsUrgent] = useState(false);
  const [tasksList, setTasksList] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Cargar lista de tareas del backend
  const fetchTasks = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const data = await taskService.getTasks();
      setTasksList(data);
    } catch (error) {
      console.error('Error al cargar tareas en pantalla:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Recargar al abrir pestaña
  useFocusEffect(
    useCallback(() => {
      fetchTasks(tasksList.length === 0);
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTasks(false);
  };

  // Marcar/Desmarcar tarea
  const handleToggleTask = async (id: string) => {
    const task = tasksList.find((t) => t.id === id);
    if (!task) return;

    try {
      // Optimistic Update
      setTasksList((prev) =>
        prev.map((t) => (t.id === id ? { ...t, isCompleted: !t.isCompleted } : t))
      );
      
      await taskService.toggleTaskStatus(id, !task.isCompleted);
    } catch (error) {
      console.error('Error al actualizar tarea:', error);
      fetchTasks(false);
    }
  };

  // Crear o editar tarea
  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) {
      Alert.alert('Falta Información', 'Ingresa la descripción de la tarea o compromiso.');
      return;
    }

    try {
      if (editingTaskId) {
        // Modo Edición
        const response = await taskService.updateTask(editingTaskId, {
          title: newTaskTitle,
          isUrgent,
          dueDate: taskDueDate,
        });

        // Actualizar lista local
        setTasksList((prev) =>
          prev.map((t) => (t.id === editingTaskId ? response : t))
        );

        // Resetear formulario
        setNewTaskTitle('');
        setIsUrgent(false);
        setTaskDueDate('Hoy');
        setEditingTaskId(null);

        Alert.alert('Tarea Actualizada', 'Los cambios se han guardado con éxito.');
      } else {
        // Modo Creación
        const response = await taskService.addTask(newTaskTitle, isUrgent, taskDueDate);
        setTasksList([response, ...tasksList]);
        setNewTaskTitle('');
        setIsUrgent(false);
        setTaskDueDate('Hoy');
        
        Alert.alert(
          userRole === 'company' ? 'Compromiso Creado' : 'Tarea Creada',
          userRole === 'company'
            ? 'Se agregó tu nuevo compromiso empresarial.'
            : 'Se agregó tu nueva actividad escolar.'
        );
      }
    } catch (error) {
      console.error('Error al guardar tarea:', error);
      Alert.alert('Error', 'No pudimos procesar la solicitud en el servidor.');
    }
  };

  // Eliminar tarea física
  const handleDeleteTask = (id: string) => {
    Alert.alert(
      'Eliminar tarea',
      '¿Estás seguro de que deseas eliminar esta tarea de forma permanente?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              // Optimistic Update
              setTasksList((prev) => prev.filter((t) => t.id !== id));
              await taskService.deleteTask(id);
            } catch (error) {
              console.error('Error al eliminar la tarea:', error);
              Alert.alert('Error', 'No se pudo borrar la tarea en el servidor.');
              fetchTasks(false);
            }
          },
        },
      ]
    );
  };

  // Iniciar modo edición
  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setNewTaskTitle(task.title);
    setIsUrgent(task.isUrgent);
    setTaskDueDate(task.dueDate);
  };

  // Cancelar modo edición
  const handleCancelEdit = () => {
    setEditingTaskId(null);
    setNewTaskTitle('');
    setIsUrgent(false);
    setTaskDueDate('Hoy');
  };

  const pendingTasks = tasksList.filter((t) => !t.isCompleted);
  const completedTasks = tasksList.filter((t) => t.isCompleted);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.responsiveContainer}>
        <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {userRole === 'company' ? 'Compromisos y Acuerdos' : 'Tareas del Semestre'}
        </Text>
        <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
          {userRole === 'company'
            ? 'Organiza los pendientes y responsables de tus reuniones'
            : 'Organiza tus entregas detectadas por IA y creadas por ti'}
        </Text>
      </View>

      {/* Spotify Input for adding new task */}
      <Card variant="flat" style={styles.addTaskCard}>
        <Text style={[styles.formTitle, { color: colors.text }]}>
          {editingTaskId 
            ? (userRole === 'company' ? 'Editar Compromiso' : 'Editar Tarea')
            : (userRole === 'company' ? 'Nuevo Compromiso' : 'Nueva Tarea')
          }
        </Text>

        <TextInput
          placeholder={userRole === 'company' ? 'Descripción del compromiso (ej: Juan: Reporte)...' : 'Descripción de la tarea (ej: Terminar Lab)...'}
          placeholderTextColor={colors.textMuted}
          value={newTaskTitle}
          onChangeText={setNewTaskTitle}
          style={[styles.taskInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderCard }]}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          onSubmitEditing={handleAddTask}
          returnKeyType="done"
        />

        {/* Campo de Fecha */}
        <View style={styles.dateInputRow}>
          <Ionicons name="calendar-outline" size={16} color={colors.textMuted} style={{ marginRight: 6 }} />
          <TextInput
            placeholder="Fecha de entrega (ej: Hoy, Mañana, 18 abr)..."
            placeholderTextColor={colors.textMuted}
            value={taskDueDate}
            onChangeText={setTaskDueDate}
            style={[styles.taskInput, { flex: 1, backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderCard, height: 38 }]}
            keyboardAppearance={isDark ? 'dark' : 'light'}
          />
        </View>

        {/* Accesos rápidos de fecha */}
        <View style={styles.quickDatesRow}>
          {['Hoy', 'Mañana', 'Esta semana', 'Próxima'].map((d) => (
            <TouchableOpacity
              key={d}
              onPress={() => setTaskDueDate(d)}
              style={[
                styles.quickDateBadge,
                { backgroundColor: colors.surface, borderColor: colors.border },
                taskDueDate === d && { borderColor: colors.accent, backgroundColor: isDark ? '#1C2E21' : '#EAF7EE' }
              ]}
              activeOpacity={0.7}
            >
              <Text style={[styles.quickDateText, { color: colors.textMuted }, taskDueDate === d && { color: colors.accent }]}>
                {d}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.addTaskOptions}>
          <TouchableOpacity
            style={[
              styles.urgentToggle,
              { borderColor: '#FFA000' },
              isUrgent && { backgroundColor: '#FFA000' }
            ]}
            onPress={() => setIsUrgent(!isUrgent)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isUrgent ? 'alert-circle' : 'alert-circle-outline'}
              size={18}
              color={isUrgent ? '#121212' : '#FFA000'}
            />
            <Text style={[styles.urgentToggleText, { color: '#FFA000' }, isUrgent && { color: '#121212' }]}>
              {userRole === 'company' ? 'Prioritario' : 'Urgente'}
            </Text>
          </TouchableOpacity>

          <View style={styles.actionButtonsCol}>
            {editingTaskId ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity
                  style={[styles.cancelEditBtn, { borderColor: colors.border }]}
                  onPress={handleCancelEdit}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.cancelEditBtnText, { color: colors.textMuted }]}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, { backgroundColor: colors.accent }]}
                  onPress={handleAddTask}
                  activeOpacity={0.7}
                >
                  <Ionicons name="checkmark" size={20} color={isDark ? '#121212' : '#FFFFFF'} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: colors.accent }]}
                onPress={handleAddTask}
                activeOpacity={0.7}
              >
                <Ionicons name="add" size={24} color={isDark ? '#121212' : '#FFFFFF'} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Card>

      {/* Tabs list toggle */}
      <View style={[styles.tabsRow, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => setActiveTab('pending')}
          style={[styles.tabBtn, activeTab === 'pending' && { borderBottomColor: colors.accent }]}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, { color: colors.textMuted }, activeTab === 'pending' && { color: colors.text }]}>
            Pendientes ({pendingTasks.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('completed')}
          style={[styles.tabBtn, activeTab === 'completed' && { borderBottomColor: colors.accent }]}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabText, { color: colors.textMuted }, activeTab === 'completed' && { color: colors.text }]}>
            Completadas ({completedTasks.length})
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.loaderText, { color: colors.textMuted }]}>Cargando tus pendientes...</Text>
        </View>
      ) : (
        <FlatList
          data={activeTab === 'pending' ? pendingTasks : completedTasks}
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
                name={activeTab === 'pending' ? 'checkmark-done-circle-outline' : 'checkbox-outline'}
                size={60}
                color={colors.textMuted}
              />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {activeTab === 'pending'
                  ? '¡Felicidades! No tienes tareas pendientes.'
                  : 'Aún no has completado ninguna tarea.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TaskItem
              task={item}
              onToggle={handleToggleTask}
              onEdit={handleEditTask}
              onDelete={handleDeleteTask}
            />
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
  addTaskCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 12,
  },
  taskInput: {
    borderRadius: 6,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 14,
    borderWidth: 1,
  },
  addTaskOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  urgentToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  urgentToggleText: {
    fontSize: 11,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginHorizontal: 20,
    marginBottom: 10,
  },
  tabBtn: {
    paddingVertical: 12,
    marginRight: 24,
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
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
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  formTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    opacity: 0.9,
  },
  dateInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  quickDatesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    marginBottom: 4,
  },
  quickDateBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 6,
  },
  quickDateText: {
    fontSize: 11,
    fontWeight: '500',
  },
  actionButtonsCol: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelEditBtn: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    height: 36,
    justifyContent: 'center',
  },
  cancelEditBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  saveBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
