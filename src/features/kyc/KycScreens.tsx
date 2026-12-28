import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { riderApi } from '../../services/api';
import {
  isValidEmail,
  isValidNigerianPhone,
  sanitizePhoneInput,
} from '../../utils/validation';
import {
  pickRiderImage,
  uploadKycDocumentsMap,
  type KycImageMap,
  type PickedImage,
} from '../../services/mediaUpload';
import type { RiderProfile, RiderUser } from '../../types/rider';

export type KycDocumentsDraft = KycImageMap;

export interface KycDraft {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  city: string;
  emergencyContact: string;
  vehicleType: 'motorcycle' | 'bicycle' | 'car' | 'van';
  plateNumber: string;
  vehicleModel: string;
  documents?: KycDocumentsDraft;
}

export function RegisterScreen({
  draft,
  onChange,
  onBack,
  onNext,
}: {
  draft: KycDraft;
  onChange: (patch: Partial<KycDraft>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const handleContinue = () => {
    if (!draft.firstName.trim()) {
      Alert.alert('Required', 'Please enter your first name.');
      return;
    }
    if (!draft.lastName.trim()) {
      Alert.alert('Required', 'Please enter your last name.');
      return;
    }
    const cleanEmail = draft.email.trim();
    const cleanPhone = draft.phoneNumber.trim();
    if (!cleanEmail && !cleanPhone) {
      Alert.alert('Required', 'Please enter an email address or Nigerian phone number.');
      return;
    }
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    if (cleanPhone && !isValidNigerianPhone(cleanPhone)) {
      Alert.alert('Invalid Phone', 'Please enter a valid Nigerian phone number (e.g. 08031234567).');
      return;
    }
    if (draft.password.length < 6) {
      Alert.alert('Invalid Password', 'Password must be at least 6 characters.');
      return;
    }
    onNext();
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Pressable onPress={onBack}><Text style={styles.back}>← Back</Text></Pressable>
      <Text style={styles.title}>Create Rider Account</Text>
      <View style={styles.row}>
        <TextInput style={[styles.input, { flex: 1 }]} placeholder="First Name" value={draft.firstName} onChangeText={(v) => onChange({ firstName: v })} />
        <TextInput style={[styles.input, { flex: 1 }]} placeholder="Last Name" value={draft.lastName} onChangeText={(v) => onChange({ lastName: v })} />
      </View>
      <TextInput style={styles.input} placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={draft.email} onChangeText={(v) => onChange({ email: v })} />
      <TextInput style={styles.input} placeholder="Phone (0803...)" keyboardType="phone-pad" value={draft.phoneNumber} onChangeText={(v) => onChange({ phoneNumber: sanitizePhoneInput(v) })} />
      <TextInput style={styles.input} placeholder="Password (min 6 chars)" secureTextEntry value={draft.password} onChangeText={(v) => onChange({ password: v })} />
      <Pressable onPress={handleContinue} style={styles.btn}><Text style={styles.btnText}>Continue →</Text></Pressable>
    </ScrollView>
  );
}

// Note: Stub screen — no backend phone OTP verification endpoint exists yet.
export function PhoneVerifyScreen({
  phone,
  onBack,
  onNext,
}: {
  phone: string;
  onBack: () => void;
  onNext: () => void;
}) {
  const [otp, setOtp] = useState('');
  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Pressable onPress={onBack}><Text style={styles.back}>← Back</Text></Pressable>
        <Text style={styles.title}>Verify Phone</Text>
        <Text style={styles.sub}>Enter the 4-digit OTP sent to {phone || 'your phone'}.</Text>
        <TextInput style={[styles.input, { textAlign: 'center', letterSpacing: 8, fontWeight: '800' }]} placeholder="0000" maxLength={4} keyboardType="number-pad" value={otp} onChangeText={setOtp} />
        <Pressable onPress={onNext} style={styles.btn}><Text style={styles.btnText}>Verify &amp; Continue</Text></Pressable>
      </View>
    </View>
  );
}

export function PersonalInfoScreen({
  draft,
  onChange,
  onBack,
  onNext,
}: {
  draft: KycDraft;
  onChange: (patch: Partial<KycDraft>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const handleNext = () => {
    const cleanEmergency = draft.emergencyContact.trim();
    if (cleanEmergency && !isValidNigerianPhone(cleanEmergency)) {
      Alert.alert(
        'Invalid Phone',
        'Please enter a valid Nigerian phone number for your emergency contact.'
      );
      return;
    }
    onNext();
  };

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Pressable onPress={onBack}><Text style={styles.back}>← Back</Text></Pressable>
        <Text style={styles.title}>Personal Details</Text>
        <TextInput style={styles.input} placeholder="City (e.g. Ikeja, Lagos)" value={draft.city} onChangeText={(v) => onChange({ city: v })} />
        <TextInput style={styles.input} placeholder="Emergency Contact" keyboardType="phone-pad" value={draft.emergencyContact} onChangeText={(v) => onChange({ emergencyContact: sanitizePhoneInput(v) })} />
        <Pressable onPress={handleNext} style={styles.btn}><Text style={styles.btnText}>Next: Vehicle Info →</Text></Pressable>
      </View>
    </View>
  );
}

export function VehicleInfoScreen({
  draft,
  onChange,
  onBack,
  onNext,
}: {
  draft: KycDraft;
  onChange: (patch: Partial<KycDraft>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Pressable onPress={onBack}><Text style={styles.back}>← Back</Text></Pressable>
        <Text style={styles.title}>Vehicle Information</Text>
        <View style={styles.row}>
          {(['motorcycle', 'bicycle', 'car', 'van'] as const).map((v) => (
            <Pressable key={v} onPress={() => onChange({ vehicleType: v })} style={[styles.chip, draft.vehicleType === v && styles.chipActive]}>
              <Text style={[styles.chipText, draft.vehicleType === v && { color: '#141414' }]}>{v}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput style={styles.input} placeholder="Plate Number (LAG-402-XY)" autoCapitalize="characters" value={draft.plateNumber} onChangeText={(v) => onChange({ plateNumber: v })} />
        <TextInput style={styles.input} placeholder="Vehicle Model" value={draft.vehicleModel} onChangeText={(v) => onChange({ vehicleModel: v })} />
        <Pressable onPress={onNext} style={styles.btn}><Text style={styles.btnText}>Next: Documents →</Text></Pressable>
      </View>
    </View>
  );
}

export function DocumentVerifyScreen({
  draft,
  loading = false,
  onChange,
  onBack,
  onNext,
}: {
  draft?: KycDraft;
  loading?: boolean;
  onChange?: (patch: Partial<KycDraft>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [localDocs, setLocalDocs] = useState<KycDocumentsDraft>(draft?.documents || {});
  const docs = draft?.documents ?? localDocs;

  const docItems: Array<{
    key: keyof KycDocumentsDraft;
    label: string;
    source: 'camera' | 'library';
  }> = [
    { key: 'license', label: "Rider's License", source: 'library' },
    { key: 'nin', label: 'National ID (NIN)', source: 'library' },
    { key: 'insurance', label: 'Vehicle Insurance', source: 'library' },
    { key: 'selfie', label: 'Selfie Verification', source: 'camera' },
  ];

  const handlePick = async (key: keyof KycDocumentsDraft, source: 'camera' | 'library') => {
    try {
      const picked = await pickRiderImage(source);
      if (!picked) return;
      const nextDocs = { ...docs, [key]: picked };
      setLocalDocs(nextDocs);
      onChange?.({ documents: nextDocs });
    } catch (err) {
      Alert.alert('Upload', err instanceof Error ? err.message : 'Unable to select image.');
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Pressable onPress={onBack}><Text style={styles.back}>← Back</Text></Pressable>
        <Text style={styles.title}>Document Verification</Text>
        <Text style={styles.sub}>Photos are uploaded securely to Supabase Storage during submission.</Text>
        {docItems.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => void handlePick(item.key, item.source)}
            style={styles.card}
          >
            <Text style={styles.cardTitle}>{item.label}</Text>
            <Text style={styles.pill}>
              {docs[item.key] ? 'Selected ✓' : item.source === 'camera' ? 'Take Selfie' : 'Select Photo'}
            </Text>
          </Pressable>
        ))}
        <Pressable
          onPress={onNext}
          disabled={loading}
          style={[styles.btn, loading && styles.btnDisabled]}
        >
          {loading ? (
            <ActivityIndicator color="#141414" />
          ) : (
            <Text style={styles.btnText}>Review Application →</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

export function ReviewApplicationScreen({
  draft,
  onBack,
  onSubmitted,
}: {
  draft: KycDraft;
  onBack: () => void;
  onSubmitted: (token: string, user: RiderUser, profile: RiderProfile) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await riderApi.registerRider({
        firstName: draft.firstName.trim(),
        lastName: draft.lastName.trim(),
        email: draft.email.trim() || undefined,
        phoneNumber: draft.phoneNumber.trim() || undefined,
        password: draft.password,
        vehicleType: draft.vehicleType,
        plateNumber: draft.plateNumber.trim() || undefined,
        vehicleModel: draft.vehicleModel.trim() || undefined,
        city: draft.city.trim() || undefined,
        emergencyContact: draft.emergencyContact.trim() || undefined,
      });

      let finalProfile = res.riderProfile;
      const kycPayload = await uploadKycDocumentsMap(res.accessToken, draft.documents || {});

      if (Object.keys(kycPayload).length > 0) {
        const kycRes = await riderApi.submitKyc(res.accessToken, kycPayload);
        finalProfile = kycRes.riderProfile;
      }

      onSubmitted(res.accessToken, res.user, finalProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <Pressable onPress={onBack}><Text style={styles.back}>← Back</Text></Pressable>
        <Text style={styles.title}>Review Application</Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.card}>
          <View>
            <Text style={styles.cardTitle}>{draft.firstName} {draft.lastName}</Text>
            <Text style={styles.sub}>{draft.vehicleType} • {draft.plateNumber || 'No plate'}</Text>
          </View>
        </View>
        <Pressable onPress={handleSubmit} disabled={loading} style={styles.btn}>
          {loading ? <ActivityIndicator color="#141414" /> : <Text style={styles.btnText}>Submit Application</Text>}
        </Pressable>
      </View>
    </View>
  );
}

export function ApplicationSubmittedScreen({ onCheckStatus }: { onCheckStatus: () => void }) {
  return (
    <View style={[styles.root, { backgroundColor: '#141414', justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
      <Text style={styles.pill}>✓ Submitted</Text>
      <Text style={[styles.title, { color: '#FFFFFF', marginTop: 12 }]}>Application Received</Text>
      <Text style={[styles.sub, { color: '#A3A3A3', textAlign: 'center', marginTop: 6 }]}>Our dispatch team is reviewing your documents.</Text>
      <Pressable onPress={onCheckStatus} style={[styles.btn, { width: '100%', marginTop: 20 }]}>
        <Text style={styles.btnText}>Check Status</Text>
      </Pressable>
    </View>
  );
}

export function VerificationPendingScreen({
  profile,
  onReupload,
  onContinue,
}: {
  profile?: RiderProfile | null;
  onReupload?: () => void;
  onContinue: () => void;
}) {
  const isRejected = profile?.verificationStatus === 'rejected';
  return (
    <View style={styles.root}>
      <View style={styles.content}>
        <View style={[styles.card, { backgroundColor: '#141414' }]}>
          <Text style={[styles.cardTitle, { color: '#FFFFFF' }]}>
            {isRejected ? 'Verification Rejected' : 'Verification Pending'}
          </Text>
        </View>
        <View
          style={[
            styles.card,
            {
              backgroundColor: isRejected ? '#FEE2E2' : '#FEF3C7',
              borderColor: isRejected ? '#FCA5A5' : '#FDE68A',
            },
          ]}
        >
          <Text style={{ color: isRejected ? '#991B1B' : '#92400E', fontSize: 13, fontWeight: '600' }}>
            {isRejected && profile?.rejectionReason
              ? `Reason: ${profile.rejectionReason}`
              : 'Your rider profile is under admin review. You can enter the app and go online once approved.'}
          </Text>
        </View>
        {onReupload ? (
          <Pressable
            onPress={onReupload}
            style={[styles.btn, { backgroundColor: '#141414' }]}
          >
            <Text style={[styles.btnText, { color: '#94C83D' }]}>
              {isRejected ? 'Re-upload KYC Documents' : 'Update KYC Documents'}
            </Text>
          </Pressable>
        ) : null}
        <Pressable onPress={onContinue} style={styles.btn}><Text style={styles.btnText}>Continue to Rider App</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F5F2' },
  content: { padding: 20, gap: 12, flexGrow: 1, justifyContent: 'center' },
  back: { fontSize: 13, fontWeight: '700', color: '#141414' },
  title: { fontSize: 24, fontWeight: '800', color: '#141414' },
  sub: { fontSize: 13, color: '#666' },
  row: { flexDirection: 'row', gap: 10 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 13, fontSize: 14 },
  chip: { flex: 1, backgroundColor: '#FFFFFF', paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  chipActive: { backgroundColor: '#94C83D' },
  chipText: { fontSize: 12, fontWeight: '700', color: '#666', textTransform: 'capitalize' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#E5E7EB' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#141414' },
  pill: { backgroundColor: '#ECFCCB', color: '#3F6212', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, fontSize: 11, fontWeight: '800' },
  btn: { backgroundColor: '#94C83D', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 6 },
  btnDisabled: { opacity: 0.65 },
  btnText: { color: '#141414', fontSize: 14, fontWeight: '800' },
  error: { color: '#B91C1C', fontSize: 12, fontWeight: '600' },
});

