import React from 'react';
import { useRouter } from 'expo-router';
import { AccountStatusScreen } from '../../features/profile/ProfileFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function AccountStatusRoute() {
  const router = useRouter();
  const profile = useRiderStore((s) => s.profile);
  return <AccountStatusScreen rider={profile} onBack={() => router.back()} />;
}

