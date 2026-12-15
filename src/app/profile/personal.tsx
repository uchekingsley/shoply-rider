import React from 'react';
import { useRouter } from 'expo-router';
import { PersonalProfileScreen } from '../../features/profile/ProfileFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function PersonalProfileRoute() {
  const router = useRouter();
  const token = useRiderStore((s) => s.token) || undefined;
  const user = useRiderStore((s) => s.user);
  const profile = useRiderStore((s) => s.profile);
  const refreshData = useRiderStore((s) => s.refreshData);

  return (
    <PersonalProfileScreen
      token={token}
      user={user}
      rider={profile}
      onSaved={() => void refreshData()}
      onBack={() => router.back()}
    />
  );
}
