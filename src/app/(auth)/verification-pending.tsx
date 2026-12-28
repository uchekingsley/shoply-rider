import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  DocumentVerifyScreen,
  VerificationPendingScreen,
  type KycDraft,
} from '../../features/kyc/KycScreens';
import { riderApi } from '../../services/api';
import { uploadKycDocumentsMap } from '../../services/mediaUpload';
import { useRiderStore } from '../../store/useRiderStore';

export default function VerificationPendingRoute() {
  const router = useRouter();
  const token = useRiderStore((s) => s.token);
  const profile = useRiderStore((s) => s.profile);
  const refreshData = useRiderStore((s) => s.refreshData);

  const [reuploading, setReuploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [docs, setDocs] = useState<KycDraft['documents']>({});

  if (reuploading) {
    return (
      <DocumentVerifyScreen
        loading={submitting}
        draft={{
          firstName: '',
          lastName: '',
          email: '',
          phoneNumber: '',
          password: '',
          city: '',
          emergencyContact: '',
          vehicleType: 'motorcycle',
          plateNumber: '',
          vehicleModel: '',
          documents: docs,
        }}
        onChange={(patch) => setDocs(patch.documents || {})}
        onBack={() => setReuploading(false)}
        onNext={async () => {
          if (!token || submitting) return;
          setSubmitting(true);
          try {
            const kycPayload = await uploadKycDocumentsMap(token, docs || {});
            if (Object.keys(kycPayload).length === 0) {
              Alert.alert('Select Documents', 'Please select at least one document to upload.');
              return;
            }
            await riderApi.submitKyc(token, kycPayload);
            await refreshData();
            setReuploading(false);
            Alert.alert('Submitted', 'Your KYC documents have been resubmitted for review.');
          } catch (e: unknown) {
            Alert.alert('Upload Failed', e instanceof Error ? e.message : 'Unable to upload KYC');
          } finally {
            setSubmitting(false);
          }
        }}
      />
    );
  }

  return (
    <VerificationPendingScreen
      profile={profile}
      onReupload={() => setReuploading(true)}
      onContinue={() => router.replace('/(tabs)')}
    />
  );
}
