import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { MainTabScreenProps } from '../navigation/types';
import { Card } from '../components/Card';
import { ClassNote, Task } from '../types';
import { LinearGradient } from 'expo-linear-gradient';

export const HomeScreen: React.FC<MainTabScreenProps<'Inicio'>> = ({ navigation }) => {
  const { userData, logout } = useAuth();
  const { theme, colors, toggleTheme, isDark } = useTheme();
  const [selectedDay, setSelectedDay] = useState<{ day: string; value: string } | null>({
    day: 'Miércoles',
    value: '1h 30m',
  });

  // Mock de Tareas del Inicio (Coincidiendo con la captura del usuario)
  const [homeTasks, setHomeTasks] = useState<Task[]>([
    { id: 't1', title: 'Verificar estado de sesión local', dueDate: 'Hoy', isCompleted: true, isUrgent: false },
    { id: 't2', title: 'Terminar Lab 2 - 15/4', dueDate: '15 abr', isCompleted: false, isUrgent: true },
    { id: 't3', title: 'Terminar Lab 2 - 15/4', dueDate: '15 abr', isCompleted: false, isUrgent: false },
    { id: 't4', title: 'Verificar estado de sesión local', dueDate: 'Mañana', isCompleted: false, isUrgent: false },
    { id: 't5', title: 'Verificar estado de sesión local', dueDate: '18 abr', isCompleted: false, isUrgent: false },
  ]);

  const toggleHomeTask = (id: string) => {
    setHomeTasks(prev =>
      prev.map(t => (t.id === id ? { ...t, isCompleted: !t.isCompleted } : t))
    );
  };

  // Datos para el gráfico de barras semanal (tiempo de grabación/estudio)
  const weeklyActivity = [
    { day: 'Lun', value: '45m', percentage: 50, fullName: 'Lunes' },
    { day: 'Mar', value: '30m', percentage: 33, fullName: 'Martes' },
    { day: 'Mié', value: '1h 30m', percentage: 100, fullName: 'Miércoles' },
    { day: 'Jue', value: '1h 12m', percentage: 80, fullName: 'Jueves' },
    { day: 'Vie', value: '0m', percentage: 0, fullName: 'Viernes' },
    { day: 'Sáb', value: '15m', percentage: 17, fullName: 'Sábado' },
    { day: 'Dom', value: '0m', percentage: 0, fullName: 'Domingo' },
  ];

  // Datos de materias para el Rendimiento
  const subjectsProgress = [
    { name: 'Bases de Datos II', progress: 85, color: '#1DB954', icon: 'server-outline' },
    { name: 'Estructuras de Datos', progress: 72, color: '#3D5AFE', icon: 'git-branch-outline' },
    { name: 'Ingeniería de Software', progress: 60, color: '#9D4EDD', icon: 'code-slash-outline' },
    { name: 'Cálculo Diferencial', progress: 45, color: '#FFA000', icon: 'calculator-outline' },
  ];

  // Mock de datos de clases recientes para coincidir con la captura del usuario
  const recentClasses: ClassNote[] = [
    {
      id: '1',
      title: 'Bases de Datos II',
      date: 'Hoy',
      rawDate: new Date().toISOString(),
      duration: '1h 12min',
      status: 'Listo',
      summary: 'Resumen del modelo relacional avanzado, normalización 3FN y optimización de índices B+Tree.',
      keywords: ['Normalización', 'B-Tree', 'Optimización', 'Base de datos'],
    },
    {
      id: '2',
      title: 'Ingeniería de Software',
      date: 'Ayer',
      rawDate: new Date(Date.now() - 86400000).toISOString(),
      duration: '58min',
      status: 'Procesando',
    },
    {
      id: '3',
      title: 'Estructuras de Datos',
      date: 'Lunes',
      rawDate: new Date(Date.now() - 86400000 * 3).toISOString(),
      duration: '1h 05min',
      status: 'Listo',
      summary: 'Análisis detallado de árboles B+, inserción, eliminación y balanceo de nodos.',
      keywords: ['Árboles B+', 'Estructuras no lineales', 'Balanceo'],
    },
    {
      id: '4',
      title: 'Cálculo Diferencial',
      date: 'Domingo',
      rawDate: new Date(Date.now() - 86400000 * 4).toISOString(),
      duration: '45min',
      status: 'Pendiente',
    },
  ];

  const getStatusBadgeStyle = (status: string) => {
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
        {/* Top Header Bar */}
        <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
          <View style={styles.brandContainer}>
            <Ionicons name="school" size={24} color={colors.accent} style={styles.brandIcon} />
            <Text style={[styles.appTitle, { color: colors.text }]}>ClassNote</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={toggleTheme} style={styles.headerIconBtn} activeOpacity={0.7}>
              <Ionicons
                name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={22}
                color={colors.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => (navigation as any).navigate('Profile')} style={styles.headerIconBtn} activeOpacity={0.7}>
              <Ionicons name="person-circle-outline" size={24} color={colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity onPress={logout} style={styles.headerIconBtn} activeOpacity={0.7}>
              <Ionicons name="log-out-outline" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {/* Welcome Block */}
          <View style={styles.welcomeSection}>
            <Text style={[styles.welcomeTitle, { color: colors.text }]}>Hola, {userData?.name || 'Joel'}</Text>
            <Text style={[styles.welcomeSubtitle, { color: colors.textMuted }]}>
              Jueves 10 abr · 3 clases grabadas hoy
            </Text>
          </View>

          {/* Large Spotify Pill Record Button */}
          <TouchableOpacity
            style={styles.recordPillButton}
            activeOpacity={0.9}
            onPress={() => navigation.navigate('Grabar')}
          >
            <LinearGradient
              colors={['#1ED760', '#1DB954']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.recordPillGradient}
            >
              <Ionicons name="mic" size={20} color="#121212" style={styles.pillIcon} />
              <Text style={styles.recordPillText}>Grabar nueva clase</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Unified Progreso & Estadísticas Card */}
          <Card variant="gradient" style={styles.combinedStatsCard}>
            <View style={styles.combinedCardRow}>
              {/* Left: Progress Circle */}
              <View style={styles.progressCircleContainer}>
                <View style={styles.circularContainer}>
                  <View style={[styles.outerRing, { borderColor: colors.accent, shadowColor: colors.accent }]}>
                    <View style={[styles.innerRing, { backgroundColor: colors.surface }]}>
                      <Text style={[styles.progressCirclePercentText, { color: colors.text }]}>78%</Text>
                    </View>
                  </View>
                </View>
                <Text style={[styles.progressCircleLabel, { color: colors.text }]}>Semestre</Text>
                <Text style={[styles.progressCircleSublabel, { color: colors.textMuted }]}>Completado</Text>
              </View>

              {/* Vertical Separator */}
              <View style={[styles.verticalSeparator, { backgroundColor: colors.border }]} />

              {/* Right: Key Stats Grid */}
              <View style={styles.statsGridCol}>
                <View style={styles.statsGridRow}>
                  <View style={[styles.statMiniCard, { 
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)'
                  }]}>
                    <View style={styles.statMiniHeader}>
                      <Ionicons name="headset-outline" size={16} color={colors.accent} />
                      <Text style={[styles.statMiniVal, { color: colors.text }]}>12</Text>
                    </View>
                    <Text style={[styles.statMiniLbl, { color: colors.textMuted }]}>Grabaciones</Text>
                  </View>
                  
                  <View style={[styles.statMiniCard, { 
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)'
                  }]}>
                    <View style={styles.statMiniHeader}>
                      <Ionicons name="time-outline" size={16} color="#3D5AFE" />
                      <Text style={[styles.statMiniVal, { color: colors.text }]}>8h</Text>
                    </View>
                    <Text style={[styles.statMiniLbl, { color: colors.textMuted }]}>Registrado</Text>
                  </View>
                </View>

                <View style={styles.statsGridRow}>
                  <View style={[styles.statMiniCard, { 
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)'
                  }]}>
                    <View style={styles.statMiniHeader}>
                      <Ionicons name="sparkles-outline" size={16} color="#9D4EDD" />
                      <Text style={[styles.statMiniVal, { color: colors.text }]}>12</Text>
                    </View>
                    <Text style={[styles.statMiniLbl, { color: colors.textMuted }]}>Resúmenes</Text>
                  </View>
                  
                  <View style={[styles.statMiniCard, { 
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)'
                  }]}>
                    <View style={styles.statMiniHeader}>
                      <Ionicons name="checkbox-outline" size={16} color="#FFA000" />
                      <Text style={[styles.statMiniVal, { color: colors.text }]}>5</Text>
                    </View>
                    <Text style={[styles.statMiniLbl, { color: colors.textMuted }]}>Tareas</Text>
                    <View style={[styles.urgentBadge, { backgroundColor: isDark ? 'rgba(255, 160, 0, 0.15)' : 'rgba(255, 160, 0, 0.1)' }]}>
                      <Text style={styles.urgentBadgeText}>2 urg</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
            
            {/* Elegant Horizontal Progress Bar */}
            <View style={styles.cardProgressFooter}>
              <View style={[styles.overallProgressBarTrack, { backgroundColor: colors.surface }]}>
                <View style={[styles.overallProgressBarFill, { width: '78%' }]}>
                  <LinearGradient
                    colors={isDark ? ['#1DB954', '#3D5AFE'] : ['#1DB954', '#70E697']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.fillGradient}
                  />
                </View>
              </View>
            </View>
          </Card>

          {/* AI Study Recommendations */}
          <Card variant="gradient" style={styles.aiCard}>
            <LinearGradient
              colors={isDark ? ['rgba(157, 78, 221, 0.12)', 'rgba(61, 90, 254, 0.06)'] : ['rgba(157, 78, 221, 0.06)', 'rgba(255, 255, 255, 0.9)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.aiHeader}>
              <Ionicons name="sparkles" size={20} color="#9D4EDD" />
              <Text style={[styles.aiTitle, { color: colors.text }]}>Recomendación de Inteligencia Artificial</Text>
            </View>
            <Text style={[styles.aiBody, { color: isDark ? '#D2D2D2' : '#495057' }]}>
              ¡Buen trabajo esta semana, Joel! Has registrado un <Text style={styles.aiHighlight}>15% más de audio</Text> de <Text style={styles.aiHighlight}>Bases de Datos II</Text>. Sin embargo, tu avance en <Text style={styles.aiHighlightWarning}>Cálculo Diferencial</Text> está en un 45% y tienes 2 tareas urgentes pendientes. Te sugerimos dedicarle al menos 45 min hoy.
            </Text>
          </Card>

          {/* Custom Activity Bar Chart */}
          <Card variant="gradient" style={styles.chartCard}>
            <View style={styles.chartHeader}>
              <View>
                <Text style={[styles.chartTitle, { color: colors.text }]}>Actividad de Grabación</Text>
                <Text style={[styles.chartSubtitle, { color: colors.textMuted }]}>Tiempo registrado esta semana</Text>
              </View>
              {selectedDay && (
                <View style={[styles.tooltipContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.tooltipText, { color: colors.textMuted }]}>
                    {selectedDay.day}: <Text style={{ color: colors.accent, fontWeight: 'bold' }}>{selectedDay.value}</Text>
                  </Text>
                </View>
              )}
            </View>

            {/* Bars Row */}
            <View style={styles.chartContainer}>
              {weeklyActivity.map((item, index) => {
                const isSelected = selectedDay?.day === item.fullName;
                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.barCol}
                    activeOpacity={0.8}
                    onPress={() => setSelectedDay({ day: item.fullName, value: item.value })}
                  >
                    <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${item.percentage}%`,
                            backgroundColor: colors.accent,
                            opacity: isSelected ? 1 : 0.6,
                            shadowColor: colors.accent,
                            shadowOpacity: isSelected ? 0.6 : 0,
                            shadowRadius: 6,
                            shadowOffset: { width: 0, height: 0 },
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.barLabel, { color: colors.textMuted }, isSelected && { color: colors.text, fontWeight: 'bold' }]}>
                      {item.day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Card>

          {/* Materia Tracker */}
          <Text style={[styles.sectionHeader, { color: colors.text }]}>Avance por Materia</Text>
          <Card variant="flat" style={styles.subjectCard}>
            {subjectsProgress.map((subject, index) => (
              <View key={index} style={styles.subjectRow}>
                <View style={styles.subjectInfo}>
                  <View style={styles.subjectNameContainer}>
                    <Ionicons name={subject.icon as any} size={16} color={subject.color} style={{ marginRight: 6 }} />
                    <Text style={[styles.subjectName, { color: colors.text }]}>{subject.name}</Text>
                  </View>
                  <Text style={[styles.subjectPercentage, { color: subject.color }]}>
                    {subject.progress}%
                  </Text>
                </View>
                <View style={[styles.progressBarTrack, { backgroundColor: colors.surface }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${subject.progress}%`,
                        backgroundColor: subject.color,
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </Card>

          {/* CARD: MIS TAREAS RÁPIDAS (As seen in mockup overlay) */}
          <Card variant="flat" style={styles.tasksCard}>
            <View style={styles.tasksCardHeader}>
              <Text style={[styles.tasksCardTitle, { color: colors.text }]}>Mis Tareas Rápidas</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Tareas')} activeOpacity={0.7}>
                <Text style={[styles.seeAllTasksText, { color: colors.accent }]}>Ver todo</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.tasksListContainer}>
              {homeTasks.map((task) => (
                <TouchableOpacity
                  key={task.id}
                  style={[styles.taskItemRow, { borderBottomColor: colors.border }]}
                  onPress={() => toggleHomeTask(task.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.taskItemLeft}>
                    <View
                      style={[
                        styles.taskCheckbox,
                        { borderColor: colors.textMuted },
                        task.isCompleted && {
                          backgroundColor: colors.accent,
                          borderColor: colors.accent,
                        },
                      ]}
                    >
                      {task.isCompleted && (
                        <Ionicons name="checkmark" size={12} color={isDark ? '#121212' : '#FFFFFF'} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.taskItemText,
                        { color: colors.text },
                        task.isCompleted && [styles.taskItemTextCompleted, { color: colors.textMuted }],
                      ]}
                      numberOfLines={1}
                    >
                      {task.title}
                    </Text>
                  </View>
                  <View style={styles.taskItemRight}>
                    {task.isCompleted ? (
                      <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
                    ) : task.isUrgent ? (
                      <Ionicons name="alert-circle" size={18} color="#FFA000" />
                    ) : (
                      <View style={styles.emptyIconPlaceholder} />
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* Recent Section list */}
          <View style={styles.recentSection}>
            <Text style={[styles.sectionHeader, { color: colors.text }]}>Grabaciones Recientes</Text>

            {recentClasses.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.8}
                onPress={() => {
                  if (item.status === 'Listo') {
                    (navigation as any).navigate('ClassDetail', { classId: item.id, title: item.title });
                  }
                }}
                style={[styles.recentItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <View style={styles.recentLeft}>
                  {/* Color Point Indicator */}
                  <View
                    style={[
                      styles.dotIndicator,
                      {
                        backgroundColor:
                          item.status === 'Listo'
                            ? colors.accent
                            : item.status === 'Procesando'
                            ? '#3D5AFE'
                            : '#FFA000',
                      },
                    ]}
                  />
                  <View>
                    <Text style={[styles.recentItemTitle, { color: colors.text }]}>{item.title}</Text>
                    <Text style={[styles.recentItemMeta, { color: colors.textMuted }]}>
                      {item.date} · {item.duration}
                    </Text>
                  </View>
                </View>

                {/* Status Badge */}
                <View style={[styles.statusBadge, getStatusBadgeStyle(item.status)]}>
                  <Text style={[styles.statusBadgeText, getStatusTextStyle(item.status)]}>
                    {item.status}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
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
    maxWidth: 600, // Elegant tablet/web column size
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 56,
    borderBottomWidth: 0.5,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandIcon: {
    marginRight: 8,
  },
  appTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconBtn: {
    padding: 6,
    marginLeft: 10,
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  welcomeSection: {
    marginVertical: 12,
  },
  welcomeTitle: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  welcomeSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  recordPillButton: {
    marginVertical: 14,
    borderRadius: 26,
    overflow: 'hidden',
    shadowColor: '#1DB954',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  recordPillGradient: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillIcon: {
    marginRight: 8,
  },
  recordPillText: {
    color: '#121212', // Black text
    fontSize: 16,
    fontWeight: 'bold',
  },
  dashboardTabs: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 4,
    marginVertical: 10,
    borderWidth: 1,
  },
  dashTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 6,
  },
  tabIcon: {
    marginRight: 6,
  },
  dashTabText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  gridContainer: {
    marginTop: 6,
    marginBottom: 10,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridCard: {
    flex: 0.485,
    padding: 14,
    height: 106,
    marginVertical: 6,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 26,
    fontWeight: 'bold',
    marginTop: 6,
  },
  statTitle: {
    fontSize: 12,
    fontWeight: '500',
  },
  statDetail: {
    fontSize: 10,
  },
  statDetailUrgent: {
    color: '#FFA000', // Amber/gold
    fontSize: 10,
    fontWeight: 'bold',
  },
  statDetailGreen: {
    fontSize: 10,
    fontWeight: '600',
  },
  tasksCard: {
    marginVertical: 10,
    padding: 16,
  },
  tasksCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tasksCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  seeAllTasksText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  tasksListContainer: {
    marginTop: 4,
  },
  taskItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  taskItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 0.85,
  },
  taskCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  taskItemText: {
    fontSize: 14,
    fontWeight: '500',
  },
  taskItemTextCompleted: {
    textDecorationLine: 'line-through',
  },
  taskItemRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    width: 24,
  },
  emptyIconPlaceholder: {
    width: 18,
    height: 18,
  },
  chartCard: {
    marginVertical: 10,
    padding: 18,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  chartSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  tooltipContainer: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  tooltipText: {
    fontSize: 11,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
    paddingTop: 10,
  },
  barCol: {
    alignItems: 'center',
    width: '12%',
  },
  barTrack: {
    height: 90,
    width: 14,
    borderRadius: 7,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 7,
  },
  barLabel: {
    fontSize: 10,
    marginTop: 8,
  },
  perfOverviewCard: {
    marginVertical: 10,
    padding: 18,
  },
  perfRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  perfLeft: {
    flex: 1,
    paddingRight: 10,
  },
  perfTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  perfSubtitle: {
    fontSize: 11,
    marginTop: 4,
    lineHeight: 15,
  },
  perfPercentText: {
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 10,
  },
  circularContainer: {
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 5,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  innerRing: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overallProgressBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 6,
  },
  overallProgressBarFill: {
    height: '100%',
    borderRadius: 4,
    overflow: 'hidden',
  },
  fillGradient: {
    flex: 1,
  },
  subjectCard: {
    marginVertical: 10,
    padding: 16,
  },
  subjectRow: {
    marginVertical: 8,
  },
  subjectInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  subjectNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subjectName: {
    fontSize: 13,
    fontWeight: '600',
  },
  subjectPercentage: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  aiCard: {
    marginVertical: 12,
    padding: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  aiTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  aiBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  aiHighlight: {
    color: '#9D4EDD',
    fontWeight: 'bold',
  },
  aiHighlightWarning: {
    color: '#FFA000',
    fontWeight: 'bold',
  },
  recentSection: {
    marginTop: 18,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 12,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
  },
  recentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dotIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  recentItemTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  recentItemMeta: {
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
  combinedStatsCard: {
    marginVertical: 10,
    padding: 16,
  },
  combinedCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressCircleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '32%',
  },
  progressCirclePercentText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  progressCircleLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 6,
    textAlign: 'center',
  },
  progressCircleSublabel: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 1,
  },
  verticalSeparator: {
    width: 1,
    height: '75%',
    marginHorizontal: 12,
  },
  statsGridCol: {
    flex: 1,
    justifyContent: 'space-between',
    paddingLeft: 4,
  },
  statsGridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },
  statMiniCard: {
    width: '48%',
    padding: 8,
    borderRadius: 8,
    borderWidth: 0.5,
    justifyContent: 'center',
    position: 'relative',
  },
  statMiniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statMiniVal: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  statMiniLbl: {
    fontSize: 10,
    fontWeight: '500',
    marginTop: 2,
  },
  urgentBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  urgentBadgeText: {
    fontSize: 8,
    fontWeight: 'bold',
  },
  cardProgressFooter: {
    marginTop: 14,
    width: '100%',
  },
});
