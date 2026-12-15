import React from 'react';
import { useRouter } from 'expo-router';
import { AccountRestrictedScreen } from '../../features/profile/ProfileFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function RestrictedRoute() {
  const router = useRouter();
  const logout = useRiderStore((s) => s.logout);

  return (
    <AccountRestrictedScreen
      onContactSupport={() => router.push('/profile/support')}
      onLogout={() => void logout()}
    />
  );
}

