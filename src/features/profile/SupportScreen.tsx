import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

export function SupportScreen({ onBack }: { onBack: () => void }) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Missing Info', 'Enter a subject and message.');
      return;
    }
    Alert.alert('Ticket Sent', 'Shoply Dispatch Support will respond shortly.');
    setSubject('');
    setMessage('');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Pressable onPress={onBack}>
        <Text style={styles.back}>← Back to Profile</Text>
      </Pressable>
      <Text style={styles.title}>Rider Support &amp; FAQs</Text>

      <View style={styles.card}>
        <Text style={styles.q}>How do I complete a delivery?</Text>
        <Text style={styles.a}>
          Ask the customer for the 4-digit delivery PIN shown in their Shoply app, enter it on the Delivery Detail screen, and tap Verify PIN &amp; Complete.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.q}>Contact Dispatch Support</Text>
        <TextInput
          style={styles.input}
          placeholder="Subject"
          value={subject}
          onChangeText={setSubject}
        />
        <TextInput
          style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
          placeholder="Describe your issue..."
          multiline
          value={message}
          onChangeText={setMessage}
        />
        <Pressable onPress={handleSend} style={styles.btn}>
          <Text style={styles.btnText}>Send Message</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F5F2' },
  content: { padding: 16, gap: 12 },
  back: { fontSize: 13, fontWeight: '700', color: '#141414' },
  title: { fontSize: 22, fontWeight: '800', color: '#141414' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  q: { fontSize: 14, fontWeight: '800', color: '#141414' },
  a: { fontSize: 12, color: '#555', lineHeight: 18 },
  input: { backgroundColor: '#F4F5F2', borderRadius: 12, padding: 12, fontSize: 13 },
  btn: { backgroundColor: '#94C83D', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#141414', fontSize: 13, fontWeight: '800' },
});

