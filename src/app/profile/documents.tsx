import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { DocumentVerifyScreen, type KycDraft } from '../../features/kyc/KycScreens';
import { DocumentsProfileScreen } from '../../features/profile/ProfileFlowScreens';
import { riderApi } from '../../services/api';
import { uploadKycDocumentsMap } from '../../services/mediaUpload';
import { useRiderStore } from '../../store/useRiderStore';

export default function DocumentsProfileRoute() {
  const router = useRouter();
  const token = useRiderStore((s) => s.token);
  const profile = useRiderStore((s) => s.profile);
  const refreshData = useRiderStore((s) => s.refreshData);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [docs, setDocs] = useState<KycDraft['documents']>({});

  if (uploading) {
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
        onBack={() => setUploading(false)}
        onNext={async () => {
          if (!token || submitting) return;
          setSubmitting(true);
          try {
            const payload = await uploadKycDocumentsMap(token, docs || {});
            if (Object.keys(payload).length === 0) {
              Alert.alert('Select Documents', 'Choose at least one photo to upload.');
              return;
            }
            await riderApi.submitKyc(token, payload);
            await refreshData();
            setUploading(false);
            Alert.alert('Submitted', 'Documents uploaded for verification.');
          } catch (e: unknown) {
            Alert.alert('Upload Failed', e instanceof Error ? e.message : 'Could not upload KYC.');
          } finally {
            setSubmitting(false);
          }
        }}
      />
    );
  }

  return (
    <DocumentsProfileScreen
      rider={profile}
      onReupload={() => setUploading(true)}
      onBack={() => router.back()}
    />
  );
}
