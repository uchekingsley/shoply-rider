import React from 'react';
import { useRouter } from 'expo-router';
import { FaqScreen } from '../../features/profile/ProfileFlowScreens';

export default function FaqRoute() {
  const router = useRouter();
  return <FaqScreen onBack={() => router.back()} />;
}

