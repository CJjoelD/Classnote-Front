import React, { useCallback, useState } from 'react';
import { Alert, ActivityIndicator, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { RootStackScreenProps } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Device, deviceService } from '../services/api';
import { Card } from '../components/Card';

const isOnline = (device: Device) => {
  if (!device.lastSeenAt || device.status !== 'active') return false;
  return Date.now() - new Date(device.lastSeenAt).getTime() < 90_000;
};

export const ProfileScreen: React.FC<RootStackScreenProps<'Profile'>> = ({ navigation }) => {
  const { userData, userRole, logout } = useAuth();
  const { colors, theme, toggleTheme } = useTheme();
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [macAddress, setMacAddress] = useState('');
  const [pairing, setPairing] = useState(false);

  const loadDevices = async () => {
    try {
      setDevices(await deviceService.getDevices());
    } catch {
      setDevices([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { loadDevices(); }, []));

  const pairDevice = async () => {
    const normalized = macAddress.trim().toUpperCase().replace(/-/g, ':');
    if (!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(normalized)) {
      Alert.alert('MAC no valida', 'Escribe la direccion que muestra el monitor serial: AA:BB:CC:DD:EE:FF.');
      return;
    }
    setPairing(true);
    try {
      const result = await deviceService.pairDevice(normalized);
      setMacAddress('');
      Alert.alert('Dispositivo vinculado', result.message);
      await loadDevices();
    } catch (error: any) {
      Alert.alert('No se pudo vincular', error?.response?.data?.message || 'Revisa la direccion MAC e intentalo otra vez.');
    } finally {
      setPairing(false);
    }
  };

  const handleLogout = () => Alert.alert('Cerrar sesion', 'Tendras que iniciar sesion nuevamente para acceder a tu cuenta.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Cerrar sesion', style: 'destructive', onPress: logout },
  ]);

  const roleTitle = userRole === 'company' ? 'Cuenta empresarial' : 'Cuenta de estudiante';
  const roleDescription = userRole === 'company'
    ? 'Gestiona reuniones, minutas y compromisos de tu equipo.'
    : 'Organiza clases, resúmenes y tareas de tu semestre.';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} accessibilityLabel="Volver">
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Perfil y ajustes</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Card variant="flat" style={styles.accountCard}>
            <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
              <Text style={styles.avatarText}>{(userData?.name || 'U').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.accountInfo}>
              <Text style={[styles.name, { color: colors.text }]}>{userData?.name || 'Usuario'}</Text>
              <Text style={[styles.email, { color: colors.textMuted }]}>{userData?.email || 'Sin correo asociado'}</Text>
              <View style={[styles.roleBadge, { backgroundColor: colors.successBg }]}><Text style={[styles.roleText, { color: colors.accent }]}>{roleTitle}</Text></View>
            </View>
          </Card>

          <Text style={[styles.description, { color: colors.textMuted }]}>{roleDescription}</Text>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferencias</Text>
          <Card variant="flat" style={styles.settingsCard}>
            <TouchableOpacity style={styles.settingRow} onPress={toggleTheme} activeOpacity={0.7}>
              <View style={[styles.settingIcon, { backgroundColor: colors.card }]}><Ionicons name={theme === 'dark' ? 'moon-outline' : 'sunny-outline'} size={19} color={colors.accent} /></View>
              <View style={styles.settingCopy}><Text style={[styles.settingTitle, { color: colors.text }]}>Apariencia</Text><Text style={[styles.settingDescription, { color: colors.textMuted }]}>Tema {theme === 'dark' ? 'oscuro' : 'claro'}</Text></View>
              <Ionicons name="swap-horizontal" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </Card>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>ClassNote Box</Text>
          <Card variant="flat" style={styles.deviceCard}>
            <View style={styles.deviceHeading}><View><Text style={[styles.settingTitle, { color: colors.text }]}>Vincular ESP32</Text><Text style={[styles.settingDescription, { color: colors.textMuted }]}>Usa la MAC mostrada por el dispositivo al conectarse al Wi-Fi.</Text></View><Ionicons name="hardware-chip-outline" size={24} color={colors.accent} /></View>
            <View style={styles.pairRow}>
              <TextInput value={macAddress} onChangeText={setMacAddress} autoCapitalize="characters" placeholder="AA:BB:CC:DD:EE:FF" placeholderTextColor={colors.textMuted} style={[styles.macInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]} />
              <TouchableOpacity onPress={pairDevice} disabled={pairing} style={[styles.pairButton, { backgroundColor: colors.accent }, pairing && styles.disabled]}>
                {pairing ? <ActivityIndicator size="small" color={colors.textAccent} /> : <Text style={[styles.pairText, { color: colors.textAccent }]}>Vincular</Text>}
              </TouchableOpacity>
            </View>
            {loading ? <ActivityIndicator color={colors.accent} style={styles.loader} /> : devices.length === 0 ? <Text style={[styles.emptyDevice, { color: colors.textMuted }]}>Aún no has vinculado un ClassNote Box.</Text> : devices.map((device) => {
              const online = isOnline(device);
              return <View key={device.id} style={[styles.deviceRow, { borderTopColor: colors.border }]}><View style={[styles.statusDot, { backgroundColor: online ? colors.accent : colors.textMuted }]} /><View style={styles.deviceInfo}><Text style={[styles.deviceName, { color: colors.text }]}>{device.name || 'ClassNote Box'}</Text><Text style={[styles.deviceMeta, { color: colors.textMuted }]}>{device.macAddress} · {online ? 'En línea' : 'Sin conexión'}</Text></View><Ionicons name={online ? 'checkmark-circle' : 'time-outline'} size={19} color={online ? colors.accent : colors.textMuted} /></View>;
            })}
          </Card>

          <TouchableOpacity style={[styles.logoutButton, { borderColor: colors.error }]} onPress={handleLogout}><Ionicons name="log-out-outline" size={19} color={colors.error} /><Text style={[styles.logoutText, { color: colors.error }]}>Cerrar sesión</Text></TouchableOpacity>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 }, container: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center' }, header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 }, backButton: { marginRight: 12, padding: 4 }, headerTitle: { fontSize: 21, fontWeight: 'bold' }, content: { padding: 20, paddingTop: 4, paddingBottom: 40 }, accountCard: { flexDirection: 'row', alignItems: 'center', padding: 18 }, avatar: { width: 58, height: 58, borderRadius: 29, justifyContent: 'center', alignItems: 'center', marginRight: 14 }, avatarText: { fontSize: 24, fontWeight: 'bold', color: '#121212' }, accountInfo: { flex: 1 }, name: { fontSize: 18, fontWeight: 'bold' }, email: { fontSize: 13, marginTop: 2 }, roleBadge: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginTop: 8 }, roleText: { fontSize: 11, fontWeight: 'bold' }, description: { fontSize: 13, lineHeight: 19, marginTop: 14 }, sectionTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 26, marginBottom: 10 }, settingsCard: { padding: 0 }, settingRow: { minHeight: 70, padding: 14, flexDirection: 'row', alignItems: 'center' }, settingIcon: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginRight: 12 }, settingCopy: { flex: 1 }, settingTitle: { fontSize: 15, fontWeight: '600' }, settingDescription: { fontSize: 12, marginTop: 3, lineHeight: 16 }, deviceCard: { padding: 16 }, deviceHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, pairRow: { flexDirection: 'row', marginTop: 14 }, macInput: { flex: 1, height: 44, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 13 }, pairButton: { width: 88, marginLeft: 8, borderRadius: 8, justifyContent: 'center', alignItems: 'center' }, pairText: { fontSize: 13, fontWeight: 'bold' }, disabled: { opacity: 0.65 }, loader: { marginTop: 18 }, emptyDevice: { fontSize: 13, marginTop: 16 }, deviceRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 14, marginTop: 14, borderTopWidth: 1 }, statusDot: { width: 9, height: 9, borderRadius: 5, marginRight: 10 }, deviceInfo: { flex: 1 }, deviceName: { fontSize: 14, fontWeight: '600' }, deviceMeta: { fontSize: 12, marginTop: 3 }, logoutButton: { borderWidth: 1, borderRadius: 8, minHeight: 48, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 30 }, logoutText: { fontWeight: 'bold', marginLeft: 8, fontSize: 14 },
});
