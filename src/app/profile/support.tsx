import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ContactSupportScreen,
  TicketDetailsScreen,
} from '../../features/profile/ProfileFlowScreens';
import { useRiderStore } from '../../store/useRiderStore';

export default function SupportRoute() {
  const router = useRouter();
  const token = useRiderStore((s) => s.token) || undefined;
  const setLastTicketSubject = useRiderStore((s) => s.setLastTicketSubject);
  const [submittedSubject, setSubmittedSubject] = useState<string | null>(null);

  if (submittedSubject) {
    return (
      <TicketDetailsScreen
        subject={submittedSubject}
        onDone={() => {
          setSubmittedSubject(null);
          router.back();
        }}
      />
    );
  }

  return (
    <ContactSupportScreen
      token={token}
      onBack={() => router.back()}
      onSubmitted={(subject) => {
        setLastTicketSubject(subject);
        setSubmittedSubject(subject);
      }}
    />
  );
}
