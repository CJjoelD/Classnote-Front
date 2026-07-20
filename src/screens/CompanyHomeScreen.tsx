import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { Card } from '../components/Card';
import { LinearGradient } from 'expo-linear-gradient';

// Tipo de minuta corporativa para coincidir con la estructura de ClassNote
interface MeetingMinute {
  id: string;
  title: string;
  department: string;
  date: string;
  duration: string;
  status: 'Listo' | 'Procesando' | 'Pendiente';
  color: string;
}

export const CompanyHomeScreen: React.FC = () => {
  const { userData, logout } = useAuth();
  const { theme, colors, toggleTheme, isDark } = useTheme();
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState<'overview' | 'departments'>('overview');
  const [selectedDept, setSelectedDept] = useState<{ name: string; hours: string } | null>({
    name: 'Tecnología',
    hours: '20 horas',
  });

  // Datos del gráfico de barras por departamento
  const departmentsData = [
    { name: 'Tec', hours: '20h', percentage: 100, fullName: 'Tecnología', color: '#3D5AFE' },
    { name: 'Ven', hours: '15h', percentage: 75, fullName: 'Ventas', color: '#1DB954' },
    { name: 'RH', hours: '8h', percentage: 40, fullName: 'Recursos Humanos', color: '#9D4EDD' },
    { name: 'Mkt', hours: '5h', percentage: 25, fullName: 'Marketing', color: '#FFA000' },
  ];

  // Historial de minutas de reunión corporativas
  const meetingMinutes: MeetingMinute[] = [
    {
      id: '1',
      title: 'Sincronización Semanal de Sprint',
      department: 'Tecnología',
      date: 'Hoy · 10:30 AM',
      duration: '45min',
      status: 'Listo',
      color: '#3D5AFE',
    },
    {
      id: '2',
      title: 'Presentación de Resultados Q2',
      department: 'Ventas',
      date: 'Hoy · 9:00 AM',
      duration: '1h 10min',
      status: 'Listo',
      color: '#1DB954',
    },
    {
      id: '3',
      title: 'Entrevistas de Onboarding',
      department: 'Recursos Humanos',
      date: 'Ayer',
      duration: '55min',
      status: 'Procesando',
      color: '#9D4EDD',
    },
    {
      id: '4',
      title: 'Alineación de Campaña Digital',
      department: 'Marketing',
      date: 'Lunes 25 may',
      duration: '1h 05min',
      status: 'Listo',
      color: '#FFA000',
    },
  ];

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'Listo':
        return { backgroundColor: colors.successBg };
      case 'Procesando':
        return { backgroundColor: colors.processingBg };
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
            <Ionicons name="briefcase" size={24} color={colors.accent} style={styles.brandIcon} />
            <Text style={[styles.appTitle, { color: colors.text }]}>ClassNote <Text style={styles.brandAccent}>Enterprise</Text></Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={toggleTheme} style={styles.headerIconBtn} activeOpacity={0.7}>
              <Ionicons
                name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={22}
                color={colors.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => (navigation as any).navigate('CompanyAdmin')} style={styles.headerIconBtn} activeOpacity={0.7}>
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
            <Text style={[styles.welcomeTitle, { color: colors.text }]}>{userData?.name || 'Microsoft Innovación'}</Text>
            <Text style={[styles.welcomeSubtitle, { color: colors.textMuted }]}>Panel Administrativo · Cuenta Corporativa</Text>
          </View>

          {/* Quick Stats Summary Grid (4 Cards) */}
          <View style={styles.gridContainer}>
            <View style={styles.gridRow}>
              <Card style={styles.gridCard} variant="flat">
                <View style={styles.cardHeader}>
                  <Ionicons name="videocam-outline" size={20} color={colors.accent} />
                  <Text style={[styles.statDetail, { color: colors.textMuted }]}>Mensual</Text>
                </View>
                <Text style={[styles.statNumber, { color: colors.text }]}>48</Text>
                <Text style={[styles.statTitle, { color: colors.textMuted }]}>Sesiones Grabadas</Text>
              </Card>

              <Card style={styles.gridCard} variant="flat">
                <View style={styles.cardHeader}>
                  <Ionicons name="people-outline" size={20} color="#3D5AFE" />
                  <Text style={[styles.statDetail, { color: colors.textMuted }]}>Activos</Text>
                </View>
                <Text style={[styles.statNumber, { color: colors.text }]}>24</Text>
                <Text style={[styles.statTitle, { color: colors.textMuted }]}>Colaboradores</Text>
              </Card>
            </View>

            <View style={styles.gridRow}>
              <Card style={styles.gridCard} variant="flat">
                <View style={styles.cardHeader}>
                  <Ionicons name="document-text-outline" size={20} color="#9D4EDD" />
                  <Text style={[styles.statDetail, { color: colors.textMuted }]}>Minutas</Text>
                </View>
                <Text style={[styles.statNumber, { color: colors.text }]}>32h</Text>
                <Text style={[styles.statTitle, { color: colors.textMuted }]}>Audio Procesado</Text>
              </Card>

              <Card style={styles.gridCard} variant="flat">
                <View style={styles.cardHeader}>
                  <Ionicons name="speedometer-outline" size={20} color="#FFA000" />
                  <Text style={styles.statDetailUrgent}>Límite</Text>
                </View>
                <Text style={[styles.statNumber, { color: colors.text }]}>84%</Text>
                <Text style={[styles.statTitle, { color: colors.textMuted }]}>Consumo de Cuota</Text>
              </Card>
            </View>
          </View>

          {/* Tab Switcher for Enterprise Dashboard */}
          <View style={[styles.dashboardTabs, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity
              onPress={() => setActiveTab('overview')}
              style={[
                styles.dashTab,
                activeTab === 'overview' && { backgroundColor: isDark ? '#282828' : '#E9ECEF' },
              ]}
              activeOpacity={0.8}
            >
              <Ionicons
                name="business"
                size={16}
                color={activeTab === 'overview' ? colors.accent : colors.textMuted}
                style={styles.tabIcon}
              />
              <Text style={[styles.dashTabText, { color: colors.textMuted }, activeTab === 'overview' && { color: colors.text }]}>
                Minutas y Cuota
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('departments')}
              style={[
                styles.dashTab,
                activeTab === 'departments' && { backgroundColor: isDark ? '#282828' : '#E9ECEF' },
              ]}
              activeOpacity={0.8}
            >
              <Ionicons
                name="pie-chart"
                size={16}
                color={activeTab === 'departments' ? colors.accent : colors.textMuted}
                style={styles.tabIcon}
              />
              <Text style={[styles.dashTabText, { color: colors.textMuted }, activeTab === 'departments' && { color: colors.text }]}>
                Áreas y Equipos
              </Text>
            </TouchableOpacity>
          </View>

          {/* TAB 1: OVERVIEW & LIMIT METER */}
          {activeTab === 'overview' && (
            <View>
              {/* API limits meter card */}
              <Card variant="gradient" style={styles.limitCard}>
                <View style={styles.limitHeader}>
                  <View>
                    <Text style={[styles.limitTitle, { color: colors.text }]}>Consumo de Créditos IA</Text>
                    <Text style={[styles.limitSubtitle, { color: colors.textMuted }]}>Tiempo de transcripción del equipo mensual</Text>
                  </View>
                  <Text style={styles.limitPercentText}>84%</Text>
                </View>

                {/* Progress bar container */}
                <View style={[styles.overallProgressBarTrack, { backgroundColor: colors.surface }]}>
                  <View style={[styles.overallProgressBarFill, { width: '84%' }]}>
                    <LinearGradient
                      colors={['#1DB954', '#FFA000']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.fillGradient}
                    />
                  </View>
                </View>
                <View style={styles.limitFooter}>
                  <Text style={[styles.limitFooterText, { color: colors.textMuted }]}>Usado: <Text style={{ color: colors.text, fontWeight: '600' }}>4,200 min</Text></Text>
                  <Text style={[styles.limitFooterText, { color: colors.textMuted }]}>Total del Plan: <Text style={{ color: colors.accent, fontWeight: '600' }}>5,000 min</Text></Text>
                </View>
              </Card>

              {/* Recent Meetings List */}
              <Text style={[styles.sectionHeader, { color: colors.text }]}>Reuniones Recientes del Equipo</Text>
              {meetingMinutes.map((minute) => (
                <View key={minute.id} style={[styles.meetingItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.meetingLeft}>
                    {/* Circle indicators representing the department colors */}
                    <View style={[styles.meetingIconCircle, { backgroundColor: minute.color }]} />
                    <View style={styles.meetingInfo}>
                      <Text style={[styles.meetingTitleText, { color: colors.text }]}>{minute.title}</Text>
                      <View style={styles.meetingMeta}>
                        <Text style={[styles.meetingDeptText, { color: colors.textMuted }]}>{minute.department}</Text>
                        <Text style={[styles.bulletSeparator, { color: colors.textMuted }]}>·</Text>
                        <Text style={[styles.meetingTimeText, { color: colors.textMuted }]}>{minute.date} ({minute.duration})</Text>
                      </View>
                    </View>
                  </View>

                  {/* Status Badge */}
                  <View style={[styles.statusBadge, getStatusBadgeStyle(minute.status)]}>
                    <Text style={[styles.statusBadgeText, getStatusTextStyle(minute.status)]}>
                      {minute.status}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* TAB 2: DEPARTMENTS AND ANALYTICS */}
          {activeTab === 'departments' && (
            <View>
              {/* Meeting Activity by Department Bar Chart */}
              <Card variant="gradient" style={styles.chartCard}>
                <View style={styles.chartHeader}>
                  <View>
                    <Text style={[styles.chartTitle, { color: colors.text }]}>Horas por Departamento</Text>
                    <Text style={[styles.chartSubtitle, { color: colors.textMuted }]}>Grabación y análisis del mes en curso</Text>
                  </View>
                  {selectedDept && (
                    <View style={[styles.tooltipContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Text style={[styles.tooltipText, { color: colors.textMuted }]}>
                        {selectedDept.name}: <Text style={{ color: colors.accent, fontWeight: 'bold' }}>{selectedDept.hours}</Text>
                      </Text>
                    </View>
                  )}
                </View>

                {/* Custom Bar Chart for Departments */}
                <View style={styles.chartContainer}>
                  {departmentsData.map((dept, index) => {
                    const isSelected = selectedDept?.name === dept.fullName;
                    return (
                      <TouchableOpacity
                        key={index}
                        style={styles.barCol}
                        activeOpacity={0.8}
                        onPress={() => setSelectedDept({ name: dept.fullName, hours: dept.hours })}
                      >
                        <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
                          <View
                            style={[
                              styles.barFill,
                              {
                                height: `${dept.percentage}%`,
                                backgroundColor: dept.color,
                                opacity: isSelected ? 1 : 0.6,
                                shadowColor: dept.color,
                                shadowOpacity: isSelected ? 0.6 : 0,
                                shadowRadius: 6,
                                shadowOffset: { width: 0, height: 0 },
                              },
                            ]}
                          />
                        </View>
                        <Text style={[styles.barLabel, { color: colors.textMuted }, isSelected && { color: colors.text, fontWeight: 'bold' }]}>
                          {dept.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Card>

              {/* Department breakdown card */}
              <Text style={[styles.sectionHeader, { color: colors.text }]}>Resumen de Equipos Activos</Text>
              <Card variant="flat" style={styles.deptOverviewCard}>
                {departmentsData.map((dept, index) => (
                  <View key={index} style={styles.deptProgressRow}>
                    <View style={styles.deptProgressHeader}>
                      <View style={styles.deptNameContainer}>
                        <View style={[styles.smallIndicatorCircle, { backgroundColor: dept.color }]} />
                        <Text style={[styles.deptNameText, { color: colors.text }]}>{dept.fullName}</Text>
                      </View>
                      <Text style={[styles.deptHoursText, { color: dept.color }]}>
                        {dept.hours} grabadas
                      </Text>
                    </View>
                    <View style={[styles.progressBarTrack, { backgroundColor: colors.surface }]}>
                      <View
                        style={[
                          styles.progressBarFill,
                          {
                            width: `${dept.percentage}%`,
                            backgroundColor: dept.color,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </Card>

              {/* Corporate AI insights recommendations */}
              <Card variant="gradient" style={styles.aiCard}>
                <LinearGradient
                  colors={isDark ? ['rgba(157, 78, 221, 0.1)', 'rgba(61, 90, 254, 0.05)'] : ['rgba(157, 78, 221, 0.05)', 'rgba(255, 255, 255, 0.9)']}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.aiHeader}>
                  <Ionicons name="sparkles" size={20} color="#9D4EDD" />
                  <Text style={[styles.aiTitle, { color: colors.text }]}>AI Insights para la Organización</Text>
                </View>
                <Text style={[styles.aiBody, { color: isDark ? '#D2D2D2' : '#495057' }]}>
                  El equipo de <Text style={styles.aiHighlight}>Tecnología</Text> incrementó sus horas de minutas en un <Text style={styles.aiHighlight}>20%</Text> esta semana. Recomendamos configurar la plantilla de <Text style={styles.aiHighlightWarning}>"Reunión de Sincronización Corta"</Text> en ClassNote para optimizar el tiempo laboral de los ingenieros y recortar un estimado de 4 horas de juntas a la semana.
                </Text>
              </Card>
            </View>
          )}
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
  brandAccent: {
    fontSize: 14,
    fontWeight: 'normal',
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
  limitCard: {
    marginVertical: 10,
    padding: 18,
  },
  limitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  limitTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  limitSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  limitPercentText: {
    color: '#FFA000',
    fontSize: 24,
    fontWeight: 'bold',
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
  limitFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  limitFooterText: {
    fontSize: 11,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 18,
    marginBottom: 12,
  },
  meetingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
  },
  meetingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  meetingIconCircle: {
    width: 8,
    height: 36,
    borderRadius: 4,
    marginRight: 12,
  },
  meetingInfo: {
    flex: 1,
  },
  meetingTitleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  meetingMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  meetingDeptText: {
    fontSize: 11,
  },
  bulletSeparator: {
    marginHorizontal: 5,
    fontSize: 11,
  },
  meetingTimeText: {
    fontSize: 11,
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
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 120,
    paddingTop: 10,
  },
  barCol: {
    alignItems: 'center',
    width: '18%',
  },
  barTrack: {
    height: 90,
    width: 16,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barLabel: {
    fontSize: 10,
    marginTop: 8,
  },
  deptOverviewCard: {
    marginVertical: 10,
    padding: 16,
  },
  deptProgressRow: {
    marginVertical: 8,
  },
  deptProgressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  deptNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  smallIndicatorCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  deptNameText: {
    fontSize: 13,
    fontWeight: '600',
  },
  deptHoursText: {
    fontSize: 12,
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
});
