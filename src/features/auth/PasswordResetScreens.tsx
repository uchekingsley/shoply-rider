import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export function ForgotPasswordScreen({
  onBack,
  onNext,
}: {
  onBack: () => void;
  onNext: (identifier: string) => void;
}) {
  const [identifier, setIdentifier] = useState('');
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
      <Pressable onPress={() => onNext(identifier.trim())} style={styles.btn}>
        <Text style={styles.btnText}>Send 6-Digit Code</Text>
      </Pressable>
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
  onVerified: () => void;
}) {
  const [code, setCode] = useState('');
  return (
    <View style={styles.root}>
      <Pressable onPress={onBack}><Text style={styles.back}>← Back</Text></Pressable>
      <Text style={styles.title}>Enter Reset Code</Text>
      <Text style={styles.sub}>Sent 6-digit code to {identifier || 'your contact'}.</Text>
      <TextInput
        style={[styles.input, { textAlign: 'center', letterSpacing: 6, fontWeight: '800' }]}
        placeholder="000000"
        keyboardType="number-pad"
        maxLength={6}
        value={code}
        onChangeText={setCode}
      />
      <Pressable onPress={onVerified} style={styles.btn}>
        <Text style={styles.btnText}>Verify Code</Text>
      </Pressable>
    </View>
  );
}

export function NewPasswordScreen({ onSaved }: { onSaved: () => void }) {
  const [pass, setPass] = useState('');
  const [confirm, setConfirm] = useState('');
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Create New Password</Text>
      <TextInput style={styles.input} placeholder="New password (min 6 chars)" secureTextEntry value={pass} onChangeText={setPass} />
      <TextInput style={styles.input} placeholder="Confirm password" secureTextEntry value={confirm} onChangeText={setConfirm} />
      <Pressable onPress={onSaved} style={styles.btn}>
        <Text style={styles.btnText}>Update Password</Text>
      </Pressable>
    </View>
  );
}

export function ResetSuccessScreen({ onDone }: { onDone: () => void }) {
  return (
    <View style={[styles.root, { backgroundColor: '#141414', alignItems: 'center' }]}>
      <Text style={styles.pill}>✓ Password Updated</Text>
      <Text style={[styles.title, { color: '#FFFFFF', marginTop: 12 }]}>You're All Set</Text>
      <Text style={[styles.sub, { textAlign: 'center' }]}>Sign in with your new password.</Text>
      <Pressable onPress={onDone} style={[styles.btn, { width: '100%', marginTop: 16 }]}>
        <Text style={styles.btnText}>Back to Login</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F5F2', padding: 20, justifyContent: 'center', gap: 12 },
  back: { fontSize: 13, fontWeight: '700', color: '#141414' },
  title: { fontSize: 24, fontWeight: '800', color: '#141414' },
  sub: { fontSize: 13, color: '#666' },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 13, fontSize: 14 },
  btn: { backgroundColor: '#94C83D', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#141414', fontSize: 14, fontWeight: '800' },
  pill: { backgroundColor: '#ECFCCB', color: '#3F6212', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, fontWeight: '800' },
});

