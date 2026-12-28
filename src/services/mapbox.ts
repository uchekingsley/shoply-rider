import Mapbox from '@rnmapbox/maps';

export type LngLat = [number, number];

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  streetName?: string;
}

export interface RouteSummary {
  coordinates: LngLat[];
  distanceKm: number;
  durationMinutes: number;
  steps?: RouteStep[];
}

export const DEFAULT_LAGOS_HUB: LngLat = [3.4746, 6.4474]; // Lekki Phase 1, Lagos

export function getMapboxToken(): string {
  return (
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ||
    process.env.EXPO_PUBLIC_MAPBOX_TOKEN ||
    ''
  ).trim();
}

export function configureMapbox(): boolean {
  const token = getMapboxToken();
  if (!token) return false;
  Mapbox.setAccessToken(token);
  return true;
}

export async function fetchMapboxRoute(
  origin: LngLat,
  destination: LngLat,
  profile: 'driving' | 'cycling' = 'driving'
): Promise<RouteSummary | null> {
  const token = getMapboxToken();
  if (!token) return null;

  const url =
    `https://api.mapbox.com/directions/v5/mapbox/${profile}/` +
    `${origin[0]},${origin[1]};${destination[0]},${destination[1]}` +
    `?geometries=geojson&overview=full&steps=true&access_token=${encodeURIComponent(token)}`;

  const res = await fetch(url);
  if (!res.ok) return null;

  const json = await res.json().catch(() => null);
  const route = json?.routes?.[0];
  const coords = route?.geometry?.coordinates;
  if (!route || !Array.isArray(coords) || coords.length === 0) return null;

  const rawSteps = route?.legs?.[0]?.steps;
  const steps: RouteStep[] | undefined = Array.isArray(rawSteps)
    ? rawSteps.map((s: Record<string, unknown>) => {
        const maneuver = (s.maneuver as Record<string, unknown> | undefined) || {};
        return {
          instruction: String(maneuver.instruction || 'Continue along route'),
          distanceMeters: Math.round(Number(s.distance || 0)),
          durationSeconds: Math.round(Number(s.duration || 0)),
          streetName: s.name ? String(s.name) : undefined,
        };
      })
    : undefined;

  return {
    coordinates: coords as LngLat[],
    distanceKm: Math.max(0.1, Number((route.distance / 1000).toFixed(1))),
    durationMinutes: Math.max(1, Math.round(route.duration / 60)),
    ...(steps ? { steps } : {}),
  };
}

export async function geocodeAddress(query: string): Promise<LngLat | null> {
  const token = getMapboxToken();
  const trimmed = query.trim();
  if (!token || !trimmed) return null;

  const url =
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(trimmed)}.json` +
    `?country=NG&limit=1&access_token=${encodeURIComponent(token)}`;

  const res = await fetch(url);
  if (!res.ok) return null;

  const json = await res.json().catch(() => null);
  const center = json?.features?.[0]?.center;
  if (!Array.isArray(center) || center.length < 2) return null;
  return [Number(center[0]), Number(center[1])];
}

export function formatDistanceLabel(km?: number | null): string {
  if (!km || km <= 0) return 'Calculating...';
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

export function formatEtaLabel(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return 'ETA --';
  return minutes < 60
    ? `ETA ${minutes}m`
    : `ETA ${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
