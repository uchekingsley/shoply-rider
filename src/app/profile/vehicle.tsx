import React from 'react';
import { useRouter } from 'expo-router';
import { VehicleProfileScreen } from '../../features/profile/ProfileFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function VehicleProfileRoute() {
  const router = useRouter();
  const token = useRiderStore((s) => s.token) || undefined;
  const profile = useRiderStore((s) => s.profile);
  const refreshData = useRiderStore((s) => s.refreshData);

  return (
    <VehicleProfileScreen
      token={token}
      rider={profile}
      onSaved={() => void refreshData()}
      onBack={() => router.back()}
    />
  );
}
