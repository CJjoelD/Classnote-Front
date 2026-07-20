import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { RootStackScreenProps } from '../navigation/types';

type TabId = 'users' | 'devices' | 'system' | 'activity' | 'settings';

interface UserRow {
  name: string;
  email: string;
  role: string;
  active: boolean;
}

interface DeviceRow {
  id: string;
  name: string;
  firmware: string;
  status: string;
  statusColor: string;
  heartbeat: string;
  ip: string;
  lastSync: string;
}

interface ActivityItem {
  time: string;
  icon: string;
  description: string;
  color: string;
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'users', label: 'Usuarios' },
  { id: 'devices', label: 'Dispositivos' },
  { id: 'system', label: 'Sistema' },
  { id: 'activity', label: 'Actividad' },
  { id: 'settings', label: 'Configuración' },
];

const MOCK_USERS: UserRow[] = [
  { name: 'Ana García', email: 'ana@corp.com', role: 'Admin', active: true },
  { name: 'Carlos López', email: 'carlos@corp.com', role: 'Editor', active: true },
  { name: 'María Rodríguez', email: 'maria@corp.com', role: 'Viewer', active: false },
  { name: 'Pedro Sánchez', email: 'pedro@corp.com', role: 'Editor', active: true },
  { name: 'Laura Martínez', email: 'laura@corp.com', role: 'Viewer', active: true },
];

const MOCK_DEVICES: DeviceRow[] = [
  {
    id: 'CNB-001',
    name: 'ClassNote Box Principal',
    firmware: 'v2.1.0',
    status: 'En línea',
    statusColor: '#1DB954',
    heartbeat: 'Hace 5s',
    ip: '192.168.1.10',
    lastSync: '10:31 AM',
  },
  {
    id: 'CNB-002',
    name: 'ClassNote Box Sala B',
    firmware: 'v2.1.0',
    status: 'Grabando',
    statusColor: '#FFA000',
    heartbeat: 'Ahora',
    ip: '192.168.1.11',
    lastSync: '10:28 AM',
  },
  {
    id: 'CNB-003',
    name: 'ClassNote Box Recepción',
    firmware: 'v2.0.8',
    status: 'Desconectado',
    statusColor: '#FF3333',
    heartbeat: 'Hace 2h',
    ip: '192.168.1.12',
    lastSync: '08:15 AM',
  },
];

const MOCK_ACTIVITY: ActivityItem[] = [
  { time: '10:31', icon: 'document-text-outline', description: 'Nueva clase procesada "Sprint Review"', color: '#1DB954' },
  { time: '10:25', icon: 'person-add-outline', description: 'Nuevo estudiante registrado "Pedro Sánchez"', color: '#3D5AFE' },
  { time: '10:10', icon: 'hardware-chip-outline', description: 'Dispositivo CNB-001 conectado', color: '#1DB954' },
  { time: '09:57', icon: 'sparkles-outline', description: 'Transcripción completada "Reunión Marketing"', color: '#9D4EDD' },
  { time: '09:45', icon: 'checkmark-circle-outline', description: 'Tarea creada "Preparar presentación Q3"', color: '#FFA000' },
  { time: '09:30', icon: 'person-add-outline', description: 'Nuevo usuario "Laura Martínez"', color: '#3D5AFE' },
];

const SETTINGS_ROWS: { label: string; value: string; icon: string }[] = [
  { label: 'Empresa', value: 'ClassNote Corp', icon: 'business-outline' },
  { label: 'Correo', value: 'admin@classnote.com', icon: 'mail-outline' },
  { label: 'Logo', value: 'Cambiar', icon: 'image-outline' },
  { label: 'Zona horaria', value: 'UTC-6 (México)', icon: 'globe-outline' },
  { label: 'Idioma', value: 'Español', icon: 'language-outline' },
  { label: 'Tema', value: 'Oscuro', icon: 'moon-outline' },
  { label: 'Versión', value: '1.0.0', icon: 'information-circle-outline' },
  { label: 'Licencia', value: 'Enterprise — 50 usuarios', icon: 'key-outline' },
];

const KPI_DATA = [
  { label: 'Usuarios registrados', value: '128', icon: 'people-outline' as const, color: '#3D5AFE' },
  { label: 'Empresas', value: '12', icon: 'business-outline' as const, color: '#9D4EDD' },
  { label: 'Clases procesadas', value: '4,592', icon: 'document-text-outline' as const, color: '#1DB954' },
  { label: 'Transcripciones IA', value: '4,301', icon: 'sparkles-outline' as const, color: '#FFA000' },
  { label: 'Dispositivos activos', value: '18', icon: 'hardware-chip-outline' as const, color: '#3D5AFE' },
  { label: 'Almacenamiento', value: '12.4 GB', icon: 'server-outline' as const, color: '#FFA000' },
];

const SYSTEM_STATUS = [
  { label: 'Backend', status: 'Operativo', color: '#1DB954', icon: 'cloud-outline' as const },
  { label: 'Base de datos', status: 'Conectada', color: '#1DB954', icon: 'server-outline' as const },
  { label: 'IA (OpenAI/Whisper)', status: 'Operativo', color: '#1DB954', icon: 'sparkles-outline' as const },
  { label: 'Servidor', status: 'Activo', color: '#1DB954', icon: 'hardware-chip-outline' as const },
  { label: 'ESP32 conectados', status: '2 de 3', color: '#FFA000', icon: 'radio-outline' as const },
  { label: 'Cola de procesamiento', status: '3 pendientes', color: '#3D5AFE', icon: 'time-outline' as const },
];

export const CompanyAdminScreen: React.FC<RootStackScreenProps<'CompanyAdmin'>> = ({ navigation }) => {
  const { colors, toggleTheme, isDark } = useTheme();
  const { userData } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('users');

  const getInitial = (name: string) => name.charAt(0).toUpperCase();

  const renderHeader = () => (
    <View style={[styles.headerBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Ionicons name="chevron-back" size={22} color={colors.text} />
      </TouchableOpacity>
      <View style={styles.headerCenter}>
        <View style={styles.headerTitleRow}>
          <Ionicons name="briefcase-outline" size={18} color={colors.accent} />
          <Text style={[styles.headerTitle, { color: colors.text }]}>ClassNote Enterprise</Text>
        </View>
        <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>Panel de Administración</Text>
      </View>
      <View style={{ width: 36 }} />
    </View>
  );

  const renderCompanyInfoCard = () => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
      <View style={styles.companyInfoRow}>
        <View style={[styles.logoCircle, { backgroundColor: colors.processingBg }]}>
          <Ionicons name="business" size={28} color={colors.processingText} />
        </View>
        <View style={styles.companyInfoText}>
          <Text style={[styles.companyName, { color: colors.text }]}>ClassNote Corp</Text>
          <Text style={[styles.companyEmail, { color: colors.textMuted }]}>admin@classnote.com</Text>
          <Text style={[styles.companyDate, { color: colors.textMuted }]}>Creada: 15 Ene 2025</Text>
        </View>
        <View style={styles.companyInfoBadges}>
          <View style={[styles.planBadge, { backgroundColor: colors.processingBg }]}>
            <Text style={[styles.planBadgeText, { color: colors.processingText }]}>Enterprise</Text>
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: '#1DB954' }]} />
            <Text style={[styles.statusText, { color: colors.textMuted }]}>Activo</Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderKpiGrid = () => (
    <View style={styles.kpiGrid}>
      {KPI_DATA.map((kpi, index) => (
        <View key={index} style={[styles.kpiCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
          <View style={[styles.kpiIconCircle, { backgroundColor: kpi.color + '18' }]}>
            <Ionicons name={kpi.icon} size={20} color={kpi.color} />
          </View>
          <Text style={[styles.kpiValue, { color: colors.text }]}>{kpi.value}</Text>
          <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>{kpi.label}</Text>
        </View>
      ))}
    </View>
  );

  const renderTabBar = () => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.tabBarContainer, { borderBottomColor: colors.border }]}>
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <TouchableOpacity
            key={tab.id}
            onPress={() => setActiveTab(tab.id)}
            style={[
              styles.tabItem,
              isActive && { borderBottomColor: colors.accent },
            ]}
          >
            <Text
              style={[
                styles.tabLabel,
                { color: isActive ? colors.accent : colors.textMuted },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  const renderUsersTab = () => (
    <View>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Gestión de Usuarios</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
        <View style={[styles.tableHeader, { borderBottomColor: colors.border }]}>
          <Text style={[styles.thCell, { color: colors.textMuted }]}> </Text>
          <Text style={[styles.thName, { color: colors.textMuted }]}>Nombre</Text>
          <Text style={[styles.thEmail, { color: colors.textMuted }]}>Correo</Text>
          <Text style={[styles.thRole, { color: colors.textMuted }]}>Rol</Text>
          <Text style={[styles.thStatus, { color: colors.textMuted }]}>Estado</Text>
          <Text style={[styles.thActions, { color: colors.textMuted }]}>Acciones</Text>
        </View>
        {MOCK_USERS.map((user, index) => (
          <View
            key={index}
            style={[styles.tableRow, { borderBottomColor: colors.border }]}
          >
            <View style={[styles.avatarCircle, { backgroundColor: user.active ? colors.processingBg : colors.pendingBg }]}>
              <Text style={[styles.avatarText, { color: user.active ? colors.processingText : colors.pendingText }]}>
                {getInitial(user.name)}
              </Text>
            </View>
            <Text style={[styles.rowName, { color: colors.text }]} numberOfLines={1}>{user.name}</Text>
            <Text style={[styles.rowEmail, { color: colors.textMuted }]} numberOfLines={1}>{user.email}</Text>
            <Text style={[styles.rowRole, { color: colors.textMuted }]}>{user.role}</Text>
            <View style={styles.rowStatusCell}>
              <View style={[styles.statusDot, { backgroundColor: user.active ? '#1DB954' : colors.error }]} />
              <Text style={[styles.rowStatusText, { color: user.active ? '#1DB954' : colors.error }]}>
                {user.active ? 'Activo' : 'Inactivo'}
              </Text>
            </View>
            <View style={styles.rowActions}>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.processingBg }]}>
                <Ionicons name="pencil-outline" size={14} color={colors.processingText} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.pendingBg }]}>
                <Ionicons name="pause-outline" size={14} color={colors.pendingText} />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.errorBg }]}>
                <Ionicons name="trash-outline" size={14} color={colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
      <TouchableOpacity style={[styles.addUserButton, { backgroundColor: colors.accent }]}>
        <Ionicons name="add" size={18} color={colors.textAccent} />
        <Text style={[styles.addUserButtonText, { color: colors.textAccent }]}>Agregar Usuario</Text>
      </TouchableOpacity>
    </View>
  );

  const renderDevicesTab = () => (
    <View>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Gestión de Dispositivos</Text>
      {MOCK_DEVICES.map((device, index) => (
        <View key={index} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
          <View style={styles.deviceHeader}>
            <View style={styles.deviceTitleRow}>
              <View style={[styles.deviceIconCircle, { backgroundColor: device.statusColor + '18' }]}>
                <Ionicons name="hardware-chip-outline" size={20} color={device.statusColor} />
              </View>
              <View style={styles.deviceTitleText}>
                <Text style={[styles.deviceId, { color: colors.textMuted }]}>{device.id}</Text>
                <Text style={[styles.deviceName, { color: colors.text }]}>{device.name}</Text>
              </View>
            </View>
            <View style={styles.deviceStatusBadge}>
              <View style={[styles.statusDot, { backgroundColor: device.statusColor }]} />
              <Text style={[styles.deviceStatusText, { color: device.statusColor }]}>{device.status}</Text>
            </View>
          </View>
          <View style={[styles.deviceDivider, { backgroundColor: colors.border }]} />
          <View style={styles.deviceDetails}>
            <View style={styles.deviceDetailRow}>
              <Ionicons name="code-working-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.deviceDetailLabel, { color: colors.textMuted }]}>Firmware</Text>
              <Text style={[styles.deviceDetailValue, { color: colors.text }]}>{device.firmware}</Text>
            </View>
            <View style={styles.deviceDetailRow}>
              <Ionicons name="pulse-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.deviceDetailLabel, { color: colors.textMuted }]}>Heartbeat</Text>
              <Text style={[styles.deviceDetailValue, { color: colors.text }]}>{device.heartbeat}</Text>
            </View>
            <View style={styles.deviceDetailRow}>
              <Ionicons name="globe-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.deviceDetailLabel, { color: colors.textMuted }]}>IP</Text>
              <Text style={[styles.deviceDetailValue, { color: colors.text }]}>{device.ip}</Text>
            </View>
            <View style={styles.deviceDetailRow}>
              <Ionicons name="sync-outline" size={14} color={colors.textMuted} />
              <Text style={[styles.deviceDetailLabel, { color: colors.textMuted }]}>Última sync</Text>
              <Text style={[styles.deviceDetailValue, { color: colors.text }]}>{device.lastSync}</Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );

  const renderSystemTab = () => (
    <View>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Estado del Sistema</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
        {SYSTEM_STATUS.map((item, index) => (
          <View
            key={index}
            style={[styles.systemRow, index < SYSTEM_STATUS.length - 1 && { borderBottomColor: colors.border }]}
          >
            <Ionicons name={item.icon} size={18} color={item.color} />
            <Text style={[styles.systemLabel, { color: colors.text }]}>{item.label}</Text>
            <Text style={[styles.systemStatus, { color: item.color }]}>{item.status}</Text>
            <View style={[styles.statusDot, { backgroundColor: item.color }]} />
          </View>
        ))}
      </View>
    </View>
  );

  const renderActivityTab = () => (
    <View>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Actividad Reciente</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
        {MOCK_ACTIVITY.map((item, index) => (
          <View
            key={index}
            style={[styles.activityRow, index < MOCK_ACTIVITY.length - 1 && { borderBottomColor: colors.border }]}
          >
            <View style={[styles.activityIconCircle, { backgroundColor: item.color + '18' }]}>
              <Ionicons name={item.icon as any} size={16} color={item.color} />
            </View>
            <View style={styles.activityContent}>
              <Text style={[styles.activityTime, { color: colors.textMuted }]}>{item.time}</Text>
              <Text style={[styles.activityDescription, { color: colors.text }]}>{item.description}</Text>
            </View>
            <View style={[styles.statusDot, { backgroundColor: item.color }]} />
          </View>
        ))}
      </View>
    </View>
  );

  const renderSettingsTab = () => (
    <View>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Configuración de Empresa</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
        {SETTINGS_ROWS.map((item, index) => (
          <View
            key={index}
            style={[styles.settingsRow, index < SETTINGS_ROWS.length - 1 && { borderBottomColor: colors.border }]}
          >
            <Ionicons name={item.icon as any} size={18} color={colors.textMuted} />
            <Text style={[styles.settingsLabel, { color: colors.text }]}>{item.label}</Text>
            <View style={styles.settingsRight}>
              {item.label === 'Tema' ? (
                <TouchableOpacity onPress={toggleTheme} style={[styles.togglePill, { backgroundColor: colors.processingBg }]}>
                  <View style={[styles.toggleDot, { backgroundColor: colors.accent, marginLeft: isDark ? 22 : 2 }]} />
                </TouchableOpacity>
              ) : (
                <Text style={[styles.settingsValue, { color: colors.textMuted }]}>{item.value}</Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </View>
        ))}
      </View>
    </View>
  );

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'users': return renderUsersTab();
      case 'devices': return renderDevicesTab();
      case 'system': return renderSystemTab();
      case 'activity': return renderActivityTab();
      case 'settings': return renderSettingsTab();
      default: return null;
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {renderHeader()}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {renderCompanyInfoCard()}
        {renderKpiGrid()}
        {renderTabBar()}
        <View style={styles.tabContent}>
          {renderActiveTab()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },

  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },

  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
  },

  companyInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyInfoText: {
    flex: 1,
    marginLeft: 14,
  },
  companyName: {
    fontSize: 18,
    fontWeight: '700',
  },
  companyEmail: {
    fontSize: 13,
    marginTop: 2,
  },
  companyDate: {
    fontSize: 12,
    marginTop: 2,
  },
  companyInfoBadges: {
    alignItems: 'flex-end',
    gap: 8,
  },
  planBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  planBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
  },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 10,
  },
  kpiCard: {
    flex: 1,
    minWidth: '47%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  kpiIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  kpiLabel: {
    fontSize: 12,
    marginTop: 3,
  },

  tabBarContainer: {
    marginTop: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginRight: 4,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '600',
  },

  tabContent: {
    marginTop: 8,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 24,
  },

  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  thCell: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  thName: {
    flex: 1.5,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  thEmail: {
    flex: 1.5,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  thRole: {
    width: 60,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  thStatus: {
    width: 70,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  thActions: {
    width: 100,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'right',
  },

  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
  },
  rowName: {
    flex: 1.5,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 10,
  },
  rowEmail: {
    flex: 1.5,
    fontSize: 12,
    marginLeft: 6,
  },
  rowRole: {
    width: 60,
    fontSize: 12,
    marginLeft: 6,
  },
  rowStatusCell: {
    width: 70,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  rowActions: {
    width: 100,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  addUserButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 12,
    gap: 6,
  },
  addUserButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },

  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  deviceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  deviceIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceTitleText: {
    marginLeft: 12,
    flex: 1,
  },
  deviceId: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  deviceName: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  deviceStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  deviceStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deviceDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 12,
  },
  deviceDetails: {
    gap: 8,
  },
  deviceDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deviceDetailLabel: {
    fontSize: 13,
    width: 90,
  },
  deviceDetailValue: {
    fontSize: 13,
    fontWeight: '600',
  },

  systemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  systemLabel: {
    flex: 1,
    fontSize: 13,
  },
  systemStatus: {
    fontSize: 12,
    fontWeight: '600',
    marginRight: 8,
  },

  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  activityIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityContent: {
    flex: 1,
    gap: 2,
  },
  activityTime: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  activityDescription: {
    fontSize: 13,
  },

  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  settingsLabel: {
    flex: 1,
    fontSize: 14,
  },
  settingsRight: {
    marginRight: 4,
  },
  settingsValue: {
    fontSize: 13,
  },
  togglePill: {
    width: 44,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'white',
  },
});