import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Animated,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { MainTabScreenProps } from '../navigation/types';
import { PressableScale } from '../components/PressableScale';
import { EmptyState } from '../components/EmptyState';
import { Skeleton, SkeletonList } from '../components/Skeleton';
import { SectionHeader } from '../components/SectionHeader';
import { DeviceStatusCard } from '../components/DeviceStatusCard';
import { ClassNote, Task } from '../types';
import { deviceService, classService, taskService } from '../services/api';
import { getSmartTitle, getSmartSubtitle } from '../utils/classHelpers';

export const HomeScreen: React.FC<MainTabScreenProps<'Inicio'>> = ({ navigation }) => {
  const { userData } = useAuth();
  const { colors, isDark } = useTheme();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  const [refreshing, setRefreshing] = useState(false);
  const [deviceConnected, setDeviceConnected] = useState(false);
  const [recentClasses, setRecentClasses] = useState<ClassNote[]>([]);
  const [homeTasks, setHomeTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
    loadAll();
    const interval = setInterval(checkDevice, 15000);
    return () => clearInterval(interval);
  }, []);

  const checkDevice = async () => {
    try {
      const devices = await deviceService.getDevices();
      const box = devices.find(
        (d: any) => d.deviceId === 'ClassNote_Box_01' || d.name === 'ClassNote Box',
      );
      setDeviceConnected(box?.isOnline === true || box?.status === 'active');
    } catch {
      setDeviceConnected(false);
    }
  };

  const loadAll = async () => {
    try {
      const [classesData, tasksData] = await Promise.all([
        classService.getClasses().catch(() => []),
        taskService.getTasks().catch(() => []),
      ]);

      setRecentClasses(
        classesData.slice(0, 5).map((c: any) => ({
          id: c.id,
          title: c.title,
          date: c.date || 'Hoy',
          rawDate: c.createdAt || new Date().toISOString(),
          duration: c.duration || '--',
          status: c.status || 'Pendiente',
          summary: c.summary,
          keywords: c.keywords,
          createdAt: c.createdAt,
        })),
      );

      setHomeTasks(
        tasksData.slice(0, 6).map((t: any) => ({
          id: t.id,
          title: t.title,
          dueDate: t.dueDate || 'Sin fecha',
          isCompleted: t.isCompleted || false,
          isUrgent: t.isUrgent || false,
        })),
      );

      await checkDevice();
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const toggleHomeTask = async (id: string) => {
    const task = homeTasks.find((t) => t.id === id);
    if (!task) return;
    setHomeTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isCompleted: !t.isCompleted } : t)),
    );
    try {
      await taskService.toggleTaskStatus(id, !task.isCompleted);
    } catch {
      setHomeTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, isCompleted: task.isCompleted } : t)),
      );
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos días ☀';
    if (hour < 18) return 'Buenas tardes 🌤';
    return 'Buenas noches 🌙';
  };

  const totalMinutes = recentClasses.reduce((sum, c) => {
    const match = c.duration?.match(/(\d+)/);
    return sum + (match ? parseInt(match[1]) : 0);
  }, 0);

  const completedTasks = homeTasks.filter((t) => t.isCompleted).length;
  const pendingTasks = homeTasks.filter((t) => !t.isCompleted).length;
  const urgentTasks = homeTasks.filter((t) => !t.isCompleted && t.isUrgent).length;

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
  weekStart.setHours(0, 0, 0, 0);
  const weekClasses = recentClasses.filter((c) => {
    if (!c.rawDate) return false;
    return new Date(c.rawDate) >= weekStart;
  }).length;
  const totalTaskCount = completedTasks + pendingTasks;
  const weekCompleted = Math.min(
    100,
    Math.round((completedTasks / Math.max(1, totalTaskCount)) * 100),
  );

  const quickActions = [
    { icon: 'mic-outline' as const, label: 'Grabar', route: 'Grabar' as const },
    { icon: 'book-outline' as const, label: 'Clases', route: 'Clases' as const },
    { icon: 'document-text-outline' as const, label: 'Tareas', route: 'Tareas' as const },
    { icon: 'calendar-outline' as const, label: 'Calendario', route: 'Calendario' as const },
    { icon: 'settings-outline' as const, label: 'Perfil', route: 'Profile' as any },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[styles.logoCircle, { backgroundColor: colors.accent }]}>
              <Ionicons name="school" size={18} color={colors.textAccent} />
            </View>
            <Text style={[styles.appTitle, { color: colors.text }]}>ClassNote</Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.getParent()?.navigate('Profile')}
            style={styles.headerBtn}
          >
            <Ionicons name="person-circle-outline" size={26} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            <Skeleton width="45%" height={18} borderRadius={6} style={{ marginTop: 24 }} />
            <Skeleton width="70%" height={28} borderRadius={6} style={{ marginTop: 8 }} />
            <Skeleton width="55%" height={14} borderRadius={6} style={{ marginTop: 6 }} />
            <View style={styles.quickActionsRow}>
              {Array.from({ length: 5 }).map((_, i) => (
                <View key={i} style={styles.quickActionItem}>
                  <Skeleton width={48} height={48} borderRadius={14} />
                  <Skeleton width={32} height={8} borderRadius={4} style={{ marginTop: 4 }} />
                </View>
              ))}
            </View>
            <View style={styles.kpiRow}>
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} width="48%" height={88} borderRadius={12} />
              ))}
            </View>
            <SkeletonList count={3} />
          </ScrollView>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
            }
          >
            <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
              <View style={styles.heroSection}>
                <Text style={[styles.greeting, { color: colors.textMuted }]}>{getGreeting()}</Text>
                <Text style={[styles.userName, { color: colors.text }]}>
                  Bienvenido, {userData?.name || 'Estudiante'}
                </Text>
                <Text style={[styles.heroSubtitle, { color: colors.textMuted }]}>
                  Hoy tienes {recentClasses.length} clase{recentClasses.length !== 1 ? 's' : ''} y{' '}
                  {pendingTasks} tarea{pendingTasks !== 1 ? 's' : ''} pendiente
                  {pendingTasks !== 1 ? 's' : ''}
                </Text>
              </View>

              <View style={styles.quickActionsRow}>
                {quickActions.map((action) => (
                  <PressableScale
                    key={action.label}
                    onPress={() => navigation.getParent()?.navigate(action.route)}
                  >
                    <View style={styles.quickActionItem}>
                      <View style={[styles.quickActionIcon, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
                        <Ionicons name={action.icon} size={22} color={colors.accent} />
                      </View>
                      <Text style={[styles.quickActionLabel, { color: colors.textMuted }]}>{action.label}</Text>
                    </View>
                  </PressableScale>
                ))}
              </View>

              {(weekClasses > 0 || totalTaskCount > 0) && (
                <View style={[styles.weeklyCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
                  <View style={styles.weeklyHeader}>
                    <Ionicons name="stats-chart-outline" size={16} color={colors.accent} />
                    <Text style={[styles.weeklyTitle, { color: colors.text }]}>Esta semana</Text>
                  </View>
                  <View style={styles.weeklyRow}>
                    <View style={styles.weeklyStat}>
                      <Text style={[styles.weeklyStatValue, { color: colors.text }]}>{weekClasses}</Text>
                      <Text style={[styles.weeklyStatLabel, { color: colors.textMuted }]}>clases</Text>
                    </View>
                    <View style={[styles.weeklyDivider, { backgroundColor: colors.border }]} />
                    <View style={styles.weeklyStat}>
                      <Text style={[styles.weeklyStatValue, { color: colors.text }]}>{totalTaskCount}</Text>
                      <Text style={[styles.weeklyStatLabel, { color: colors.textMuted }]}>tareas</Text>
                    </View>
                    <View style={[styles.weeklyDivider, { backgroundColor: colors.border }]} />
                    <View style={styles.weeklyStat}>
                      <Text style={[styles.weeklyStatValue, { color: colors.accent }]}>{weekCompleted}%</Text>
                      <Text style={[styles.weeklyStatLabel, { color: colors.textMuted }]}>completado</Text>
                    </View>
                  </View>
                  <View style={[styles.weeklyProgressTrack, { backgroundColor: colors.surface }]}>
                    <View
                      style={[
                        styles.weeklyProgressFill,
                        { width: `${weekCompleted}%` as any, backgroundColor: colors.accent },
                      ]}
                    />
                  </View>
                </View>
              )}

              <View style={styles.kpiRow}>
                {[
                  {
                    icon: 'headset-outline' as const,
                    value: recentClasses.length.toString(),
                    label: 'Clases',
                    color: colors.accent,
                    badge: undefined,
                  },
                  {
                    icon: 'time-outline' as const,
                    value: `${totalMinutes}m`,
                    label: 'Grabado',
                    color: '#3D5AFE',
                    badge: undefined,
                  },
                  {
                    icon: 'checkbox-outline' as const,
                    value: pendingTasks.toString(),
                    label: 'Pendientes',
                    color: '#FFA000',
                    badge: urgentTasks > 0 ? `${urgentTasks}` : undefined,
                  },
                  {
                    icon: 'calendar-outline' as const,
                    value: '0',
                    label: 'Eventos',
                    color: '#9D4EDD',
                    badge: undefined,
                  },
                ].map((kpi, i) => (
                  <View
                    key={i}
                    style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}
                  >
                    <View style={[styles.kpiIconWrap, { backgroundColor: kpi.color + '15' }]}>
                      <Ionicons name={kpi.icon} size={18} color={kpi.color} />
                    </View>
                    <Text style={[styles.kpiValue, { color: colors.text }]}>{kpi.value}</Text>
                    <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>{kpi.label}</Text>
                    {kpi.badge && (
                      <View style={[styles.kpiBadge, { backgroundColor: '#FFA000' }]}>
                        <Text style={styles.kpiBadgeText}>{kpi.badge}</Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>

              <SectionHeader title="Dispositivo" icon="hardware-chip-outline" />
              <DeviceStatusCard
                isOnline={deviceConnected}
                lastSeen={deviceConnected ? 'En línea' : undefined}
                onRefresh={checkDevice}
              />

              {recentClasses.length > 0 && (
                <>
                  <SectionHeader
                    title="Última Clase"
                    icon="document-text-outline"
                    actionLabel="Ver todas"
                    onAction={() => navigation.navigate('Clases')}
                  />
                  {(() => {
                    const latest = recentClasses[0];
                    const title = getSmartTitle(latest as any);
                    const subtitle = getSmartSubtitle(latest as any);
                    const statusColor =
                      latest.status === 'Listo'
                        ? colors.accent
                        : latest.status === 'Procesando'
                          ? '#3D5AFE'
                          : '#FFA000';
                    return (
                      <PressableScale
                        onPress={() =>
                          latest.status === 'Listo' &&
                          (navigation as any).navigate('ClassDetail', {
                            classId: latest.id,
                            title,
                          })
                        }
                      >
                        <View
                          style={[
                            styles.latestCard,
                            { backgroundColor: colors.card, borderColor: colors.borderCard },
                          ]}
                        >
                          <View style={[styles.latestAccent, { backgroundColor: statusColor }]} />
                          <View style={styles.latestBody}>
                            <View style={styles.latestTop}>
                              <View
                                style={[
                                  styles.latestIconWrap,
                                  { backgroundColor: statusColor + '15' },
                                ]}
                              >
                                <Ionicons
                                  name={latest.status === 'Listo' ? 'document-text' : 'sync'}
                                  size={18}
                                  color={statusColor}
                                />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={[styles.latestTitle, { color: colors.text }]} numberOfLines={1}>
                                  {title}
                                </Text>
                                <Text style={[styles.latestMeta, { color: colors.textMuted }]}>{subtitle}</Text>
                              </View>
                              {latest.status !== 'Listo' && (
                                <View
                                  style={[styles.latestBadge, { backgroundColor: statusColor + '15' }]}
                                >
                                  <Text style={[styles.latestBadgeText, { color: statusColor }]}>
                                    {latest.status}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </View>
                        </View>
                      </PressableScale>
                    );
                  })()}
                </>
              )}

              <SectionHeader
                title="Tareas"
                icon="checkbox-outline"
                actionLabel="Ver todo"
                onAction={() => navigation.navigate('Tareas')}
              />
              {homeTasks.length > 0 ? (
                <View
                  style={[
                    styles.tasksCard,
                    { backgroundColor: colors.card, borderColor: colors.borderCard },
                  ]}
                >
                  {homeTasks.map((task, i) => (
                    <PressableScale key={task.id} onPress={() => toggleHomeTask(task.id)}>
                      <View
                        style={[
                          styles.taskRow,
                          i < homeTasks.length - 1 && {
                            borderBottomWidth: 0.5,
                            borderBottomColor: colors.border,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            task.isCompleted
                              ? { backgroundColor: colors.accent, borderColor: colors.accent }
                              : { borderColor: colors.textMuted },
                          ]}
                        >
                          {task.isCompleted && (
                            <Ionicons
                              name="checkmark"
                              size={12}
                              color={isDark ? '#121212' : '#FFFFFF'}
                            />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.taskTitle,
                            {
                              color: colors.text,
                            },
                            task.isCompleted && {
                              textDecorationLine: 'line-through',
                              color: colors.textMuted,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {task.title}
                        </Text>
                        {task.isUrgent && !task.isCompleted && <View style={styles.urgentDot} />}
                        <Text style={[styles.taskDate, { color: colors.textMuted }]}>{task.dueDate}</Text>
                      </View>
                    </PressableScale>
                  ))}
                </View>
              ) : (
                <EmptyState
                  icon="checkmark-done-circle-outline"
                  title="Sin tareas pendientes"
                  subtitle="Las tareas detectadas por IA aparecerán aquí"
                />
              )}

              {recentClasses.length > 1 && (
                <>
                  <SectionHeader
                    title="Actividad Reciente"
                    icon="time-outline"
                    actionLabel="Ver clases"
                    onAction={() => navigation.navigate('Clases')}
                  />
                  <View
                    style={[
                      styles.activityCard,
                      { backgroundColor: colors.card, borderColor: colors.borderCard },
                    ]}
                  >
                    {recentClasses.slice(1, 5).map((cls, i) => {
                      const title = getSmartTitle(cls as any);
                      const statusColor =
                        cls.status === 'Listo'
                          ? colors.accent
                          : cls.status === 'Procesando'
                            ? '#3D5AFE'
                            : '#FFA000';
                      return (
                        <PressableScale
                          key={cls.id}
                          onPress={() =>
                            cls.status === 'Listo' &&
                            (navigation as any).navigate('ClassDetail', {
                              classId: cls.id,
                              title,
                            })
                          }
                        >
                          <View
                            style={[
                              styles.activityRow,
                              i < 3 && {
                                borderBottomWidth: 0.5,
                                borderBottomColor: colors.border,
                              },
                            ]}
                          >
                            <View style={[styles.activityDot, { backgroundColor: statusColor }]} />
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.activityTitle, { color: colors.text }]} numberOfLines={1}>
                                {title}
                              </Text>
                              <Text style={[styles.activityMeta, { color: colors.textMuted }]}>
                                {cls.date} · {cls.duration}
                              </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={14} color={colors.textMuted} />
                          </View>
                        </PressableScale>
                      );
                    })}
                  </View>
                </>
              )}

              <View style={{ height: 40 }} />
            </Animated.View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    height: 52,
    borderBottomWidth: 0.5,
  },
  logoCircle: { width: 30, height: 30, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  appTitle: { fontSize: 18, fontWeight: '700', letterSpacing: -0.3 },
  headerBtn: { padding: 4, marginLeft: 8 },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  heroSection: { paddingTop: 20, paddingBottom: 4 },
  greeting: { fontSize: 13, fontWeight: '500' },
  userName: { fontSize: 26, fontWeight: '700', letterSpacing: -0.5, marginTop: 2 },
  heroSubtitle: { fontSize: 13, marginTop: 4 },

  quickActionsRow: {
    flexDirection: 'row',
    marginTop: 16,
    justifyContent: 'space-between',
  },
  quickActionItem: { alignItems: 'center', gap: 4 },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  quickActionLabel: { fontSize: 10, fontWeight: '600', marginTop: 4 },

  weeklyCard: { borderRadius: 14, borderWidth: 1, padding: 16, marginTop: 16 },
  weeklyHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  weeklyTitle: { fontSize: 14, fontWeight: '700' },
  weeklyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  weeklyStat: { alignItems: 'center' },
  weeklyStatValue: { fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  weeklyStatLabel: { fontSize: 11, fontWeight: '500', marginTop: 2 },
  weeklyDivider: { width: 1, height: 28 },
  weeklyProgressTrack: { height: 4, borderRadius: 2, marginTop: 14, overflow: 'hidden' },
  weeklyProgressFill: { height: '100%' as any, borderRadius: 2 },

  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 16, gap: 8 },
  kpiCard: { width: '48%' as any, borderRadius: 12, borderWidth: 1, padding: 12, alignItems: 'center', position: 'relative' },
  kpiIconWrap: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  kpiValue: { fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  kpiLabel: { fontSize: 10, fontWeight: '500', marginTop: 2 },
  kpiBadge: { position: 'absolute', top: 6, right: 6, width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  kpiBadgeText: { fontSize: 9, fontWeight: '700', color: '#121212' },

  latestCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  latestAccent: { height: 3, width: '100%' as any },
  latestBody: { padding: 14 },
  latestTop: { flexDirection: 'row', alignItems: 'center' },
  latestIconWrap: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  latestTitle: { fontSize: 14, fontWeight: '600' },
  latestMeta: { fontSize: 11, marginTop: 2 },
  latestBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  latestBadgeText: { fontSize: 9, fontWeight: '700' },

  tasksCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  taskRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
  checkbox: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  taskTitle: { fontSize: 13.5, fontWeight: '500', flex: 1 },
  taskDate: { fontSize: 10, fontWeight: '500', marginLeft: 8 },
  urgentDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#FFA000', marginRight: 8 },

  activityCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  activityRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
  activityDot: { width: 8, height: 8, borderRadius: 4, marginRight: 12 },
  activityTitle: { fontSize: 13, fontWeight: '500' },
  activityMeta: { fontSize: 10, marginTop: 2 },
});
