import React from 'react';
import { useRouter } from 'expo-router';
import { LoginScreen } from '../../features/auth/LoginScreen';
import { useRiderStore } from '../../store/useRiderStore';

export default function LoginRoute() {
  const router = useRouter();
  const setSession = useRiderStore((s) => s.setSession);

  return (
    <LoginScreen
      onBack={() => router.back()}
      onForgotPassword={() => router.push('/(auth)/forgot-password')}
      onSuccess={(token, user, profile) => {
        void setSession(token, user, profile);
      }}
    />
  );
}

