import React from 'react';
import { useRouter } from 'expo-router';
import { ProfileScreen } from '../../features/profile/ProfileScreen';
import { useRiderStore } from '../../store/useRiderStore';

export default function ProfileTabRoute() {
  const router = useRouter();
  const user = useRiderStore((s) => s.user);
  const profile = useRiderStore((s) => s.profile);
  const logout = useRiderStore((s) => s.logout);

  return (
    <ProfileScreen
      user={user}
      profile={profile}
      onOpenPersonal={() => router.push('/profile/personal')}
      onOpenVehicle={() => router.push('/profile/vehicle')}
      onOpenDocuments={() => router.push('/profile/documents')}
      onOpenAccountStatus={() => router.push('/profile/status')}
      onOpenSettings={() => router.push('/profile/settings')}
      onOpenFaq={() => router.push('/profile/faq')}
      onOpenSupport={() => router.push('/profile/support')}
      onLogout={() => void logout()}
    />
  );
}

