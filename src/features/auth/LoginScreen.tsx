import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { riderApi } from '../../services/api';
import { isValidEmailOrNigerianPhone } from '../../utils/validation';
import type { RiderProfile, RiderUser } from '../../types/rider';
import { AppColors } from '../../shared/theme';

interface LoginScreenProps {
  onBack: () => void;
  onForgotPassword: () => void;
  onSuccess: (token: string, user: RiderUser, profile: RiderProfile | null) => void;
}

export function LoginScreen({ onBack, onForgotPassword, onSuccess }: LoginScreenProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    const cleanId = identifier.trim();
    if (!isValidEmailOrNigerianPhone(cleanId)) {
      setError('Please enter a valid email address or Nigerian phone number.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setLoading(true);
    try {
      const res = await riderApi.login(cleanId, password);
      const me = await riderApi.getMe(res.accessToken);
      onSuccess(res.accessToken, res.user, me.riderProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <Pressable onPress={onBack}>
        <Text style={styles.back}>← Back</Text>
      </Pressable>
      <Text style={styles.title}>Welcome Back</Text>
      <Text style={styles.sub}>Sign in with your Shoply Rider email or phone.</Text>

      <View style={styles.card}>
        {error && <Text style={styles.error}>{error}</Text>}
        <TextInput
          style={styles.input}
          placeholder="Email or Nigerian Phone"
          autoCapitalize="none"
          value={identifier}
          onChangeText={setIdentifier}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Pressable onPress={onForgotPassword}>
          <Text style={styles.forgot}>Forgot Password?</Text>
        </Pressable>
        <Pressable
          onPress={handleLogin}
          disabled={loading}
          style={[styles.btn, loading && { opacity: 0.6 }]}
        >
          {loading ? (
            <ActivityIndicator color={AppColors.obsidian} />
          ) : (
            <Text style={styles.btnText}>Sign In</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: AppColors.obsidian, padding: 20, justifyContent: 'center', gap: 10 },
  back: { color: AppColors.lime, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  title: { fontSize: 26, fontWeight: '800', color: AppColors.white },
  sub: { fontSize: 13, color: AppColors.textSubtle, marginBottom: 10 },
  card: { backgroundColor: AppColors.white, borderRadius: 20, padding: 18, gap: 12 },
  error: { color: AppColors.dangerText, fontSize: 12, fontWeight: '600' },
  input: { backgroundColor: AppColors.bg, borderRadius: 12, padding: 12, fontSize: 14 },
  forgot: { textAlign: 'right', color: AppColors.limeText, fontSize: 12, fontWeight: '700' },
  btn: { backgroundColor: AppColors.lime, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: AppColors.obsidian, fontSize: 14, fontWeight: '800' },
});

