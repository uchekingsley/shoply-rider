import React from 'react';
import { useRouter } from 'expo-router';
import { WelcomeScreen } from '../../features/auth/WelcomeScreen';

export default function WelcomeRoute() {
  const router = useRouter();
  return (
    <WelcomeScreen
      onRegister={() => router.push('/(auth)/register')}
      onLogin={() => router.push('/(auth)/login')}
    />
  );
}

