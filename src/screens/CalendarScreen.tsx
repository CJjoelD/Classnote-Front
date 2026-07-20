import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { MainTabScreenProps } from '../navigation/types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { EmptyState } from '../components/EmptyState';
import { TimelineItem } from '../components/TimelineItem';
import { Skeleton } from '../components/Skeleton';
import { PressableScale } from '../components/PressableScale';
import { reminderService, taskService } from '../services/api';

interface CalendarEvent {
  id: string;
  type: 'clase' | 'tarea';
  title: string;
  time: string;
  location?: string;
  detail?: string;
  isUrgent?: boolean;
  dateKey: number;
}

interface EventGroup {
  label: string;
  events: CalendarEvent[];
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const DAY_NAMES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const DAY_FULL_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1;
}

function startOfDay(d: Date) {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

function daysBetween(a: Date, b: Date) {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(ms / 86400000);
}

function getEventDotColor(event: CalendarEvent, colors: any): string {
  if (event.isUrgent) return colors.error;
  if (event.type === 'clase') return colors.accent;
  return colors.pendingText;
}

export const CalendarScreen: React.FC<MainTabScreenProps<'Calendario'>> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();

  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDay, setSelectedDay] = useState(today.getDate());
  const [eventsData, setEventsData] = useState<Record<string, CalendarEvent[]>>({});
  const [loading, setLoading] = useState(true);

  const fetchCalendarData = async () => {
    try {
      const [reminders, tasks] = await Promise.all([
        reminderService.getReminders(),
        taskService.getTasks(),
      ]);

      const baseEvents: Record<string, CalendarEvent[]> = {};

      reminders.forEach((r: any, idx: number) => {
        const targetDay = (today.getDate() + (idx % 3));
        const key = targetDay.toString();
        if (!baseEvents[key]) baseEvents[key] = [];
        baseEvents[key].push({
          id: `rem-${r.id}`,
          type: 'clase',
          title: r.class?.title || 'Recordatorio IA',
          time: 'Clase Grabada',
          detail: r.text,
          isUrgent: r.type === 'urgent',
          dateKey: targetDay,
        });
      });

      tasks.forEach((t: any, idx: number) => {
        let targetDay = today.getDate();
        if (t.dueDate.toLowerCase().includes('hoy')) targetDay = today.getDate();
        else if (t.dueDate.toLowerCase().includes('maña')) targetDay = today.getDate() + 1;
        else targetDay = today.getDate() + (idx % 5);

        const key = targetDay.toString();
        if (!baseEvents[key]) baseEvents[key] = [];
        const exists = baseEvents[key].some((e: CalendarEvent) => e.title === t.title);
        if (!exists) {
          baseEvents[key].push({
            id: `tsk-${t.id}`,
            type: 'tarea',
            title: t.title,
            time: t.isUrgent ? '23:59 (Urgente)' : '23:59',
            detail: `Límite: ${t.dueDate}`,
            isUrgent: t.isUrgent,
            dateKey: targetDay,
          });
        }
      });

      setEventsData(baseEvents);
    } catch (error) {
      console.error('Error al poblar calendario:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchCalendarData();
    }, [])
  );

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
  const currentEvents = eventsData[selectedDay.toString()] || [];

  const navigateMonth = (direction: number) => {
    let newMonth = currentMonth + direction;
    let newYear = currentYear;
    if (newMonth < 0) { newMonth = 11; newYear--; }
    if (newMonth > 11) { newMonth = 0; newYear++; }
    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
    setSelectedDay(1);
  };

  const isToday = (day: number) => {
    return day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
  };

  const hasEvents = (day: number) => {
    return eventsData[day.toString()] && eventsData[day.toString()].length > 0;
  };

  const groupedEvents = useMemo<EventGroup[]>(() => {
    const allFlat: CalendarEvent[] = [];
    const todayDate = startOfDay(today);

    Object.entries(eventsData).forEach(([key, evts]) => {
      const dayNum = parseInt(key, 10);
      const evtDate = new Date(currentYear, currentMonth, dayNum);
      evts.forEach((e) => {
        allFlat.push({ ...e, dateKey: dayNum });
      });
    });

    const hoyEvents: CalendarEvent[] = [];
    const mananaEvents: CalendarEvent[] = [];
    const semanaEvents: CalendarEvent[] = [];
    const proximoEvents: CalendarEvent[] = [];

    allFlat.forEach((e) => {
      const evtDate = startOfDay(new Date(currentYear, currentMonth, e.dateKey));
      const diff = daysBetween(todayDate, evtDate);

      if (diff === 0) hoyEvents.push(e);
      else if (diff === 1) mananaEvents.push(e);
      else if (diff >= 2 && diff <= 6) semanaEvents.push(e);
      else if (diff >= 7) proximoEvents.push(e);
      else if (diff < 0 && diff >= -6) semanaEvents.push(e);
    });

    const groups: EventGroup[] = [];
    if (hoyEvents.length > 0) groups.push({ label: 'HOY', events: hoyEvents });
    if (mananaEvents.length > 0) groups.push({ label: 'MAÑANA', events: mananaEvents });
    if (semanaEvents.length > 0) groups.push({ label: 'ESTA SEMANA', events: semanaEvents });
    if (proximoEvents.length > 0) groups.push({ label: 'PRÓXIMAMENTE', events: proximoEvents });

    return groups;
  }, [eventsData, currentMonth, currentYear]);

  const totalGroupedEvents = groupedEvents.reduce((sum, g) => sum + g.events.length, 0);

  const renderCalendarGrid = () => {
    const rows: React.JSX.Element[] = [];
    let days: React.JSX.Element[] = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(<View key={`empty-${i}`} style={styles.dayCell} />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const selected = selectedDay === day;
      const todayCell = isToday(day);
      const hasEvt = hasEvents(day);

      days.push(
        <TouchableOpacity
          key={day}
          style={[
            styles.dayCell,
            selected && { backgroundColor: colors.accent, borderRadius: 22 },
            todayCell && !selected && [styles.todayCell, { borderColor: colors.accent }],
          ]}
          onPress={() => setSelectedDay(day)}
          activeOpacity={0.7}
        >
          <Text
            style={[
              styles.dayNumber,
              { color: selected ? '#121212' : colors.text },
              selected && styles.dayNumberSelected,
              todayCell && !selected && { color: colors.accent, fontWeight: '700' },
            ]}
          >
            {day}
          </Text>
          {hasEvt && !selected && (
            <View style={[styles.eventDot, { backgroundColor: colors.accent }]} />
          )}
        </TouchableOpacity>
      );

      if ((firstDay + day) % 7 === 0 || day === daysInMonth) {
        rows.push(
          <View key={`week-${rows.length}`} style={styles.weekRow}>
            {days}
          </View>
        );
        days = [];
      }
    }

    return rows;
  };

  const selectedDayName = DAY_FULL_NAMES[
    new Date(currentYear, currentMonth, selectedDay).getDay() === 0
      ? 6
      : new Date(currentYear, currentMonth, selectedDay).getDay() - 1
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.headerSection}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Calendario</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
            {totalGroupedEvents > 0
              ? `${totalGroupedEvents} evento${totalGroupedEvents > 1 ? 's' : ''} este mes`
              : `${MONTH_NAMES[currentMonth]} ${currentYear}`}
          </Text>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={() => navigateMonth(-1)} style={styles.navBtn} activeOpacity={0.7}>
              <Ionicons name="chevron-back" size={22} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.monthTitle, { color: colors.text }]}>
              {MONTH_NAMES[currentMonth]} {currentYear}
            </Text>
            <TouchableOpacity onPress={() => navigateMonth(1)} style={styles.navBtn} activeOpacity={0.7}>
              <Ionicons name="chevron-forward" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.dayHeaders}>
            {DAY_NAMES.map((name, i) => (
              <View key={i} style={styles.dayHeaderCell}>
                <Text style={[styles.dayHeaderText, { color: colors.textMuted }]}>{name}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.calendarGrid, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
            {renderCalendarGrid()}
          </View>

          <View style={styles.agendaSection}>
            <View style={styles.agendaHeader}>
              <View style={[styles.agendaDateCircle, { backgroundColor: colors.accent }]}>
                <Text style={styles.agendaDateNumber}>{selectedDay}</Text>
              </View>
              <View>
                <Text style={[styles.agendaDayName, { color: colors.text }]}>{selectedDayName}</Text>
                <Text style={[styles.agendaMonth, { color: colors.textMuted }]}>
                  {MONTH_NAMES[currentMonth]} {currentYear}
                </Text>
              </View>
              {currentEvents.length > 0 && (
                <View style={[styles.eventCount, { backgroundColor: colors.processingBg }]}>
                  <Text style={[styles.eventCountText, { color: colors.processingText }]}>
                    {currentEvents.length}
                  </Text>
                </View>
              )}
            </View>

            {loading ? (
              <View style={{ gap: 8, marginTop: 16 }}>
                <Skeleton width="100%" height={60} borderRadius={12} />
                <Skeleton width="100%" height={60} borderRadius={12} />
                <Skeleton width="80%" height={60} borderRadius={12} />
              </View>
            ) : groupedEvents.length === 0 ? (
              <View style={[styles.emptyDay, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
                <Ionicons name="sunny-outline" size={28} color={colors.textMuted} />
                <Text style={[styles.emptyDayText, { color: colors.textMuted }]}>Sin eventos este día</Text>
              </View>
            ) : (
              groupedEvents.map((group) => (
                <View key={group.label} style={styles.groupSection}>
                  <View style={styles.groupTitleRow}>
                    <View style={[styles.groupBar, { backgroundColor: colors.accent }]} />
                    <Text style={[styles.groupTitle, { color: colors.textMuted }]}>{group.label}</Text>
                    <View style={[styles.groupBadge, { backgroundColor: colors.processingBg }]}>
                      <Text style={[styles.groupBadgeText, { color: colors.processingText }]}>
                        {group.events.length}
                      </Text>
                    </View>
                  </View>
                  {group.events.map((event, index) => (
                    <PressableScale key={event.id} style={{ marginBottom: 4 }}>
                      <View style={styles.eventRow}>
                        <View style={[styles.eventDotLarge, { backgroundColor: getEventDotColor(event, colors) }]} />
                        <View style={styles.eventContent}>
                          <TimelineItem
                            time={event.time}
                            title={event.title}
                            subtitle={event.detail}
                            type={event.type}
                            isUrgent={event.isUrgent}
                            location={event.location}
                            isLast={index === group.events.length - 1}
                          />
                        </View>
                      </View>
                    </PressableScale>
                  ))}
                </View>
              ))
            )}
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 4,
  },
  headerTitle: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 12, marginTop: 2 },
  scrollContent: { paddingBottom: 20 },
  monthNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
  },
  navBtn: { padding: 8 },
  monthTitle: { fontSize: 17, fontWeight: '700' },
  dayHeaders: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  dayHeaderCell: { flex: 1, alignItems: 'center' },
  dayHeaderText: { fontSize: 11, fontWeight: '600' },
  calendarGrid: {
    marginHorizontal: 12,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
  },
  todayCell: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 22,
  },
  dayNumber: {
    fontSize: 13,
    fontWeight: '500',
  },
  dayNumberSelected: {
    fontWeight: '700',
  },
  eventDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 2,
  },
  agendaSection: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  agendaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  agendaDateCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  agendaDateNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#121212',
  },
  agendaDayName: {
    fontSize: 15,
    fontWeight: '600',
  },
  agendaMonth: {
    fontSize: 11,
    marginTop: 1,
  },
  eventCount: {
    marginLeft: 'auto',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventCountText: {
    fontSize: 12,
    fontWeight: '700',
  },
  groupSection: {
    marginTop: 20,
    marginBottom: 12,
  },
  groupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  groupBar: {
    width: 2,
    height: 14,
    borderRadius: 1,
    marginRight: 8,
  },
  groupTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  groupBadge: {
    marginLeft: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  groupBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  eventDotLarge: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 20,
    marginRight: 8,
  },
  eventContent: {
    flex: 1,
  },
  emptyDay: {
    borderRadius: 16,
    padding: 32,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyDayText: {
    fontSize: 13,
    marginTop: 8,
    fontWeight: '500',
  },
});
