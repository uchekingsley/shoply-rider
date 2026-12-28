import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { riderApi } from '../../services/api';
import {
  isValidEmail,
  isValidNigerianPhone,
  sanitizePhoneInput,
} from '../../utils/validation';
import {
  ActionButton,
  FormField,
  HeaderBar,
  StateResultView,
  StatusBadge,
  SurfaceCard,
} from '../../shared/components';
import { THEME } from '../../shared/theme';
import type { RiderProfile, RiderUser } from '../../types/rider';

// 1. PersonalProfileScreen (View + Edit)
export function PersonalProfileScreen({
  token,
  user,
  rider,
  onSaved,
  onBack,
}: {
  token?: string;
  user: RiderUser | null;
  rider: RiderProfile | null;
  onSaved?: () => void;
  onBack: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(rider?.fullName || user?.fullName || '');
  const [email, setEmail] = useState(rider?.email || user?.email || '');
  const [phoneNumber, setPhoneNumber] = useState(rider?.phoneNumber || user?.phoneNumber || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!token) {
      Alert.alert('Sign In Required', 'Please sign in again to update your personal details.');
      return;
    }
    const cleanEmail = email.trim();
    const cleanPhone = phoneNumber.trim();
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    if (cleanPhone && !isValidNigerianPhone(cleanPhone)) {
      Alert.alert('Invalid Phone', 'Please enter a valid Nigerian phone number (e.g. 08031234567).');
      return;
    }
    setSaving(true);
    try {
      const parts = fullName.trim().split(/\s+/);
      await riderApi.updatePersonalProfile(token, {
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' ') || '',
        email: cleanEmail || undefined,
        phoneNumber: cleanPhone || undefined,
      });
      onSaved?.();
      setEditing(false);
      Alert.alert('Saved', 'Personal details updated.');
    } catch (e: unknown) {
      Alert.alert('Update Failed', e instanceof Error ? e.message : 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar
        title="Personal Information"
        onBack={onBack}
        rightElement={
          token ? (
            <TouchableOpacity onPress={() => setEditing((v) => !v)}>
              <Text style={styles.editLink}>{editing ? 'Cancel' : 'Edit'}</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SurfaceCard style={styles.formGap}>
          <FormField
            label="Full Name"
            value={fullName}
            onChangeText={setFullName}
            editable={editing}
          />
          <FormField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            editable={editing}
          />
          <FormField
            label="Phone Number"
            value={phoneNumber}
            onChangeText={(value) => setPhoneNumber(sanitizePhoneInput(value))}
            keyboardType="phone-pad"
            editable={editing}
          />
        </SurfaceCard>
      </ScrollView>
      {editing && (
        <View style={styles.footer}>
          <ActionButton
            title="Save Personal Details"
            onPress={() => void handleSave()}
            loading={saving}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

// 2. VehicleProfileScreen (View + Edit)
export function VehicleProfileScreen({
  token,
  rider,
  onSaved,
  onBack,
}: {
  token?: string;
  rider: RiderProfile | null;
  onSaved?: () => void;
  onBack: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [vehicleType, setVehicleType] = useState(rider?.vehicleType || 'motorcycle');
  const [plateNumber, setPlateNumber] = useState(rider?.plateNumber || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!token) {
      Alert.alert('Sign In Required', 'Please sign in again to update your vehicle details.');
      return;
    }
    setSaving(true);
    try {
      await riderApi.updateVehicle(token, {
        vehicleType,
        plateNumber: plateNumber.trim().toUpperCase(),
      });
      onSaved?.();
      setEditing(false);
      Alert.alert('Saved', 'Vehicle details updated.');
    } catch (e: unknown) {
      Alert.alert('Update Failed', e instanceof Error ? e.message : 'Unable to save vehicle');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar
        title="Vehicle Details"
        onBack={onBack}
        rightElement={
          token ? (
            <TouchableOpacity onPress={() => setEditing((v) => !v)}>
              <Text style={styles.editLink}>{editing ? 'Cancel' : 'Edit'}</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SurfaceCard style={styles.formGap}>
          <Text style={styles.label}>VEHICLE TYPE</Text>
          <View style={styles.chipRow}>
            {(['motorcycle', 'bicycle', 'car', 'van'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                disabled={!editing}
                onPress={() => setVehicleType(t)}
                style={[styles.chip, vehicleType === t && styles.chipActive]}
              >
                <Text style={[styles.chipText, vehicleType === t && styles.chipTextActive]}>
                  {t}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <FormField
            label="Plate Number"
            value={plateNumber}
            onChangeText={setPlateNumber}
            autoCapitalize="characters"
            editable={editing}
            placeholder="LAG-402-XY"
          />
        </SurfaceCard>
      </ScrollView>
      {editing && (
        <View style={styles.footer}>
          <ActionButton
            title="Save Vehicle Details"
            onPress={() => void handleSave()}
            loading={saving}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

// 3. DocumentsProfileScreen
export function DocumentsProfileScreen({
  rider,
  onReupload,
  onBack,
}: {
  rider: RiderProfile | null;
  onReupload?: () => void;
  onBack: () => void;
}) {
  const isApproved = rider?.verificationStatus === 'approved';
  const docs = [
    { name: 'National ID / NIN', path: rider?.idDocumentPath },
    { name: 'Driver’s License', path: rider?.driversLicensePath },
    { name: 'Vehicle Insurance', path: rider?.vehicleInsurancePath },
    { name: 'Selfie Verification', path: rider?.selfiePath },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="KYC Documents" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {docs.map((d) => (
          <SurfaceCard key={d.name}>
            <View style={styles.switchRow}>
              <Text style={styles.val}>{d.name}</Text>
              <StatusBadge status={isApproved ? 'approved' : d.path ? 'pending' : 'rejected'} />
            </View>
          </SurfaceCard>
        ))}
      </ScrollView>
      {onReupload ? (
        <View style={styles.footer}>
          <ActionButton title="Upload / Update KYC Documents" onPress={onReupload} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

// 4. AccountStatusScreen
export function AccountStatusScreen({
  rider,
  onBack,
}: {
  rider: RiderProfile | null;
  onBack: () => void;
}) {
  const status = rider?.verificationStatus || 'pending';
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Account Status" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SurfaceCard dark label="VERIFICATION STATUS">
          <StatusBadge status={status} />
        </SurfaceCard>
        <SurfaceCard>
          <Text style={styles.muted}>
            {status === 'approved'
              ? 'Your rider account is active and eligible to receive Shoply delivery assignments.'
              : rider?.rejectionReason
                ? `Rejection reason: ${rider.rejectionReason}`
                : 'Your documents are under review. You will be notified once approved.'}
          </Text>
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

// 5. SettingsScreen
export function SettingsScreen({
  onBack,
  onChangePassword,
}: {
  onBack: () => void;
  onChangePassword: () => void;
}) {
  const [pushEnabled, setPushEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Settings" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SurfaceCard>
          <View style={styles.switchRow}>
            <Text style={styles.val}>Push Notifications</Text>
            <Switch value={pushEnabled} onValueChange={setPushEnabled} />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.val}>Assignment Sound Alerts</Text>
            <Switch value={soundEnabled} onValueChange={setSoundEnabled} />
          </View>
        </SurfaceCard>

        <SurfaceCard onPress={onChangePassword}>
          <Text style={styles.val}>Change Password →</Text>
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

// 6. ChangePasswordScreen
export function ChangePasswordScreen({
  token,
  onBack,
}: {
  token?: string;
  onBack: () => void;
}) {
  const [current, setCurrent] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!current || nextPass.length < 6 || nextPass !== confirm) {
      Alert.alert(
        'Invalid Password',
        'Ensure new passwords match and are at least 6 characters.'
      );
      return;
    }
    if (!token) {
      Alert.alert('Sign In Required', 'Please sign in again to change your password.');
      return;
    }
    setLoading(true);
    try {
      await riderApi.changePassword(token, current, nextPass);
      Alert.alert('Updated', 'Your password has been updated.', [{ text: 'OK', onPress: onBack }]);
    } catch (e: unknown) {
      Alert.alert('Failed', e instanceof Error ? e.message : 'Unable to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Change Password" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SurfaceCard style={styles.formGap}>
          <FormField
            label="Current Password"
            secureTextEntry
            value={current}
            onChangeText={setCurrent}
          />
          <FormField
            label="New Password"
            secureTextEntry
            value={nextPass}
            onChangeText={setNextPass}
          />
          <FormField
            label="Confirm New Password"
            secureTextEntry
            value={confirm}
            onChangeText={setConfirm}
          />
        </SurfaceCard>
      </ScrollView>
      <View style={styles.footer}>
        <ActionButton title="Update Password" onPress={() => void handleSave()} loading={loading} />
      </View>
    </SafeAreaView>
  );
}

// 7. FaqScreen
export function FaqScreen({ onBack }: { onBack: () => void }) {
  const faqs = [
    { q: 'How do I receive deliveries?', a: 'Toggle your status to Online on the Home tab.' },
    { q: 'When are payouts settled?', a: 'Completed delivery fees are credited to your wallet immediately.' },
    { q: 'What if a customer is unreachable?', a: 'Use Report Issue on the active delivery screen.' },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="FAQs" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {faqs.map((item) => (
          <SurfaceCard key={item.q}>
            <Text style={styles.val}>{item.q}</Text>
            <Text style={styles.muted}>{item.a}</Text>
          </SurfaceCard>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

// 8. ContactSupportScreen
export function ContactSupportScreen({
  token,
  onBack,
  onSubmitted,
}: {
  token?: string;
  onBack: () => void;
  onSubmitted: (subject: string) => void;
}) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    const cleanSub = subject.trim();
    const cleanMsg = message.trim();
    if (!cleanSub || !cleanMsg) {
      Alert.alert('Required', 'Please enter both a subject and message.');
      return;
    }
    if (!token) {
      Alert.alert('Sign In Required', 'Please sign in again to submit a support ticket.');
      return;
    }
    setLoading(true);
    try {
      await riderApi.createSupportTicket(token, { subject: cleanSub, message: cleanMsg });
      onSubmitted(cleanSub);
    } catch (e: unknown) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not send ticket');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Contact Support" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SurfaceCard style={styles.formGap}>
          <FormField
            label="Subject"
            value={subject}
            onChangeText={setSubject}
            placeholder="e.g. Payout delay"
          />
          <FormField
            label="Message"
            value={message}
            onChangeText={setMessage}
            multiline
            style={styles.textArea}
            placeholder="Describe your issue..."
          />
        </SurfaceCard>
      </ScrollView>
      <View style={styles.footer}>
        <ActionButton title="Send Ticket" onPress={() => void handleSend()} loading={loading} />
      </View>
    </SafeAreaView>
  );
}

// 9. TicketDetailsScreen
export function TicketDetailsScreen({
  subject,
  onDone,
}: {
  subject: string;
  onDone: () => void;
}) {
  return (
    <StateResultView
      variant="success"
      icon="checkmark"
      title="Ticket Submitted"
      subtitle={`"${subject}" has been received by Shoply Rider Support. We will respond shortly.`}
      primaryLabel="Back to Support"
      onPrimary={onDone}
    />
  );
}

// 10. AccountRestrictedScreen
export function AccountRestrictedScreen({
  reason,
  onContactSupport,
  onLogout,
}: {
  reason?: string;
  onContactSupport: () => void;
  onLogout: () => void;
}) {
  return (
    <StateResultView
      variant="danger"
      icon="alert"
      title="Account Restricted"
      subtitle={
        reason ||
        'Your rider account is currently suspended or restricted. Please contact support.'
      }
      primaryLabel="Contact Support"
      onPrimary={onContactSupport}
      secondaryLabel="Sign Out"
      onSecondary={onLogout}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.bg },
  scroll: { padding: THEME.spacing.lg, gap: THEME.spacing.md },
  editLink: { fontSize: 14, fontWeight: '700', color: THEME.colors.obsidian },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  label: { fontSize: 11, color: THEME.colors.muted, fontWeight: '800' },
  val: { fontSize: 15, fontWeight: '700', color: THEME.colors.obsidian },
  muted: { fontSize: 13, color: THEME.colors.muted, marginTop: 4, lineHeight: 19 },
  formGap: { gap: THEME.spacing.md },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: THEME.radius.sm,
    backgroundColor: THEME.colors.bg,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },
  chipActive: { backgroundColor: THEME.colors.obsidian, borderColor: THEME.colors.obsidian },
  chipText: { fontSize: 12, fontWeight: '700', color: THEME.colors.muted, textTransform: 'capitalize' },
  chipTextActive: { color: THEME.colors.lime },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  footer: {
    padding: THEME.spacing.lg,
    backgroundColor: THEME.colors.card,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
});
