import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { riderApi } from '../../services/api';
import {
  isValidEmail,
  isValidEmailOrNigerianPhone,
  isValidNigerianPhone,
  sanitizePhoneInput,
} from '../../utils/validation';
import type { RiderProfile, RiderUser } from '../../types/rider';
import { AppColors } from '../../shared/theme';

interface AuthScreenProps {
  onAuthenticated: (token: string, user: RiderUser, profile: RiderProfile | null) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [vehicleType, setVehicleType] = useState<'motorcycle' | 'bicycle' | 'car' | 'van'>('motorcycle');
  const [plateNumber, setPlateNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    const cleanId = identifier.trim();
    if (mode === 'login') {
      if (!isValidEmailOrNigerianPhone(cleanId)) {
        setError('Please enter a valid email address or Nigerian phone number.');
        return;
      }
      if (!password) {
        setError('Please enter your password.');
        return;
      }
    } else {
      if (!firstName.trim()) {
        setError('Please enter your first name.');
        return;
      }
      if (!lastName.trim()) {
        setError('Please enter your last name.');
        return;
      }
      const cleanEmail = cleanId && cleanId.includes('@') ? cleanId : undefined;
      const cleanPhone = phone.trim() || (!cleanId.includes('@') ? cleanId : '');
      if (!cleanEmail && !cleanPhone) {
        setError('Please enter a valid email address or Nigerian phone number.');
        return;
      }
      if (cleanEmail && !isValidEmail(cleanEmail)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (cleanPhone && !isValidNigerianPhone(cleanPhone)) {
        setError('Please enter a valid Nigerian phone number (e.g. 08031234567).');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await riderApi.login(cleanId, password);
        const me = await riderApi.getMe(res.accessToken);
        onAuthenticated(res.accessToken, res.user, me.riderProfile);
      } else {
        const res = await riderApi.registerRider({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: cleanId.includes('@') ? cleanId : undefined,
          phoneNumber: phone.trim() || (!cleanId.includes('@') ? cleanId : undefined),
          password,
          vehicleType,
          plateNumber: plateNumber.trim() || undefined,
        });
        onAuthenticated(res.accessToken, res.user, res.riderProfile);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>S</Text>
          </View>
          <Text style={styles.title}>Shoply Rider</Text>
          <Text style={styles.subtitle}>
            Dispatch, live delivery tracking &amp; instant payouts
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.tabs}>
            <Pressable
              onPress={() => {
                setMode('login');
                setError(null);
              }}
              style={[styles.tab, mode === 'login' && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMode('register');
                setError(null);
              }}
              style={[styles.tab, mode === 'register' && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
                Register Rider
              </Text>
            </Pressable>
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {mode === 'register' && (
            <View style={styles.row}>
              <TextInput
                style={[styles.input, styles.half]}
                placeholder="First Name"
                placeholderTextColor={AppColors.placeholder}
                value={firstName}
                onChangeText={setFirstName}
              />
              <TextInput
                style={[styles.input, styles.half]}
                placeholder="Last Name"
                placeholderTextColor={AppColors.placeholder}
                value={lastName}
                onChangeText={setLastName}
              />
            </View>
          )}

          <TextInput
            style={styles.input}
            placeholder={mode === 'login' ? 'Email or Nigerian Phone' : 'Email Address'}
            placeholderTextColor={AppColors.placeholder}
            autoCapitalize="none"
            keyboardType="email-address"
            value={identifier}
            onChangeText={setIdentifier}
          />

          {mode === 'register' && (
            <>
              <TextInput
                style={styles.input}
                placeholder="Phone (e.g. 08031234567)"
                placeholderTextColor={AppColors.placeholder}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={(value) => setPhone(sanitizePhoneInput(value))}
              />

              <View style={styles.vehicleRow}>
                {(['motorcycle', 'bicycle', 'car', 'van'] as const).map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setVehicleType(v)}
                    style={[
                      styles.vehicleChip,
                      vehicleType === v && styles.vehicleChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.vehicleText,
                        vehicleType === v && styles.vehicleTextActive,
                      ]}
                    >
                      {v}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                style={styles.input}
                placeholder="Plate Number (e.g. LAG-402-XY)"
                placeholderTextColor={AppColors.placeholder}
                autoCapitalize="characters"
                value={plateNumber}
                onChangeText={setPlateNumber}
              />
            </>
          )}

          <TextInput
            style={styles.input}
            placeholder="Password (min 6 chars)"
            placeholderTextColor={AppColors.placeholder}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Pressable
            onPress={handleSubmit}
            disabled={loading}
            style={[styles.submitBtn, loading && { opacity: 0.6 }]}
          >
            {loading ? (
              <ActivityIndicator color={AppColors.obsidian} />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Sign In to Rider' : 'Create Rider Account'}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AppColors.obsidian },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  hero: { alignItems: 'center', marginBottom: 24 },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: AppColors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  badgeText: { fontSize: 26, fontWeight: '800', color: AppColors.obsidian },
  title: { fontSize: 26, fontWeight: '800', color: AppColors.white },
  subtitle: { fontSize: 13, color: AppColors.textSubtle, marginTop: 4, textAlign: 'center' },
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 24,
    padding: 20,
    gap: 12,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: AppColors.bg,
    borderRadius: 12,
    padding: 4,
    marginBottom: 4,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: AppColors.obsidian },
  tabText: { fontSize: 13, fontWeight: '700', color: AppColors.mutedDark },
  tabTextActive: { color: AppColors.white },
  errorBox: {
    backgroundColor: AppColors.dangerBg,
    borderColor: AppColors.dangerBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  errorText: { color: AppColors.dangerText, fontSize: 12, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  input: {
    backgroundColor: AppColors.bg,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: AppColors.obsidian,
  },
  vehicleRow: { flexDirection: 'row', gap: 8 },
  vehicleChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: AppColors.bg,
    alignItems: 'center',
  },
  vehicleChipActive: { backgroundColor: AppColors.lime },
  vehicleText: { fontSize: 12, fontWeight: '700', color: AppColors.mutedDark, textTransform: 'capitalize' },
  vehicleTextActive: { color: AppColors.obsidian },
  submitBtn: {
    backgroundColor: AppColors.lime,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { fontSize: 15, fontWeight: '800', color: AppColors.obsidian },
});

