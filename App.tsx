import React, { useCallback, useState } from 'react';
import { Alert, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { riderApi } from './src/services/api';
import { AuthScreen } from './src/features/auth/AuthScreen';
import { HomeScreen } from './src/features/home/HomeScreen';
import { DeliveriesScreen } from './src/features/deliveries/DeliveriesScreen';
import { DeliveryDetailScreen } from './src/features/deliveries/DeliveryDetailScreen';
import { EarningsScreen } from './src/features/earnings/EarningsScreen';
import { NotificationsScreen } from './src/features/notifications/NotificationsScreen';
import { ProfileScreen } from './src/features/profile/ProfileScreen';
import { SupportScreen } from './src/features/profile/SupportScreen';
import type { DeliveryAssignment, RiderProfile, RiderUser } from './src/types/rider';

type TabKey = 'home' | 'deliveries' | 'earnings' | 'notifications' | 'profile';

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<RiderUser | null>(null);
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [deliveries, setDeliveries] = useState<DeliveryAssignment[]>([]);
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryAssignment | null>(null);
  const [showSupport, setShowSupport] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [refreshing, setRefreshing] = useState(false);

  const loadDeliveries = useCallback(async (authToken: string) => {
    setRefreshing(true);
    try {
      const [meRes, delRes] = await Promise.all([
        riderApi.getMe(authToken),
        riderApi.listDeliveries(authToken),
      ]);
      setProfile(meRes.riderProfile);
      setDeliveries(delRes.deliveries);
    } catch (err) {
      Alert.alert('Sync Error', err instanceof Error ? err.message : 'Could not load deliveries.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleAuthenticated = (
    authToken: string,
    authUser: RiderUser,
    riderProfile: RiderProfile | null
  ) => {
    setToken(authToken);
    setUser(authUser);
    setProfile(riderProfile);
    loadDeliveries(authToken);
  };

  const handleToggleOnline = async (next: boolean) => {
    if (!token) return;
    try {
      const res = await riderApi.toggleAvailability(token, next);
      setProfile(res.riderProfile);
    } catch (err) {
      Alert.alert('Cannot Change Status', err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setProfile(null);
    setDeliveries([]);
    setSelectedDelivery(null);
    setShowSupport(false);
  };

  if (!token) {
    return (
      <>
        <StatusBar barStyle="light-content" />
        <AuthScreen onAuthenticated={handleAuthenticated} />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.body}>
        {selectedDelivery ? (
          <DeliveryDetailScreen
            token={token}
            delivery={selectedDelivery}
            onBack={() => setSelectedDelivery(null)}
            onUpdated={(updated) => {
              setSelectedDelivery(updated);
              setDeliveries((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
              loadDeliveries(token);
            }}
          />
        ) : showSupport ? (
          <SupportScreen onBack={() => setShowSupport(false)} />
        ) : activeTab === 'home' ? (
          <HomeScreen
            user={user}
            profile={profile}
            deliveries={deliveries}
            onToggleOnline={handleToggleOnline}
            onSelectDelivery={setSelectedDelivery}
            onOpenDeliveries={() => setActiveTab('deliveries')}
          />
        ) : activeTab === 'deliveries' ? (
          <DeliveriesScreen
            profile={profile}
            deliveries={deliveries}
            refreshing={refreshing}
            onRefresh={() => loadDeliveries(token)}
            onToggleOnline={handleToggleOnline}
            onSelectDelivery={setSelectedDelivery}
          />
        ) : activeTab === 'earnings' ? (
          <EarningsScreen profile={profile} deliveries={deliveries} />
        ) : activeTab === 'notifications' ? (
          <NotificationsScreen deliveries={deliveries} />
        ) : (
          <ProfileScreen
            user={user}
            profile={profile}
            onOpenSupport={() => setShowSupport(true)}
            onLogout={handleLogout}
          />
        )}
      </View>

      {!selectedDelivery && !showSupport && (
        <View style={styles.tabBar}>
          {(
            [
              { key: 'home', label: 'Home' },
              { key: 'deliveries', label: 'Deliveries' },
              { key: 'earnings', label: 'Earnings' },
              { key: 'notifications', label: 'Alerts' },
              { key: 'profile', label: 'Profile' },
            ] as const
          ).map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setActiveTab(t.key)}
              style={styles.tabBtn}
            >
              <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F5F2' },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#141414',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  tabLabel: { color: '#A3A3A3', fontSize: 11, fontWeight: '700' },
  tabLabelActive: { color: '#94C83D' },
});
