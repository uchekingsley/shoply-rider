import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { riderApi } from '../../services/api';
import { ActionButton, StateResultView } from '../../shared/components';
import { THEME } from '../../shared/theme';
import {
  isValidEmailOrNigerianPhone,
  isValidOtp,
  sanitizeOtpInput,
} from '../../utils/validation';

export function ForgotPasswordScreen({
  onBack,
  onNext,
}: {
  onBack: () => void;
  onNext: (identifier: string) => void;
}) {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    const clean = identifier.trim();
    if (!isValidEmailOrNigerianPhone(clean)) {
      Alert.alert('Invalid Input', 'Please enter a valid email or Nigerian phone number.');
      return;
    }
    setLoading(true);
    try {
      await riderApi.forgotPassword(clean);
      onNext(clean);
    } catch (e: unknown) {
      Alert.alert('Reset Error', e instanceof Error ? e.message : 'Unable to send reset code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <Pressable onPress={onBack}><Text style={styles.back}>← Back to Login</Text></Pressable>
      <Text style={styles.title}>Reset Password</Text>
      <Text style={styles.sub}>Enter your registered email or Nigerian phone number.</Text>
      <TextInput
        style={styles.input}
        placeholder="08031234567 or email"
        autoCapitalize="none"
        value={identifier}
        onChangeText={setIdentifier}
      />
      <ActionButton title="Send 6-Digit Code" onPress={() => void handleSend()} loading={loading} />
    </View>
  );
}

export function ResetOtpScreen({
  identifier,
  onBack,
  onVerified,
}: {
  identifier: string;
  onBack: () => void;
  onVerified: (code: string) => void;
}) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    const clean = code.trim();
    if (!isValidOtp(clean)) {
      Alert.alert('Invalid Code', 'Enter the 6-digit code sent to your contact.');
      return;
    }
    setLoading(true);
    try {
      await riderApi.verifyResetCode(identifier, clean);
      onVerified(clean);
    } catch (e: unknown) {
      Alert.alert('Invalid Code', e instanceof Error ? e.message : 'Code expired or invalid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <Pressable onPress={onBack}><Text style={styles.back}>← Back</Text></Pressable>
      <Text style={styles.title}>Enter Reset Code</Text>
      <Text style={styles.sub}>Sent 6-digit code to {identifier || 'your contact'}.</Text>
      <TextInput
        style={[styles.input, styles.codeInput]}
        placeholder="000000"
        keyboardType="number-pad"
        maxLength={6}
        value={code}
        onChangeText={(value) => setCode(sanitizeOtpInput(value))}
      />
      <ActionButton title="Verify Code" onPress={() => void handleVerify()} loading={loading} />
    </View>
  );
}

export function NewPasswordScreen({
  identifier = '',
  code = '',
  onSaved,
}: {
  identifier?: string;
  code?: string;
  onSaved: () => void;
}) {
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (pass.length < 6 || pass !== confirm) {
      Alert.alert('Invalid Password', 'Passwords must match and be at least 6 characters.');
      return;
    }
    if (!identifier || !code) {
      Alert.alert(
        'Session Expired',
        'Password reset details are missing. Please restart the password reset process.'
      );
      return;
    }
    setLoading(true);
    try {
      await riderApi.resetPassword(identifier, code, pass);
      onSaved();
    } catch (e: unknown) {
      Alert.alert('Reset Failed', e instanceof Error ? e.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Create New Password</Text>
      <TextInput
        style={styles.input}
        placeholder="New password (min 6 chars)"
        secureTextEntry
        value={pass}
        onChangeText={setPass}
      />
      <TextInput
        style={styles.input}
        placeholder="Confirm password"
        secureTextEntry
        value={confirm}
        onChangeText={setConfirm}
      />
      <ActionButton title="Update Password" onPress={() => void handleSave()} loading={loading} />
    </View>
  );
}

export function ResetSuccessScreen({ onDone }: { onDone: () => void }) {
  return (
    <StateResultView
      variant="success"
      icon="checkmark"
      title="You're All Set"
      subtitle="Password updated. Sign in with your new password."
      primaryLabel="Back to Login"
      onPrimary={onDone}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.colors.bg, padding: 20, justifyContent: 'center', gap: 12 },
  back: { fontSize: 13, fontWeight: '700', color: THEME.colors.obsidian },
  title: { fontSize: 24, fontWeight: '800', color: THEME.colors.obsidian },
  sub: { fontSize: 13, color: THEME.colors.muted },
  input: { backgroundColor: THEME.colors.card, borderRadius: 12, padding: 13, fontSize: 14 },
  codeInput: { textAlign: 'center', letterSpacing: 6, fontWeight: '800' },
});
