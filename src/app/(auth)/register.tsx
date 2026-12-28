import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ApplicationSubmittedScreen,
  DocumentVerifyScreen,
  PersonalInfoScreen,
  PhoneVerifyScreen,
  RegisterScreen,
  ReviewApplicationScreen,
  VehicleInfoScreen,
  type KycDraft,
} from '../../features/kyc/KycScreens';
import { useRiderStore } from '../../store/useRiderStore';
import type { RiderProfile, RiderUser } from '../../types/rider';

type KycStep = 'register' | 'otp' | 'personal' | 'vehicle' | 'docs' | 'review' | 'submitted';

export default function RegisterRoute() {
  const router = useRouter();
  const setSession = useRiderStore((s) => s.setSession);

  const [step, setStep] = useState<KycStep>('register');
  const [pendingAuth, setPendingAuth] = useState<{
    token: string;
    user: RiderUser;
    profile: RiderProfile | null;
  } | null>(null);
  const [draft, setDraft] = useState<KycDraft>({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    city: 'Lagos',
    emergencyContact: '',
    vehicleType: 'motorcycle',
    plateNumber: '',
    vehicleModel: '',
  });

  const patchDraft = (patch: Partial<KycDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

  if (step === 'otp') {
    return (
      <PhoneVerifyScreen
        phone={draft.phoneNumber || draft.email}
        onBack={() => setStep('register')}
        onNext={() => setStep('personal')}
      />
    );
  }
  if (step === 'personal') {
    return (
      <PersonalInfoScreen
        draft={draft}
        onChange={patchDraft}
        onBack={() => setStep('register')}
        onNext={() => setStep('vehicle')}
      />
    );
  }
  if (step === 'vehicle') {
    return (
      <VehicleInfoScreen
        draft={draft}
        onChange={patchDraft}
        onBack={() => setStep('personal')}
        onNext={() => setStep('docs')}
      />
    );
  }
  if (step === 'docs') {
    return (
      <DocumentVerifyScreen
        draft={draft}
        onChange={patchDraft}
        onBack={() => setStep('vehicle')}
        onNext={() => setStep('review')}
      />
    );
  }
  if (step === 'review') {
    return (
      <ReviewApplicationScreen
        draft={draft}
        onBack={() => setStep('docs')}
        onSubmitted={(token, user, profile) => {
          setPendingAuth({ token, user, profile });
          setStep('submitted');
        }}
      />
    );
  }
  if (step === 'submitted') {
    return (
      <ApplicationSubmittedScreen
        onCheckStatus={() => {
          if (pendingAuth) {
            void setSession(pendingAuth.token, pendingAuth.user, pendingAuth.profile);
          } else {
            router.replace('/(auth)/verification-pending');
          }
        }}
      />
    );
  }

  return (
    <RegisterScreen
      draft={draft}
      onChange={patchDraft}
      onBack={() => router.back()}
      onNext={() => setStep('personal')}
    />
  );
}
