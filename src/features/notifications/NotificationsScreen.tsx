import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DeliveryAssignment } from '../../types/rider';

interface NotificationsScreenProps {
  deliveries: DeliveryAssignment[];
}

export function NotificationsScreen({ deliveries }: NotificationsScreenProps) {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Alerts &amp; Updates</Text>

      {deliveries.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.title}>All caught up</Text>
          <Text style={styles.sub}>New dispatch assignments and payout alerts will appear here.</Text>
        </View>
      ) : (
        deliveries.map((d) => (
          <View key={d.id} style={styles.card}>
            <Text style={styles.title}>
              {d.status === 'assigned'
                ? `New Assignment: ${d.orderId}`
                : d.status === 'delivered'
                ? `Completed: ${d.orderId}`
                : `Delivery ${d.orderId} (${d.status.replace('_', ' ')})`}
            </Text>
            <Text style={styles.sub}>
              {d.order?.deliveryAddress?.cityOrLga || d.order?.deliveryAddress?.cityOrLGA},{' '}
              {d.order?.deliveryAddress?.state} • {new Date(d.assignedAt).toLocaleString()}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F5F2' },
  content: { padding: 16, gap: 12, paddingBottom: 24 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: '#141414', marginBottom: 4 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 4,
  },
  title: { fontSize: 14, fontWeight: '700', color: '#141414' },
  sub: { fontSize: 12, color: '#666' },
});

