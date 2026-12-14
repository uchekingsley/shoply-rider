import React, { useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RiderProfile, RiderUser } from '../../types/rider';

const THEME = {
  obsidian: '#141414',
  lime: '#94C83D',
  bg: '#F4F5F2',
  card: '#FFFFFF',
  border: '#E5E7EB',
  muted: '#6B7280',
  danger: '#DC2626',
  warning: '#D97706',
  success: '#16A34A',
};

function HeaderBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backBtnText}>←</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{title}</Text>
      <View style={styles.backBtnPlaceholder} />
    </View>
  );
}

// 1. PersonalProfileScreen
export function PersonalProfileScreen({
  user,
  rider,
  onBack,
}: {
  user: RiderUser | null;
  rider: RiderProfile | null;
  onBack: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Personal Information" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Full Name</Text>
            <Text style={styles.val}>{rider?.fullName || user?.fullName || 'Rider'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.val}>{rider?.email || user?.email || 'Not set'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Phone Number</Text>
            <Text style={styles.val}>{rider?.phoneNumber || user?.phoneNumber || 'Not set'}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// 2. VehicleProfileScreen
export function VehicleProfileScreen({
  rider,
  onBack,
}: {
  rider: RiderProfile | null;
  onBack: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Vehicle Details" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Vehicle Type</Text>
            <Text style={styles.val}>{rider?.vehicleType || 'Motorcycle'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Plate Number</Text>
            <Text style={styles.val}>{rider?.plateNumber || 'Not provided'}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// 3. DocumentsProfileScreen
export function DocumentsProfileScreen({
  rider,
  onBack,
}: {
  rider: RiderProfile | null;
  onBack: () => void;
}) {
  const docs = [
    { name: 'National ID / NIN', status: 'Verified' },
    { name: 'Driver’s License', status: rider?.verificationStatus === 'approved' ? 'Verified' : 'Pending' },
    { name: 'Vehicle Insurance', status: rider?.verificationStatus === 'approved' ? 'Verified' : 'Pending' },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="KYC Documents" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {docs.map((d) => (
          <View key={d.name} style={styles.card}>
            <Text style={styles.val}>{d.name}</Text>
            <Text style={styles.statusTag}>{d.status}</Text>
          </View>
        ))}
      </ScrollView>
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
        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>VERIFICATION STATUS</Text>
          <Text style={styles.heroTitle}>{status.toUpperCase()}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.muted}>
            {status === 'approved'
              ? 'Your rider account is active and eligible to receive Shoply delivery assignments.'
              : 'Your documents are under review. You will be notified once approved.'}
          </Text>
        </View>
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
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <Text style={styles.val}>Push Notifications</Text>
            <Switch value={pushEnabled} onValueChange={setPushEnabled} />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.val}>Assignment Sound Alerts</Text>
            <Switch value={soundEnabled} onValueChange={setSoundEnabled} />
          </View>
        </View>

        <TouchableOpacity style={styles.card} onPress={onChangePassword}>
          <Text style={styles.val}>Change Password →</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// 6. ChangePasswordScreen
export function ChangePasswordScreen({ onBack }: { onBack: () => void }) {
  const [current, setCurrent] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [confirm, setConfirm] = useState('');

  const handleSave = () => {
    if (!current || nextPass.length < 6 || nextPass !== confirm) {
      Alert.alert('Invalid Password', 'Ensure new passwords match and are at least 6 characters.');
      return;
    }
    Alert.alert('Updated', 'Your password has been updated.', [{ text: 'OK', onPress: onBack }]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Change Password" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.label}>Current Password</Text>
          <TextInput style={styles.input} secureTextEntry value={current} onChangeText={setCurrent} />
          <Text style={[styles.label, styles.mt12]}>New Password</Text>
          <TextInput style={styles.input} secureTextEntry value={nextPass} onChangeText={setNextPass} />
          <Text style={[styles.label, styles.mt12]}>Confirm New Password</Text>
          <TextInput style={styles.input} secureTextEntry value={confirm} onChangeText={setConfirm} />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleSave}>
          <Text style={styles.primaryBtnText}>Update Password</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 7. FaqScreen
export function FaqScreen({ onBack }: { onBack: () => void }) {
  const faqs = [
    { q: 'How do I receive deliveries?', a: 'Toggle your status to Online on the Home tab.' },
    { q: 'When are payouts settled?', a: 'Completed delivery fees are added to your balance immediately.' },
    { q: 'What if a customer is unreachable?', a: 'Use Report Issue on the active delivery screen.' },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="FAQs" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {faqs.map((item) => (
          <View key={item.q} style={styles.card}>
            <Text style={styles.val}>{item.q}</Text>
            <Text style={styles.muted}>{item.a}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

// 8. ContactSupportScreen
export function ContactSupportScreen({
  onBack,
  onSubmitted,
}: {
  onBack: () => void;
  onSubmitted: (subject: string) => void;
}) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Required', 'Please enter both a subject and message.');
      return;
    }
    onSubmitted(subject.trim());
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Contact Support" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={styles.label}>Subject</Text>
          <TextInput
            style={styles.input}
            value={subject}
            onChangeText={setSubject}
            placeholder="e.g. Payout delay"
          />
          <Text style={[styles.label, styles.mt12]}>Message</Text>
          <TextInput
            style={styles.textArea}
            value={message}
            onChangeText={setMessage}
            multiline
            placeholder="Describe your issue..."
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleSend}>
          <Text style={styles.primaryBtnText}>Send Ticket</Text>
        </TouchableOpacity>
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
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.centerContainer}>
        <View style={styles.successCircle}>
          <Text style={styles.successCheck}>✓</Text>
        </View>
        <Text style={styles.heroDarkTitle}>Ticket Submitted</Text>
        <Text style={styles.mutedCenter}>
          "{subject}" has been received by Shoply Rider Support. We will respond shortly.
        </Text>
        <TouchableOpacity style={[styles.primaryBtn, styles.fullWidth]} onPress={onDone}>
          <Text style={styles.primaryBtnText}>Back to Support</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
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
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.centerContainer}>
        <View style={styles.dangerCircle}>
          <Text style={styles.dangerIcon}>!</Text>
        </View>
        <Text style={styles.heroDarkTitle}>Account Restricted</Text>
        <Text style={styles.mutedCenter}>
          {reason || 'Your rider account is currently suspended or restricted. Please contact support.'}
        </Text>
        <TouchableOpacity style={[styles.primaryBtn, styles.fullWidth]} onPress={onContactSupport}>
          <Text style={styles.primaryBtnText}>Contact Support</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={onLogout}>
          <Text style={styles.ghostText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: THEME.card,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { fontSize: 18, fontWeight: '700', color: THEME.obsidian },
  backBtnPlaceholder: { width: 36 },
  headerTitle: { fontSize: 16, fontWeight: '800', color: THEME.obsidian },
  scroll: { padding: 16, gap: 12 },
  card: {
    backgroundColor: THEME.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: THEME.bg,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  label: { fontSize: 13, color: THEME.muted, fontWeight: '600' },
  val: { fontSize: 15, fontWeight: '700', color: THEME.obsidian },
  statusTag: { fontSize: 12, fontWeight: '700', color: THEME.success, marginTop: 4 },
  heroCard: {
    backgroundColor: THEME.obsidian,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
  },
  heroLabel: { color: '#9CA3AF', fontSize: 11, fontWeight: '700' },
  heroTitle: { color: THEME.lime, fontSize: 24, fontWeight: '900', marginTop: 6 },
  heroDarkTitle: { fontSize: 22, fontWeight: '900', color: THEME.obsidian },
  muted: { fontSize: 13, color: THEME.muted, marginTop: 4, lineHeight: 19 },
  mutedCenter: { fontSize: 14, color: THEME.muted, textAlign: 'center', lineHeight: 20 },
  mt12: { marginTop: 12 },
  input: {
    marginTop: 6,
    backgroundColor: THEME.bg,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: THEME.obsidian,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  textArea: {
    marginTop: 6,
    backgroundColor: THEME.bg,
    borderRadius: 12,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
    color: THEME.obsidian,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  footer: {
    padding: 16,
    backgroundColor: THEME.card,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  primaryBtn: {
    backgroundColor: THEME.lime,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: { color: THEME.obsidian, fontSize: 15, fontWeight: '800' },
  ghostBtn: { paddingVertical: 10 },
  ghostText: { color: THEME.danger, fontSize: 14, fontWeight: '700' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: THEME.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCheck: { fontSize: 34, fontWeight: '900', color: THEME.obsidian },
  dangerCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerIcon: { fontSize: 34, fontWeight: '900', color: THEME.danger },
  fullWidth: { width: '100%' },
});

