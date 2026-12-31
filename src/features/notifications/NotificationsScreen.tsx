import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton, HeaderBar, StatusBadge, SurfaceCard } from '../../shared/components';
import { THEME } from '../../shared/theme';
import { formatNaira } from '../../services/api';
import type { AppNotification, DeliveryAssignment } from '../../types/rider';
import { AppColors } from '../../shared/theme';
import { formatDateTime } from '../../utils/formatters';

interface NotificationsScreenProps {
  notifications?: AppNotification[];
  unreadCount?: number;
  deliveries?: DeliveryAssignment[];
  markingAll?: boolean;
  onMarkRead?: (notificationId: string) => void;
  onMarkAllRead?: () => void;
  onSelectDelivery?: (delivery: DeliveryAssignment) => void;
}

export function NotificationsScreen({
  notifications,
  unreadCount = 0,
  deliveries = [],
  markingAll = false,
  onMarkRead,
  onMarkAllRead,
  onSelectDelivery,
}: NotificationsScreenProps) {
  const useBackendNotifications = notifications !== undefined;
  const computedUnread = useBackendNotifications
    ? unreadCount || notifications.filter((n) => !n.isRead).length
    : 0;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.pageTitle}>Alerts &amp; Updates</Text>
        {useBackendNotifications && computedUnread > 0 && onMarkAllRead ? (
          <TouchableOpacity
            onPress={onMarkAllRead}
            disabled={markingAll}
            style={markingAll ? styles.markAllDisabled : undefined}
          >
            {markingAll ? (
              <ActivityIndicator size="small" color={THEME.colors.obsidian} />
            ) : (
              <Text style={styles.markAllText}>Mark all read</Text>
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      {useBackendNotifications ? (
        notifications.length === 0 ? (
          <SurfaceCard>
            <Text style={styles.title}>All caught up</Text>
            <Text style={styles.sub}>
              New dispatch assignments and payout alerts will appear here.
            </Text>
          </SurfaceCard>
        ) : (
          notifications.map((n) => (
            <SurfaceCard
              key={n.id}
              active={!n.isRead}
              onPress={
                !n.isRead && onMarkRead ? () => onMarkRead(n.id) : undefined
              }
            >
              <View style={styles.rowBetween}>
                <View style={styles.notifTitleWrap}>
                  {!n.isRead ? <View style={styles.unreadDot} /> : null}
                  <Text style={styles.title}>{n.title}</Text>
                </View>
                <Text style={styles.categoryTag}>{n.category}</Text>
              </View>
              <Text style={styles.messageText}>{n.message}</Text>
              <Text style={styles.sub}>{formatDateTime(n.createdAt)}</Text>
            </SurfaceCard>
          ))
        )
      ) : deliveries.length === 0 ? (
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
              {d.order?.deliveryAddress?.state} • {formatDateTime(d.assignedAt)}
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
          <Text style={styles.sub}>Assigned: {formatDateTime(delivery.assignedAt)}</Text>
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: THEME.colors.obsidian },
  markAllText: { fontSize: 13, fontWeight: '700', color: THEME.colors.obsidian },
  markAllDisabled: { opacity: 0.65 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  notifTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: THEME.colors.lime },
  categoryTag: { fontSize: 10, fontWeight: '800', color: THEME.colors.muted, textTransform: 'uppercase' },
  messageText: { fontSize: 13, color: THEME.colors.textSecondary, marginTop: 4, lineHeight: 18 },
  title: { fontSize: 14, fontWeight: '700', color: THEME.colors.obsidian, flex: 1 },
  sub: { fontSize: 12, color: THEME.colors.muted, marginTop: 4 },
  darkTitle: { fontSize: 18, fontWeight: '800', color: AppColors.white },
  darkSub: { fontSize: 13, color: THEME.colors.lime, fontWeight: '700', marginTop: 4 },
  mt8: { marginTop: 8 },
  footer: {
    padding: THEME.spacing.lg,
    backgroundColor: THEME.colors.card,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },
});
