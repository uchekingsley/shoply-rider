import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ChangePasswordScreen,
  SettingsScreen,
} from '../../features/profile/ProfileFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function SettingsRoute() {
  const router = useRouter();
  const token = useRiderStore((s) => s.token) || undefined;
  const [changingPassword, setChangingPassword] = useState(false);

  if (changingPassword) {
    return (
      <ChangePasswordScreen
        token={token}
        onBack={() => setChangingPassword(false)}
      />
    );
  }

  return (
    <SettingsScreen
      onBack={() => router.back()}
      onChangePassword={() => setChangingPassword(true)}
    />
  );
}
