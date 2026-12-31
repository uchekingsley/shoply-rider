import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Mapbox, { UserTrackingMode } from '@rnmapbox/maps';
import { Ionicons } from '@expo/vector-icons';
import {
  configureMapbox,
  DEFAULT_LAGOS_HUB,
  fetchMapboxRoute,
  formatDistanceLabel,
  formatEtaLabel,
  getMapboxToken,
  type LngLat,
  type RouteSummary,
} from '../../services/mapbox';
import { THEME } from '../theme';
import { AppColors } from '../theme';

interface DeliveryMapViewProps {
  badgeText: string;
  title: string;
  subtitle: string;
  origin?: LngLat | null;
  destination?: LngLat | null;
  height?: number;
  navigationMode?: boolean;
  onRouteLoaded?: (route: RouteSummary | null) => void;
}

export function DeliveryMapView({
  badgeText,
  title,
  subtitle,
  origin,
  destination,
  height = 240,
  navigationMode = false,
  onRouteLoaded,
}: DeliveryMapViewProps) {
  const hasToken = Boolean(getMapboxToken());
  const startCoord = origin || DEFAULT_LAGOS_HUB;
  const endCoord = destination || DEFAULT_LAGOS_HUB;

  const [route, setRoute] = useState<RouteSummary | null>(null);
  const [followRider, setFollowRider] = useState(navigationMode);

  useEffect(() => {
    configureMapbox();
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!hasToken || !destination) {
      setRoute(null);
      onRouteLoaded?.(null);
      return;
    }
    void fetchMapboxRoute(startCoord, endCoord).then((summary) => {
      if (cancelled) return;
      setRoute(summary);
      onRouteLoaded?.(summary);
    });
    return () => {
      cancelled = true;
    };
  }, [
    hasToken,
    startCoord[0],
    startCoord[1],
    endCoord[0],
    endCoord[1],
    Boolean(destination),
  ]);

  if (!hasToken) {
    return (
      <View style={[styles.fallback, { minHeight: height }]}>
        <Text style={styles.badge}>{badgeText}</Text>
        <Ionicons name="navigate-circle-outline" size={32} color={THEME.colors.lime} style={styles.icon} />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>{subtitle}</Text>
      </View>
    );
  }

  const lineGeoJson: GeoJSON.Feature<GeoJSON.LineString> | null = route
    ? {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: route.coordinates,
        },
      }
    : null;

  const ne: LngLat = [
    Math.max(startCoord[0], endCoord[0]) + 0.01,
    Math.max(startCoord[1], endCoord[1]) + 0.01,
  ];
  const sw: LngLat = [
    Math.min(startCoord[0], endCoord[0]) - 0.01,
    Math.min(startCoord[1], endCoord[1]) - 0.01,
  ];

  const nextStep = route?.steps?.[0];

  return (
    <View style={[styles.mapWrap, { height }]}>
      <Mapbox.MapView style={styles.map} styleURL={Mapbox.StyleURL.Street}>
        {followRider ? (
          <Mapbox.Camera
            followUserLocation
            followUserMode={UserTrackingMode.FollowWithCourse}
            followZoomLevel={16}
            followPitch={45}
            animationDuration={400}
          />
        ) : (
          <Mapbox.Camera
            bounds={{ ne, sw }}
            padding={{ paddingTop: 64, paddingBottom: 48, paddingLeft: 40, paddingRight: 40 }}
            animationDuration={500}
          />
        )}

        <Mapbox.UserLocation visible showsUserHeadingIndicator androidRenderMode="compass" />

        {lineGeoJson ? (
          <Mapbox.ShapeSource id="delivery-route" shape={lineGeoJson}>
            <Mapbox.LineLayer
              id="delivery-route-line"
              style={{
                lineColor: THEME.colors.lime,
                lineWidth: 6,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </Mapbox.ShapeSource>
        ) : null}

        {destination ? (
          <Mapbox.PointAnnotation id="destination-pin" coordinate={endCoord}>
            <View style={styles.pinOuter}>
              <View style={styles.pinInner} />
            </View>
          </Mapbox.PointAnnotation>
        ) : null}
      </Mapbox.MapView>

      <View style={styles.overlayTop}>
        <Text style={styles.badge}>{badgeText}</Text>
        {route ? (
          <Text style={styles.etaPill}>
            {formatDistanceLabel(route.distanceKm)} • {formatEtaLabel(route.durationMinutes)}
          </Text>
        ) : null}
      </View>

      {navigationMode && nextStep ? (
        <View style={styles.turnBanner}>
          <Ionicons name="arrow-up-circle" size={22} color={THEME.colors.lime} />
          <View style={styles.turnTextWrap}>
            <Text style={styles.turnInstruction} numberOfLines={2}>
              {nextStep.instruction}
            </Text>
            <Text style={styles.turnMeta}>{nextStep.distanceMeters} m</Text>
          </View>
        </View>
      ) : null}

      {navigationMode ? (
        <TouchableOpacity
          style={styles.recenterBtn}
          onPress={() => setFollowRider((prev) => !prev)}
        >
          <Ionicons
            name={followRider ? 'compass' : 'locate'}
            size={18}
            color={THEME.colors.obsidian}
          />
          <Text style={styles.recenterText}>
            {followRider ? 'Overview' : 'Follow Live'}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: THEME.colors.obsidian,
    borderRadius: THEME.radius.lg,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: { marginBottom: 8 },
  badge: {
    backgroundColor: THEME.colors.lime,
    color: THEME.colors.obsidian,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  title: {
    color: AppColors.white,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 8,
  },
  sub: {
    color: THEME.colors.lightText,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  mapWrap: {
    borderRadius: THEME.radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.colors.border,
    position: 'relative',
  },
  map: { flex: 1 },
  overlayTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  etaPill: {
    backgroundColor: THEME.colors.obsidian,
    color: AppColors.white,
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: THEME.radius.pill,
  },
  turnBanner: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 120,
    backgroundColor: THEME.colors.obsidian,
    borderRadius: THEME.radius.md,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  turnTextWrap: { flex: 1 },
  turnInstruction: { color: AppColors.white, fontSize: 12, fontWeight: '700' },
  turnMeta: { color: THEME.colors.lime, fontSize: 11, fontWeight: '800', marginTop: 2 },
  recenterBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: THEME.colors.lime,
    borderRadius: THEME.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recenterText: { color: THEME.colors.obsidian, fontSize: 11, fontWeight: '800' },
  pinOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: THEME.colors.obsidian,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: AppColors.white,
  },
  pinInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.colors.lime,
  },
});
