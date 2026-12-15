import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ForgotPasswordScreen,
  NewPasswordScreen,
  ResetOtpScreen,
  ResetSuccessScreen,
} from '../../features/auth/PasswordResetScreens';

export default function ForgotPasswordRoute() {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'otp' | 'new' | 'done'>('email');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');

  if (step === 'otp') {
    return (
      <ResetOtpScreen
        identifier={identifier}
        onBack={() => setStep('email')}
        onVerified={(verifiedCode) => {
          setCode(verifiedCode);
          setStep('new');
        }}
      />
    );
  }
  if (step === 'new') {
    return (
      <NewPasswordScreen
        identifier={identifier}
        code={code}
        onSaved={() => setStep('done')}
      />
    );
  }
  if (step === 'done') {
    return <ResetSuccessScreen onDone={() => router.replace('/(auth)/login')} />;
  }
  return (
    <ForgotPasswordScreen
      onBack={() => router.back()}
      onNext={(id) => {
        setIdentifier(id);
        setStep('otp');
      }}
    />
  );
}
