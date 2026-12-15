import React from 'react';
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { ActionButton, HeaderBar, StatusBadge, SurfaceCard } from '../../shared/components';
import { THEME } from '../../shared/theme';
import { formatNaira } from '../../services/api';
import type { DeliveryAssignment } from '../../types/rider';

interface NotificationsScreenProps {
  deliveries: DeliveryAssignment[];
  onSelectDelivery?: (delivery: DeliveryAssignment) => void;
}

export function NotificationsScreen({
  deliveries,
  onSelectDelivery,
}: NotificationsScreenProps) {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>Alerts &amp; Updates</Text>

      {deliveries.length === 0 ? (
        <SurfaceCard>
          <Text style={styles.title}>All caught up</Text>
          <Text style={styles.sub}>
            New dispatch assignments and payout alerts will appear here.
          </Text>
        </SurfaceCard>
      ) : (
        deliveries.map((d) => (
          <SurfaceCard
            key={d.id}
            onPress={onSelectDelivery ? () => onSelectDelivery(d) : undefined}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.title}>
                {d.status === 'assigned'
                  ? `New Assignment: ${d.orderId}`
                  : d.status === 'delivered'
                    ? `Completed: ${d.orderId}`
                    : `Delivery ${d.orderId}`}
              </Text>
              <StatusBadge status={d.status} />
            </View>
            <Text style={styles.sub}>
              {d.order?.deliveryAddress?.cityOrLga || d.order?.deliveryAddress?.cityOrLGA},{' '}
              {d.order?.deliveryAddress?.state} • {new Date(d.assignedAt).toLocaleString()}
            </Text>
          </SurfaceCard>
        ))
      )}
    </ScrollView>
  );
}

export function NotificationDetailsScreen({
  delivery,
  onBack,
  onOpenDelivery,
}: {
  delivery: DeliveryAssignment;
  onBack: () => void;
  onOpenDelivery: () => void;
}) {
  const addr = delivery.order?.deliveryAddress;
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <HeaderBar title="Alert Details" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <SurfaceCard dark label="DISPATCH ALERT">
          <Text style={styles.darkTitle}>Order #{delivery.orderId.slice(0, 8).toUpperCase()}</Text>
          <Text style={styles.darkSub}>Payout: {formatNaira(delivery.riderFee)}</Text>
        </SurfaceCard>

        <SurfaceCard label="STATUS & LOCATION">
          <StatusBadge status={delivery.status} />
          <Text style={[styles.title, styles.mt8]}>{addr?.fullName || 'Shoply Customer'}</Text>
          <Text style={styles.sub}>
            {addr
              ? `${addr.streetAddress}, ${addr.cityOrLga || addr.cityOrLGA || ''}, ${addr.state}`
              : 'Lagos dispatch delivery'}
          </Text>
          <Text style={styles.sub}>Assigned: {new Date(delivery.assignedAt).toLocaleString()}</Text>
        </SurfaceCard>
      </ScrollView>
      <View style={styles.footer}>
        <ActionButton title="Open Delivery Workflow" onPress={onOpenDelivery} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.bg },
  root: { flex: 1, backgroundColor: THEME.colors.bg },
  content: { padding: THEME.spacing.lg, gap: THEME.spacing.md, paddingBottom: 24 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: THEME.colors.obsidian, marginBottom: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontSize: 14, fontWeight: '700', color: THEME.colors.obsidian, flex: 1 },
  sub: { fontSize: 12, color: THEME.colors.muted, marginTop: 4 },
  darkTitle: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  darkSub: { fontSize: 13, color: THEME.colors.lime, fontWeight: '700', marginTop: 4 },
  mt8: { marginTop: 8 },
  footer: {
    padding: THEME.spacing.lg,
    backgroundColor: THEME.colors.card,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
});
