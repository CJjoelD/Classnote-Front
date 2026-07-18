import React, { useState, useEffect, useCallback } from 'react';
import {View,Text,StyleSheet,SafeAreaView,ScrollView,TouchableOpacity,ActivityIndicator,} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { MainTabScreenProps } from '../navigation/types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/Card';
import { reminderService, taskService } from '../services/api';

interface CalendarEvent {
  id: string;
  type: 'clase' | 'tarea';
  title: string;
  time: string;
  location?: string;
  detail?: string;
  isUrgent?: boolean;
}

export const CalendarScreen: React.FC<MainTabScreenProps<'Calendario'>> = () => {
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();

  // Configuración de los días de la semana del estudiante
  const daysOfWeek = [
    { label: 'L', date: '7', name: 'Lunes' },
    { label: 'M', date: '8', name: 'Martes' },
    { label: 'M', date: '9', name: 'Miércoles' },
    { label: 'J', date: '10', name: 'Jueves', isToday: true },
    { label: 'V', date: '11', name: 'Viernes' },
    { label: 'S', date: '12', name: 'Sábado' },
    { label: 'D', date: '13', name: 'Domingo' },
  ];

  const [selectedDay, setSelectedDay] = useState(daysOfWeek[3]); // Jueves por defecto
  const [eventsData, setEventsData] = useState<Record<string, CalendarEvent[]>>({});
  const [loading, setLoading] = useState(true);

  // Cargar tareas y recordatorios para mapear al calendario
  const fetchCalendarData = async () => {
    try {
      const [reminders, tasks] = await Promise.all([
        reminderService.getReminders(),
        taskService.getTasks(),
      ]);

      // Mock inicial base como de prueba
      const baseEvents: Record<string, CalendarEvent[]> = userRole === 'company' ? {
        '7': [
          { id: 'e1', type: 'clase', title: 'Reunión Scrum Ventas', time: '10:00 - 11:00', location: 'Sala de Juntas Principal' },
          { id: 'e2', type: 'clase', title: 'Alineación Desarrollo Sprint 3', time: '14:00 - 15:00', location: 'Canal de Slack / Meet' },
        ],
        '8': [
          { id: 'e3', type: 'clase', title: 'Comité de Marketing Q3', time: '09:00 - 10:30', location: 'Sala Creativa A' },
          { id: 'e4', type: 'tarea', title: 'Carlos: Finalizar API de carga', time: '18:00', detail: 'Sprint Backlog' },
        ],
        '9': [
          { id: 'e5', type: 'clase', title: 'Onboarding de Talento Humano', time: '10:00 - 11:00', location: 'Oficina de RH' },
          { id: 'e6', type: 'clase', title: 'Revisión Técnica de Arquitectura', time: '12:00 - 13:00', location: 'Sala de TI' },
        ],
        '10': [
          { id: 'e7', type: 'clase', title: 'Sincronización Semanal General', time: '14:00 - 15:00', location: 'Sala Virtual principal' },
          { id: 'e8', type: 'clase', title: 'Demo de Producto final', time: '16:00 - 17:00', location: 'Auditorio central' },
        ],
        '11': [
          { id: 'e10', type: 'clase', title: 'Sesión de Feedback 1 a 1', time: '09:00 - 10:00', location: 'Oficina Gerencia' },
        ],
        '12': [],
        '13': [],
      } : {
        '7': [
          { id: 'e1', type: 'clase', title: 'Estructuras de Datos', time: '10:00 - 11:30', location: 'Aula B-301' },
          { id: 'e2', type: 'clase', title: 'Programación OO', time: '14:00 - 15:30', location: 'Laboratorio de Cómputo C' },
        ],
        '8': [
          { id: 'e3', type: 'clase', title: 'Álgebra Lineal', time: '08:30 - 10:00', location: 'Aula A-102' },
          { id: 'e4', type: 'tarea', title: 'Entregar reporte Álgebra', time: '23:59', detail: 'Ejercicios de Matrices' },
        ],
        '9': [
          { id: 'e5', type: 'clase', title: 'Bases de Datos II', time: '10:00 - 11:30', location: 'Aula B-203' },
          { id: 'e6', type: 'clase', title: 'Cálculo Diferencial', time: '12:00 - 13:30', location: 'Aula C-104' },
        ],
        '10': [
          { id: 'e7', type: 'clase', title: 'Cálculo Diferencial', time: '14:00 - 15:30', location: 'Aula B-203' },
          { id: 'e8', type: 'clase', title: 'Programación Orientada a Objetos', time: '16:00 - 17:30', location: 'Lab. Sistemas' },
        ],
        '11': [
          { id: 'e10', type: 'clase', title: 'Ingeniería de Software', time: '08:30 - 10:00', location: 'Aula Virtual' },
        ],
        '12': [],
        '13': [],
      };

      // Mapear recordatorios reales
      reminders.forEach((r: any, idx: number) => {
        // Distribuir en días según el id para pruebas
        const targetDay = (10 + (idx % 3)).toString(); // e.g. 10, 11, 12
        if (!baseEvents[targetDay]) baseEvents[targetDay] = [];
        
        baseEvents[targetDay].push({
          id: `real-rem-${r.id}`,
          type: 'clase',
          title: r.class?.title || 'Recordatorio IA',
          time: 'Clase Grabada',
          detail: r.text,
          isUrgent: r.type === 'urgent',
        });
      });

      // Mapear tareas reales
      tasks.forEach((t: any, idx: number) => {
        // Encontrar día
        let targetDay = '10'; // Jueves por defecto
        if (t.dueDate.toLowerCase().includes('hoy')) targetDay = '10';
        else if (t.dueDate.toLowerCase().includes('maña')) targetDay = '11';
        else if (t.dueDate.toLowerCase().includes('12')) targetDay = '12';
        else if (t.dueDate.toLowerCase().includes('15') || idx % 2 === 0) targetDay = '12'; // Distribuir
        else targetDay = '8';

        if (!baseEvents[targetDay]) baseEvents[targetDay] = [];

        // Evitar duplicados
        const exists = baseEvents[targetDay].some((e) => e.title === t.title);
        if (!exists) {
          baseEvents[targetDay].push({
            id: `real-tsk-${t.id}`,
            type: 'tarea',
            title: t.title,
            time: t.isUrgent ? '23:59 (Urgente)' : '23:59',
            detail: `Límite: ${t.dueDate}`,
            isUrgent: t.isUrgent,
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

  const currentEvents = eventsData[selectedDay.date] || [];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.responsiveContainer}>
        <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {userRole === 'company' ? 'Calendario de Reuniones' : 'Calendario Escolar'}
        </Text>
        <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
          {userRole === 'company'
            ? 'Revisa las fechas límite de compromisos y reuniones programadas'
            : 'Revisa tus horarios de clases y fechas límite de entregas'}
        </Text>
      </View>

      {/* Spotify weekly header select bar */}
      <View style={[styles.weeklyBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {daysOfWeek.map((day) => {
          const isSelected = selectedDay.date === day.date;
          return (
            <TouchableOpacity
              key={day.date}
              onPress={() => setSelectedDay(day)}
              style={[
                styles.dayButton,
                isSelected && { backgroundColor: colors.accent },
                day.isToday && !isSelected && { borderWidth: 1, borderColor: colors.borderCard },
              ]}
              activeOpacity={0.7}
            >
              <Text style={[styles.dayLabel, { color: colors.textMuted }, isSelected && { color: '#121212' }]}>
                {day.label}
              </Text>
              <Text style={[styles.dayDate, { color: colors.text }, isSelected && { color: '#121212' }]}>
                {day.date}
              </Text>
              {day.isToday && !isSelected && <View style={[styles.todayIndicatorDot, { backgroundColor: colors.accent }]} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Selected day title indicator */}
      <View style={styles.selectedDayHeader}>
        <Ionicons name="calendar-outline" size={16} color={colors.accent} style={{ marginRight: 6 }} />
        <Text style={[styles.selectedDayText, { color: colors.text }]}>
          {selectedDay.name}, {selectedDay.date} de Abril
        </Text>
      </View>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.timelineContainer} showsVerticalScrollIndicator={false}>
          {currentEvents.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="sunny-outline" size={50} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.text }]}>
                {userRole === 'company'
                  ? 'No tienes compromisos ni reuniones registradas para este día.'
                  : 'No tienes clases ni tareas registradas para este día.'}
              </Text>
              <Text style={[styles.emptySubText, { color: colors.textMuted }]}>
                {userRole === 'company' ? '¡Todo al día!' : '¡Disfruta tu día libre!'}
              </Text>
            </View>
          ) : (
            currentEvents.map((event) => (
              <View key={event.id} style={styles.timelineItem}>
                {/* Left Hour Node */}
                <View style={styles.timelineLeft}>
                  <Text style={[styles.eventTimeText, { color: colors.textMuted }]}>{event.time}</Text>
                  <View
                    style={[
                      styles.timelineNode,
                      {
                        backgroundColor: event.type === 'clase' ? colors.accent : '#FFA000',
                        borderColor: colors.background,
                      },
                    ]}
                  />
                  <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />
                </View>

                {/* Event Card Info */}
                <Card variant="flat" style={styles.eventCard}>
                  <View style={styles.eventCardHeader}>
                    <View style={styles.typeBadgeRow}>
                      <Ionicons
                        name={event.type === 'clase' ? (userRole === 'company' ? 'briefcase-outline' : 'school-outline') : (userRole === 'company' ? 'checkbox-outline' : 'book-outline')}
                        size={14}
                        color={event.type === 'clase' ? colors.accent : '#FFA000'}
                        style={{ marginRight: 6 }}
                      />
                      <Text
                        style={[
                          styles.typeText,
                          { color: event.type === 'clase' ? colors.accent : '#FFA000' },
                        ]}
                      >
                        {event.type === 'clase'
                          ? (userRole === 'company' ? 'REUNIÓN' : 'CLASE')
                          : (userRole === 'company' ? 'ACUERDO' : 'TAREA')}
                      </Text>
                    </View>
                    {event.isUrgent && (
                      <View style={styles.urgentBadge}>
                        <Text style={styles.urgentText}>URGENTE</Text>
                      </View>
                    )}
                  </View>

                  <Text style={[styles.eventTitle, { color: colors.text }]}>{event.title}</Text>

                  {event.location && (
                    <View style={styles.metaRow}>
                      <Ionicons name="location-outline" size={13} color={colors.textMuted} style={{ marginRight: 4 }} />
                      <Text style={[styles.metaText, { color: colors.textMuted }]}>{event.location}</Text>
                    </View>
                  )}

                  {event.detail && (
                    <View style={styles.metaRow}>
                      <Ionicons name="information-circle-outline" size={13} color={colors.textMuted} style={{ marginRight: 4 }} />
                      <Text style={[styles.metaText, { color: colors.textMuted }]}>{event.detail}</Text>
                    </View>
                  )}
                </Card>
              </View>
            ))
          )}
        </ScrollView>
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
  weeklyBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 12,
    marginHorizontal: 20,
    padding: 10,
    borderWidth: 1,
  },
  dayButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 38,
    height: 52,
    borderRadius: 8,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  dayDate: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 4,
  },
  todayIndicatorDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    position: 'absolute',
    bottom: 4,
  },
  selectedDayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 8,
  },
  selectedDayText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  timelineContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  timelineItem: {
    flexDirection: 'row',
    marginVertical: 4,
  },
  timelineLeft: {
    width: 80,
    alignItems: 'flex-end',
    paddingRight: 16,
    paddingTop: 16,
  },
  eventTimeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  timelineNode: {
    width: 12,
    height: 12,
    borderRadius: 6,
    position: 'absolute',
    right: -6,
    top: 18,
    zIndex: 10,
    borderWidth: 2,
  },
  timelineLine: {
    width: 2,
    position: 'absolute',
    right: -1,
    top: 24,
    bottom: -20,
  },
  eventCard: {
    flex: 1,
    marginVertical: 4,
    marginLeft: 16,
    padding: 14,
  },
  eventCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeText: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  urgentBadge: {
    backgroundColor: '#FF3333',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  urgentText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: 'bold',
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    marginVertical: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaText: {
    fontSize: 12,
  },
  loaderContainer: {
    paddingVertical: 80,
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 12,
    textAlign: 'center',
  },
  emptySubText: {
    fontSize: 13,
    marginTop: 4,
  },
});
