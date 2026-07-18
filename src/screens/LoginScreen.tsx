import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AuthStackScreenProps } from '../navigation/types';
import { CustomButton } from '../components/CustomButton';
import { CustomInput } from '../components/CustomInput';
import { Card } from '../components/Card';

export const LoginScreen: React.FC<AuthStackScreenProps<'Login'>> = ({ navigation }) => {
  const { login, loginWithSocial } = useAuth();
  const { theme, colors, toggleTheme, isDark } = useTheme();
  const [email, setEmail] = useState('correo@universidad.edu');
  const [password, setPassword] = useState('password123');
  const [selectedRole, setSelectedRole] = useState<'student' | 'company'>('student');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    let isValid = true;
    const newErrors: { email?: string; password?: string } = {};

    if (!email) {
      newErrors.email = 'El correo electrónico es requerido';
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'El formato del correo es inválido';
      isValid = false;
    }

    if (!password) {
      newErrors.password = 'La contraseña es requerida';
      isValid = false;
    } else if (password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleLogin = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      await login(email, password, selectedRole);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Usuario o contraseña incorrectos. Inténtalo de nuevo.';
      Alert.alert(
        'Error de Autenticación',
        errorMessage
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    setLoading(true);
    try {
      // Flujo Social de Joel: 
      // Abre autenticación nativa y obtiene token. Simulamos la respuesta de Firebase.
      const mockFirebaseIdToken = `mock-firebase-id-token-for-${provider}`;
      
      // Conexión Backend: Envía este idToken al backend local
      await loginWithSocial(provider, mockFirebaseIdToken);
      
      Alert.alert(
        'Acceso Exitoso',
        `Te has autenticado correctamente usando tu cuenta de ${provider.toUpperCase()}.`
      );
    } catch (error: any) {
      Alert.alert(
        'Error de Red Social',
        error.message || `No se pudo iniciar sesión con ${provider.toUpperCase()} en este momento.`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.responsiveWrapper}>
          {/* Theme Switcher Button at top right */}
          <TouchableOpacity onPress={toggleTheme} style={styles.themeToggleBtn} activeOpacity={0.7}>
            <Ionicons
              name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'}
              size={24}
              color={colors.textMuted}
            />
          </TouchableOpacity>

          <View style={styles.header}>
            <Ionicons name="mic-circle" size={80} color={colors.accent} style={styles.logo} />
            <Text style={[styles.brandName, { color: colors.text }]}>ClassNote Box</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Tus clases y minutas organizadas por IA
            </Text>
          </View>

          <Card variant="flat" style={styles.loginCard}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Iniciar Sesión</Text>

            {/* Segmented Role Selector */}
            <View style={[styles.roleSelectorContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TouchableOpacity
                style={[
                  styles.roleSelectorOption,
                  selectedRole === 'student' && { backgroundColor: colors.accent },
                ]}
                onPress={() => {
                  setSelectedRole('student');
                  setEmail('correo@universidad.edu');
                  setPassword('password123');
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="school"
                  size={16}
                  color={selectedRole === 'student' ? '#121212' : colors.textMuted}
                  style={styles.roleIcon}
                />
                <Text
                  style={[
                    styles.roleSelectorText,
                    { color: colors.textMuted },
                    selectedRole === 'student' && styles.roleSelectorTextActive,
                  ]}
                >
                  Estudiante
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.roleSelectorOption,
                  selectedRole === 'company' && { backgroundColor: colors.accent },
                ]}
                onPress={() => {
                  setSelectedRole('company');
                  setEmail('empresa@classnote.com');
                  setPassword('password123');
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="business"
                  size={16}
                  color={selectedRole === 'company' ? '#121212' : colors.textMuted}
                  style={styles.roleIcon}
                />
                <Text
                  style={[
                    styles.roleSelectorText,
                    { color: colors.textMuted },
                    selectedRole === 'company' && styles.roleSelectorTextActive,
                  ]}
                >
                  Empresa
                </Text>
              </TouchableOpacity>
            </View>

            <CustomInput
              label="Correo electrónico"
              placeholder={selectedRole === 'company' ? "empresa@classnote.com" : "ejemplo@universidad.edu"}
              iconName="mail-outline"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <CustomInput
              label="Contraseña"
              placeholder="••••••••"
              iconName="lock-closed-outline"
              isPassword={true}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: undefined });
              }}
              error={errors.password}
            />

            <TouchableOpacity style={styles.forgotBtn} activeOpacity={0.7}>
              <Text style={[styles.forgotText, { color: colors.accent }]}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>

            <CustomButton
              title="Iniciar sesión"
              onPress={handleLogin}
              loading={loading}
              style={styles.submitBtn}
            />
          </Card>

          {/* Separator */}
          <View style={styles.separatorContainer}>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
            <Text style={[styles.separatorText, { color: colors.textMuted }]}>o continúa con</Text>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
          </View>

          {/* Social login buttons */}
          <View style={styles.socialContainer}>
            <TouchableOpacity
              style={[styles.socialBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => handleSocialLogin('google')}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-google" size={20} color={colors.text} style={styles.socialIcon} />
              <Text style={[styles.socialBtnText, { color: colors.text }]}>Google</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.socialBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => handleSocialLogin('facebook')}
              activeOpacity={0.8}
            >
              <Ionicons name="logo-facebook" size={20} color={isDark ? '#FFFFFF' : '#1877F2'} style={styles.socialIcon} />
              <Text style={[styles.socialBtnText, { color: colors.text }]}>Facebook</Text>
            </TouchableOpacity>
          </View>

          {/* Redirect to Register */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.textMuted }]}>¿No tienes una cuenta?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')} activeOpacity={0.7}>
              <Text style={[styles.registerLink, { color: colors.accent }]}> Regístrate gratis</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  responsiveWrapper: {
    width: '100%',
    maxWidth: 480, // Max width standard column frame
    alignSelf: 'center',
  },
  themeToggleBtn: {
    alignSelf: 'flex-end',
    padding: 8,
    marginBottom: 10,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logo: {
    marginBottom: 8,
  },
  brandName: {
    fontSize: 32,
    fontWeight: 'bold',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    marginTop: 4,
  },
  loginCard: {
    width: '100%',
    padding: 24,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  roleSelectorContainer: {
    flexDirection: 'row',
    borderRadius: 22,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
  },
  roleSelectorOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 18,
  },
  roleIcon: {
    marginRight: 6,
  },
  roleSelectorText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  roleSelectorTextActive: {
    color: '#121212', // Black text for active
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
  },
  submitBtn: {
    marginTop: 18,
  },
  separatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  line: {
    flex: 1,
    height: 1,
  },
  separatorText: {
    paddingHorizontal: 12,
    fontSize: 13,
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 24,
  },
  socialBtn: {
    flex: 0.47,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
  },
  socialIcon: {
    marginRight: 8,
  },
  socialBtnText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  footerText: {
    fontSize: 14,
  },
  registerLink: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
