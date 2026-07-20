import React, { useCallback, useState, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackScreenProps } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Device, deviceService, classService, taskService } from '../services/api';
import { Skeleton } from '../components/Skeleton';
import { PressableScale } from '../components/PressableScale';

const APP_VERSION = '1.0.0';
const FIRMWARE_VERSION = 'v2.1.0';

const isOnline = (device: Device) => {
  if (device.isOnline !== undefined) return device.isOnline;
  if (!device.lastSeenAt || device.status !== 'active') return false;
  return Date.now() - new Date(device.lastSeenAt).getTime() < 90_000;
};

const formatLastSeen = (date: string | null | undefined): string => {
  if (!date) return 'Nunca';
  const secsAgo = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (secsAgo < 5) return 'Ahora';
  if (secsAgo < 60) return `Hace ${secsAgo}s`;
  if (secsAgo < 3600) return `Hace ${Math.floor(secsAgo / 60)}m`;
  return `Hace ${Math.floor(secsAgo / 3600)}h`;
};

export const ProfileScreen: React.FC<RootStackScreenProps<'Profile'>> = ({ navigation }) => {
  const { userData, userRole, logout } = useAuth();
  const { colors, theme, toggleTheme } = useTheme();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [classCount, setClassCount] = useState<number>(0);
  const [taskCount, setTaskCount] = useState<number>(0);

  const loadDevices = async () => {
    try {
      setDevices(await deviceService.getDevices());
    } catch {
      setDevices([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const [classes, tasks] = await Promise.all([
        classService.getClasses(),
        taskService.getTasks(),
      ]);
      setClassCount(Array.isArray(classes) ? classes.length : 0);
      setTaskCount(Array.isArray(tasks) ? tasks.length : 0);
    } catch {
      setClassCount(0);
      setTaskCount(0);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDevices();
      loadStats();
    }, [])
  );

  const handleLogout = () =>
    Alert.alert('Cerrar sesión', 'Tendrás que iniciar sesión nuevamente.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: logout },
    ]);

  const roleTitle = userRole === 'company' ? 'Empresarial' : 'Estudiante';
  const boxDevice = devices.find(
    (d) => d.deviceId === 'ClassNote_Box_01' || d.name === 'ClassNote Box'
  );
  const deviceOnline = boxDevice ? isOnline(boxDevice) : false;

  const userInitial = (userData?.name || 'U').charAt(0).toUpperCase();

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Mi Perfil</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* ── User Card ── */}
          <PressableScale style={[styles.userCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
            <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
              <Text style={styles.avatarText}>{userInitial}</Text>
            </View>
            <Text style={[styles.userName, { color: colors.text }]}>
              {userData?.name || 'Usuario'}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textMuted }]}>
              {userData?.email || 'Sin correo'}
            </Text>

            <View style={styles.badgeRow}>
              <View style={[styles.roleBadge, { backgroundColor: colors.successBg }]}>
                <Ionicons
                  name={userRole === 'company' ? 'business-outline' : 'school-outline'}
                  size={12}
                  color={colors.accent}
                />
                <Text style={[styles.roleText, { color: colors.accent }]}>
                  {roleTitle}
                </Text>
              </View>

              <View style={[styles.providerBadge, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                <Ionicons
                  name={userData?.email ? 'mail-outline' : 'person-outline'}
                  size={12}
                  color={colors.textMuted}
                />
                <Text style={[styles.providerText, { color: colors.textMuted }]}>
                  {userData?.email ? 'LOCAL' : 'Google'}
                </Text>
              </View>
            </View>
          </PressableScale>

          {/* ── Quick Stats ── */}
          <View style={styles.statsRow}>
            {[
              {
                label: 'Clases',
                value: classCount.toString(),
                icon: 'book-outline',
              },
              {
                label: 'Tareas',
                value: taskCount.toString(),
                icon: 'checkbox-outline',
              },
              {
                label: 'Uptime',
                value: boxDevice ? formatLastSeen(boxDevice.lastSeenAt) : 'N/A',
                icon: 'time-outline',
              },
            ].map((stat, i) => (
              <View
                key={i}
                style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}
              >
                <Ionicons name={stat.icon as any} size={18} color={colors.accent} />
                <Text style={[styles.statValue, { color: colors.text }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: colors.textMuted }]}>{stat.label}</Text>
              </View>
            ))}
          </View>

          {/* ── Device Status ── */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>ClassNote Box</Text>
          <View style={[styles.deviceCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
            {loading ? (
              <View style={{ gap: 8 }}>
                <Skeleton width="100%" height={16} />
                <Skeleton width="60%" height={12} />
              </View>
            ) : boxDevice ? (
              <>
                <View style={styles.deviceHeader}>
                  <View
                    style={[
                      styles.deviceIconWrap,
                      {
                        backgroundColor: deviceOnline
                          ? colors.successBg
                          : colors.pendingBg,
                      },
                    ]}
                  >
                    <Ionicons
                      name="hardware-chip-outline"
                      size={22}
                      color={deviceOnline ? colors.accent : colors.pendingText}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.deviceName, { color: colors.text }]}>
                      ClassNote Box
                    </Text>
                    <View style={styles.deviceStatusRow}>
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor: deviceOnline
                              ? colors.accent
                              : colors.pendingText,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.deviceStatus,
                          {
                            color: deviceOnline
                              ? colors.accent
                              : colors.pendingText,
                          },
                        ]}
                      >
                        {deviceOnline ? 'En línea' : 'Desconectado'}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.deviceDivider, { backgroundColor: colors.border }]} />

                {[
                  {
                    label: 'Device ID',
                    value: boxDevice.deviceId || '—',
                  },
                  {
                    label: 'MAC',
                    value: boxDevice.macAddress || '—',
                  },
                  {
                    label: 'Firmware',
                    value: FIRMWARE_VERSION,
                  },
                  {
                    label: 'Última sincronización',
                    value: formatLastSeen(boxDevice.lastSeenAt),
                  },
                ].map((row, i) => (
                  <View key={i} style={styles.deviceRow}>
                    <Text style={[styles.deviceRowLabel, { color: colors.textMuted }]}>
                      {row.label}
                    </Text>
                    <Text
                      style={[styles.deviceRowValue, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
              </>
            ) : (
              <View style={styles.noDevice}>
                <Ionicons
                  name="hardware-chip-outline"
                  size={36}
                  color={colors.textMuted}
                />
                <Text style={[styles.noDeviceText, { color: colors.textMuted }]}>
                  No hay dispositivo vinculado
                </Text>
              </View>
            )}
          </View>

          {/* ── Preferences ── */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferencias</Text>
          <View
            style={[
              styles.settingsCard,
              { backgroundColor: colors.card, borderColor: colors.borderCard },
            ]}
          >
            <TouchableOpacity
              style={styles.settingRow}
              onPress={toggleTheme}
              activeOpacity={0.7}
            >
              <View
                style={[styles.settingIcon, { backgroundColor: colors.surface }]}
              >
                <Ionicons
                  name={theme === 'dark' ? 'moon-outline' : 'sunny-outline'}
                  size={18}
                  color={colors.accent}
                />
              </View>
              <View style={styles.settingCopy}>
                <Text style={[styles.settingTitle, { color: colors.text }]}>
                  Apariencia
                </Text>
                <Text style={[styles.settingDesc, { color: colors.textMuted }]}>
                  Tema {theme === 'dark' ? 'oscuro' : 'claro'}
                </Text>
              </View>
              <Ionicons name="swap-horizontal" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* ── Admin Panel (Company only) ── */}
          {userRole === 'company' && (
            <>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Administración
              </Text>
              <PressableScale
                style={[
                  styles.settingsCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.borderCard,
                  },
                ]}
                onPress={() => (navigation as any).navigate('CompanyAdmin')}
              >
                <View style={styles.settingRow}>
                  <View
                    style={[
                      styles.settingIcon,
                      { backgroundColor: colors.accent + '15' },
                    ]}
                  >
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={18}
                      color={colors.accent}
                    />
                  </View>
                  <View style={styles.settingCopy}>
                    <Text style={[styles.settingTitle, { color: colors.text }]}>
                      Panel de Administración
                    </Text>
                    <Text
                      style={[styles.settingDesc, { color: colors.textMuted }]}
                    >
                      Gestiona usuarios, dispositivos y configuración
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.textMuted}
                  />
                </View>
              </PressableScale>
            </>
          )}

          {/* ── App Info ── */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Acerca de</Text>
          <View
            style={[
              styles.settingsCard,
              { backgroundColor: colors.card, borderColor: colors.borderCard },
            ]}
          >
            {[
              { label: 'Versión', value: APP_VERSION },
              { label: 'Backend', value: 'Node.js + Express' },
              { label: 'Frontend', value: 'React Native + Expo' },
              { label: 'Hardware', value: 'ESP32 + MAX9814' },
            ].map((row, i) => (
              <View
                key={i}
                style={[
                  styles.infoRow,
                  i < 3 && {
                    borderBottomWidth: 0.5,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.infoLabel, { color: colors.textMuted }]}>
                  {row.label}
                </Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>

          {/* ── Logout ── */}
          <TouchableOpacity
            style={[styles.logoutBtn, { borderColor: colors.error }]}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
            <Text style={[styles.logoutText, { color: colors.error }]}>
              Cerrar sesión
            </Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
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
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  backButton: { marginRight: 12, padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  content: { padding: 20, paddingTop: 4, paddingBottom: 40 },

  userCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarText: { fontSize: 28, fontWeight: 'bold', color: '#121212' },
  userName: { fontSize: 20, fontWeight: '700', marginTop: 2 },
  userEmail: { fontSize: 13, marginTop: 4 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
  },
  roleText: { fontSize: 12, fontWeight: '700' },
  providerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    gap: 4,
  },
  providerText: { fontSize: 12, fontWeight: '600' },

  statsRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  statValue: { fontSize: 18, fontWeight: '700', marginTop: 2 },
  statLabel: { fontSize: 11, fontWeight: '500' },

  sectionTitle: { fontSize: 15, fontWeight: '700', marginTop: 24, marginBottom: 10 },

  deviceCard: { padding: 16, borderRadius: 14, borderWidth: 1 },
  deviceHeader: { flexDirection: 'row', alignItems: 'center' },
  deviceIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  deviceName: { fontSize: 16, fontWeight: '700' },
  deviceStatusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  deviceStatus: { fontSize: 12, fontWeight: '600' },
  deviceDivider: { height: 0.5, marginVertical: 14 },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 10,
  },
  deviceRowLabel: { fontSize: 13, flex: 1 },
  deviceRowValue: { fontSize: 13, fontWeight: '600', flex: 1, textAlign: 'right' },
  noDevice: { alignItems: 'center', paddingVertical: 20 },
  noDeviceText: { fontSize: 14, fontWeight: '600', marginTop: 12 },

  settingsCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    minHeight: 56,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingCopy: { flex: 1 },
  settingTitle: { fontSize: 14, fontWeight: '600' },
  settingDesc: { fontSize: 12, marginTop: 2 },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  infoLabel: { fontSize: 13, flex: 1 },
  infoValue: { fontSize: 13, fontWeight: '600' },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginTop: 24,
    gap: 8,
  },
  logoutText: { fontSize: 14, fontWeight: '700' },
});
