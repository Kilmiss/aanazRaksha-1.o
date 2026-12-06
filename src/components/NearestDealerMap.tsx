import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  Search,
  Star,
  Store,
} from 'lucide-react';
import { MANDI_CROP_LABELS, type MandiCropKey } from '../data/harvestData';
import { DEFAULT_WEATHER_LOCATION, geocodeLocation } from '../services/weatherApi';
import { sanitizeExternalMapsUrl } from '../utils/safeUrl';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
const MAP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

export interface DealerPlaceResult {
  id: string;
  name: string;
  address: string;
  location: google.maps.LatLngLiteral;
  distanceKm: number;
  rating: number | null;
  userRatingCount: number | null;
  businessStatus: string | null;
  googleMapsUri: string | null;
}

interface RouteSummary {
  dealerId: string;
  distanceKm: number;
  durationMins: number;
}

type DealerCategory = 'mandi' | 'grain_dealer' | 'agro_coop';

const DEALER_CATEGORIES: { key: DealerCategory; label: string; querySuffix: string }[] = [
  { key: 'mandi', label: 'Grain Mandis & Dealers', querySuffix: 'grain mandi wholesale dealer' },
  { key: 'grain_dealer', label: 'Crop Buyers & Merchants', querySuffix: 'grain merchant commission agent' },
  { key: 'agro_coop', label: 'APMC & Cooperatives', querySuffix: 'APMC agricultural market cooperative' },
];

interface NearestDealerMapProps {
  selectedCrop: MandiCropKey;
  farmerVillage?: string;
  initialCenter?: google.maps.LatLngLiteral;
  onNotify?: (message: string) => void;
}

function haversineKm(a: google.maps.LatLngLiteral, b: google.maps.LatLngLiteral): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthKm = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * earthKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

function isQuotaError(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err ?? '');
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuota') ||
    text.includes('QuotaExceeded') ||
    text.includes('429')
  );
}

interface DealerMarkerItemProps {
  dealer: DealerPlaceResult;
  rank: number;
  isSelected: boolean;
  onSelect: (dealer: DealerPlaceResult) => void;
  onCloseInfo: () => void;
  onShowRoute: (dealer: DealerPlaceResult) => void;
  routeSummary: RouteSummary | null;
  routeLoading: boolean;
}

function DealerMarkerItem({
  dealer,
  rank,
  isSelected,
  onSelect,
  onCloseInfo,
  onShowRoute,
  routeSummary,
  routeLoading,
}: DealerMarkerItemProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const isNearest = rank === 1;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={dealer.location}
        title={`${rank}. ${dealer.name} (${dealer.distanceKm.toFixed(1)} km)`}
        zIndex={isSelected ? 30 : isNearest ? 20 : 10}
        onClick={() => onSelect(dealer)}
      >
        <Pin
          background={isSelected ? '#B45309' : isNearest ? '#15803d' : '#1d4ed8'}
          borderColor={isSelected ? '#78350F' : isNearest ? '#14532D' : '#1e3a8a'}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : isNearest ? 1.1 : 1}
        >
          <span className="text-[11px] font-bold text-white leading-none">{rank}</span>
        </Pin>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onCloseInfo} maxWidth={270}>
          <div className="p-1 text-[#172118]">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#15803d]">
              <span>#{rank} {isNearest ? 'Nearest Dealer' : 'Nearby Dealer'}</span>
              <span>·</span>
              <span className="font-mono tabular-nums">{dealer.distanceKm.toFixed(1)} km</span>
            </div>
            <div className="mt-1 font-display text-sm font-bold text-[#172118] leading-snug">
              {dealer.name}
            </div>
            {dealer.address && (
              <p className="mt-1 text-xs text-[#4A584C] leading-snug">{dealer.address}</p>
            )}
            {dealer.rating !== null && (
              <div className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-[#92400E]">
                <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                <span className="tabular-nums">{dealer.rating.toFixed(1)}</span>
                {dealer.userRatingCount !== null && (
                  <span className="text-[#5A675C]">({dealer.userRatingCount})</span>
                )}
              </div>
            )}
            {routeSummary && routeSummary.dealerId === dealer.id && (
              <div className="mt-2 rounded-lg bg-[#ECF7E8] px-2.5 py-1.5 text-xs font-bold text-[#14532D] tabular-nums">
                Road route: {routeSummary.distanceKm.toFixed(1)} km · ~{routeSummary.durationMins} min
              </div>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={routeLoading}
                onClick={() => onShowRoute(dealer)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#166534] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
              >
                <RouteIcon className="h-3.5 w-3.5" aria-hidden="true" />
                {routeLoading ? 'Routing...' : 'Show Route'}
              </button>
              {dealer.googleMapsUri && (
                <a
                  href={dealer.googleMapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#D5CFC0] bg-[#FAF8F3] px-2.5 py-1 text-xs font-bold text-[#1d4ed8] hover:bg-[#EFF6FF]"
                >
                  Open Maps
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface DealerMapContentProps {
  center: google.maps.LatLngLiteral;
  centerLabel: string;
  selectedCrop: MandiCropKey;
  category: DealerCategory;
  searchNonce: number;
  selectedDealer: DealerPlaceResult | null;
  routeTarget: DealerPlaceResult | null;
  routeSummary: RouteSummary | null;
  routeLoading: boolean;
  onDealersLoaded: (dealers: DealerPlaceResult[]) => void;
  onSearchLoading: (loading: boolean) => void;
  onSearchError: (error: string | null) => void;
  onSelectDealer: (dealer: DealerPlaceResult | null) => void;
  onRequestRoute: (dealer: DealerPlaceResult) => void;
  onRouteSummary: (summary: RouteSummary | null) => void;
  onRouteLoading: (loading: boolean) => void;
  onRouteError: (error: string | null) => void;
}

function DealerMapContent({
  center,
  centerLabel,
  selectedCrop,
  category,
  searchNonce,
  selectedDealer,
  routeTarget,
  routeSummary,
  routeLoading,
  onDealersLoaded,
  onSearchLoading,
  onSearchError,
  onSelectDealer,
  onRequestRoute,
  onRouteSummary,
  onRouteLoading,
  onRouteError,
}: DealerMapContentProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');
  const coreLib = useMapsLibrary('core');

  const [dealers, setDealers] = useState<DealerPlaceResult[]>([]);

  // Refs for callbacks and deduplication (strict primitive effect dependencies)
  const callbacksRef = useRef({
    onDealersLoaded,
    onSearchLoading,
    onSearchError,
    onSelectDealer,
    onRouteSummary,
    onRouteLoading,
    onRouteError,
  });
  callbacksRef.current = {
    onDealersLoaded,
    onSearchLoading,
    onSearchError,
    onSelectDealer,
    onRouteSummary,
    onRouteLoading,
    onRouteError,
  };

  const lastSearchKeyRef = useRef<string | null>(null);
  const inFlightSearchRef = useRef<{
    key: string;
    promise: Promise<{ places: google.maps.places.Place[] }>;
  } | null>(null);

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastRouteKeyRef = useRef<string | null>(null);
  const inFlightRouteRef = useRef<{
    key: string;
    promise: Promise<{ routes?: google.maps.routes.Route[] }>;
  } | null>(null);

  const centerLat = center.lat;
  const centerLng = center.lng;
  const categoryConfig =
    DEALER_CATEGORIES.find((c) => c.key === category) ?? DEALER_CATEGORIES[0];
  const cropWord = MANDI_CROP_LABELS[selectedCrop].split('/')[0].trim();
  const textQuery = `${cropWord} ${categoryConfig.querySuffix}`;

  // 1. Live Places API (New) Text Search biased to farmer's location
  // Docs: https://developers.google.com/maps/documentation/javascript/place-search?utm_campaign=gmp_mcp_codeassist_v1_aistudio
  useEffect(() => {
    if (!placesLib || !map) return;

    const requestKey = `${centerLat.toFixed(4)},${centerLng.toFixed(4)}|${textQuery}|${searchNonce}`;
    if (lastSearchKeyRef.current === requestKey) return;

    let cancelled = false;
    const originPoint: google.maps.LatLngLiteral = { lat: centerLat, lng: centerLng };

    let activePromise: Promise<{ places: google.maps.places.Place[] }>;
    if (inFlightSearchRef.current?.key === requestKey) {
      activePromise = inFlightSearchRef.current.promise;
    } else {
      const request: google.maps.places.SearchByTextRequest = {
        textQuery,
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'rating',
          'userRatingCount',
          'businessStatus',
          'googleMapsURI',
        ],
        locationBias: {
          center: originPoint,
          radius: 25000,
        },
        maxResultCount: 10,
        language: 'en',
        region: 'in',
      };
      activePromise = placesLib.Place.searchByText(request);
      inFlightSearchRef.current = { key: requestKey, promise: activePromise };
    }

    callbacksRef.current.onSearchLoading(true);
    callbacksRef.current.onSearchError(null);

    activePromise
      .then(({ places }) => {
        if (cancelled) return;
        if (inFlightSearchRef.current?.key === requestKey) {
          inFlightSearchRef.current = null;
        }
        lastSearchKeyRef.current = requestKey;
        callbacksRef.current.onSearchLoading(false);

        const mapped: DealerPlaceResult[] = (places ?? [])
          .filter((p) => Boolean(p.location))
          .map((p) => {
            const loc = p.location!;
            const point: google.maps.LatLngLiteral = {
              lat: typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat),
              lng: typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng),
            };
            return {
              id: p.id || `${point.lat.toFixed(5)}-${point.lng.toFixed(5)}`,
              name: p.displayName || 'Grain Dealer / Mandi',
              address: p.formattedAddress || '',
              location: point,
              distanceKm: haversineKm(originPoint, point),
              rating: typeof p.rating === 'number' ? p.rating : null,
              userRatingCount:
                typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
              businessStatus: p.businessStatus ? String(p.businessStatus) : null,
              googleMapsUri: sanitizeExternalMapsUrl(p.googleMapsURI),
            };
          })
          .sort((a, b) => a.distanceKm - b.distanceKm);

        setDealers(mapped);
        callbacksRef.current.onDealersLoaded(mapped);
        callbacksRef.current.onSelectDealer(mapped[0] ?? null);

        if (mapped.length > 0 && coreLib) {
          const bounds = new coreLib.LatLngBounds();
          bounds.extend(originPoint);
          mapped.slice(0, 6).forEach((d) => bounds.extend(d.location));
          map.fitBounds(bounds, 48);
        } else {
          map.setCenter(originPoint);
          map.setZoom(12);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightSearchRef.current?.key === requestKey) {
          inFlightSearchRef.current = null;
        }
        lastSearchKeyRef.current = requestKey;
        callbacksRef.current.onSearchLoading(false);

        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          callbacksRef.current.onSearchError(
            'Unable to search nearby dealers because the map service quota was reached.'
          );
        } else {
          callbacksRef.current.onSearchError(
            'Could not load nearby grain dealers right now. Please try again or search another town.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, coreLib, map, centerLat, centerLng, textQuery, searchNonce]);

  // 2. Modern Routes API (`Route.computeRoutes`) for drawing driving directions to selected dealer
  // Docs: https://developers.google.com/maps/documentation/javascript/reference/route?utm_campaign=gmp_mcp_codeassist_v1_aistudio
  const destLat = routeTarget?.location.lat ?? null;
  const destLng = routeTarget?.location.lng ?? null;
  const routeTargetId = routeTarget?.id ?? '';

  useEffect(() => {
    if (!routeTargetId || destLat === null || destLng === null) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastRouteKeyRef.current = null;
      inFlightRouteRef.current = null;
      callbacksRef.current.onRouteSummary(null);
      callbacksRef.current.onRouteError(null);
      callbacksRef.current.onRouteLoading(false);
      return;
    }

    if (!routesLib || !map) return;

    const routeKey = `${centerLat.toFixed(4)},${centerLng.toFixed(4)}->${destLat.toFixed(
      4
    )},${destLng.toFixed(4)}:${routeTargetId}`;

    if (lastRouteKeyRef.current === routeKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      callbacksRef.current.onRouteLoading(false);
      return;
    }

    let cancelled = false;
    let activePromise: Promise<{ routes?: google.maps.routes.Route[] }>;

    if (inFlightRouteRef.current?.key === routeKey) {
      activePromise = inFlightRouteRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastRouteKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: centerLat, lng: centerLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRouteRef.current = { key: routeKey, promise: activePromise };
    }

    callbacksRef.current.onRouteLoading(true);
    callbacksRef.current.onRouteError(null);

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRouteRef.current?.key === routeKey) {
          inFlightRouteRef.current = null;
        }
        lastRouteKeyRef.current = routeKey;
        callbacksRef.current.onRouteLoading(false);

        const primaryRoute = routes?.[0];
        if (!primaryRoute) {
          callbacksRef.current.onRouteSummary(null);
          callbacksRef.current.onRouteError('No driving route found to this dealer.');
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#166534',
            strokeOpacity: 0.92,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        callbacksRef.current.onRouteSummary({
          dealerId: routeTargetId,
          distanceKm: (primaryRoute.distanceMeters ?? 0) / 1000,
          durationMins: Math.max(1, Math.round((primaryRoute.durationMillis ?? 0) / 60000)),
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRouteRef.current?.key === routeKey) {
          inFlightRouteRef.current = null;
        }
        lastRouteKeyRef.current = routeKey;
        callbacksRef.current.onRouteLoading(false);
        callbacksRef.current.onRouteSummary(null);

        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          callbacksRef.current.onRouteError('Route quota reached. Use "Open Maps" for directions.');
        } else {
          callbacksRef.current.onRouteError(
            'Could not draw driving route right now. You can still open directions in Google Maps.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, centerLat, centerLng, destLat, destLng, routeTargetId]);

  // Clean up polylines on unmount
  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return (
    <>
      {/* Farmer's Location Marker */}
      <AdvancedMarker
        position={{ lat: centerLat, lng: centerLng }}
        title={`Your Location: ${centerLabel}`}
        zIndex={25}
      >
        <div className="flex items-center gap-1 rounded-full border-2 border-white bg-[#14532D] px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
          <Navigation className="h-3 w-3 text-[#FDE68A]" aria-hidden="true" />
          <span>You</span>
        </div>
      </AdvancedMarker>

      {/* Nearest Grain Dealers & Mandis Markers */}
      {dealers.map((dealer, idx) => (
        <DealerMarkerItem
          key={dealer.id}
          dealer={dealer}
          rank={idx + 1}
          isSelected={selectedDealer?.id === dealer.id}
          onSelect={(d) => onSelectDealer(d)}
          onCloseInfo={() => onSelectDealer(null)}
          onShowRoute={onRequestRoute}
          routeSummary={routeSummary}
          routeLoading={routeLoading && routeTarget?.id === dealer.id}
        />
      ))}
    </>
  );
}

function MapsLoadStatusBanner() {
  const status = useApiLoadingStatus();
  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-3 text-xs sm:text-sm font-semibold text-[#92400E]"
      >
        Google Maps could not load right now. Please check your network or API key configuration.
      </div>
    );
  }
  return null;
}

export function NearestDealerMap({
  selectedCrop,
  farmerVillage,
  initialCenter,
  onNotify,
}: NearestDealerMapProps) {
  const defaultCoords: google.maps.LatLngLiteral = initialCenter ?? {
    lat: DEFAULT_WEATHER_LOCATION.latitude,
    lng: DEFAULT_WEATHER_LOCATION.longitude,
  };

  const [center, setCenter] = useState<google.maps.LatLngLiteral>(defaultCoords);
  const [centerLabel, setCenterLabel] = useState<string>(
    farmerVillage?.trim() || `${DEFAULT_WEATHER_LOCATION.name}, ${DEFAULT_WEATHER_LOCATION.region}`
  );
  const [locationInput, setLocationInput] = useState<string>(farmerVillage?.trim() || '');
  const [category, setCategory] = useState<DealerCategory>('mandi');
  const [searchNonce, setSearchNonce] = useState<number>(0);

  const [dealers, setDealers] = useState<DealerPlaceResult[]>([]);
  const [selectedDealer, setSelectedDealer] = useState<DealerPlaceResult | null>(null);
  const [routeTarget, setRouteTarget] = useState<DealerPlaceResult | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [searchLoading, setSearchLoading] = useState<boolean>(false);
  const [routeLoading, setRouteLoading] = useState<boolean>(false);
  const [locating, setLocating] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const hasUserMovedLocationRef = useRef<boolean>(false);

  // Sync to initialCenter when farmer's weather/village coordinates resolve on load
  const initLat = initialCenter?.lat;
  const initLng = initialCenter?.lng;
  useEffect(() => {
    if (hasUserMovedLocationRef.current) return;
    if (typeof initLat === 'number' && typeof initLng === 'number') {
      setCenter({ lat: initLat, lng: initLng });
      if (farmerVillage?.trim()) {
        setCenterLabel(farmerVillage.trim());
      }
    }
  }, [initLat, initLng, farmerVillage]);

  const handleUseGps = useCallback(() => {
    if (!navigator.geolocation) {
      setSearchError('GPS location is not supported on this browser. Enter your town below.');
      return;
    }
    setLocating(true);
    setSearchError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        hasUserMovedLocationRef.current = true;
        setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setCenterLabel('Your Current GPS Location');
        setRouteTarget(null);
        setRouteSummary(null);
        setLocating(false);
        onNotify?.('Map updated to your current GPS location. Finding nearest dealers...');
      },
      () => {
        setLocating(false);
        setSearchError(
          'Location permission was declined. Type your village or district name to find nearest dealers.'
        );
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  }, [onNotify]);

  const handleLocationSearch = async (e: FormEvent) => {
    e.preventDefault();
    const term = locationInput.trim();
    if (!term) return;
    setLocating(true);
    setSearchError(null);
    try {
      const place = await geocodeLocation(term);
      if (!place) {
        setSearchError(`Could not find "${term}". Try a nearby city or district name.`);
        return;
      }
      hasUserMovedLocationRef.current = true;
      const label = place.region ? `${place.name}, ${place.region}` : place.name;
      setCenter({ lat: place.latitude, lng: place.longitude });
      setCenterLabel(label);
      setRouteTarget(null);
      setRouteSummary(null);
      onNotify?.(`Showing nearest grain dealers around ${label}.`);
    } catch {
      setSearchError('Could not search that location right now. Please try again.');
    } finally {
      setLocating(false);
    }
  };

  const handleSelectFromList = (dealer: DealerPlaceResult) => {
    setSelectedDealer(dealer);
  };

  const handleRequestRoute = (dealer: DealerPlaceResult) => {
    setSelectedDealer(dealer);
    setRouteTarget(dealer);
    setRouteError(null);
  };

  const nearestDealer = dealers[0] ?? null;

  return (
    <section
      aria-label="Nearest Grain Dealer Locator Map"
      className="mt-6 rounded-2xl border border-[#D8D1C2] bg-[#FAF8F3] p-4 sm:p-5"
    >
      {/* Header + GPS Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#1d4ed8] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#172118]">
              Nearest Grain Dealers &amp; Mandis Map
            </h3>
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-[#4A584C]">
            Find the closest verified {MANDI_CROP_LABELS[selectedCrop].toLowerCase()} dealers near{' '}
            <strong className="text-[#172118]">{centerLabel}</strong> and view driving routes.
          </p>
        </div>

        <button
          type="button"
          disabled={locating}
          onClick={handleUseGps}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2 text-sm font-bold text-white hover:bg-[#1e40af] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {locating ? (
            <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
          )}
          {locating ? 'Locating...' : 'Use My Location'}
        </button>
      </div>

      {/* Location Search & Dealer Category Selector */}
      <div className="mt-4 flex flex-col gap-3">
        <form onSubmit={(e) => void handleLocationSearch(e)} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7A6D]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Enter your village, town, or district (e.g., Karnal, Ludhiana, Indore)"
              aria-label="Search village or town for nearest dealers"
              className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white pl-9 pr-3 text-sm text-[#172118] placeholder:text-[#8A948A]"
            />
          </div>
          <button
            type="submit"
            disabled={locating}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#166534] bg-[#166534] px-4 py-2 text-sm font-bold text-white hover:bg-[#14532D] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            Find Near Here
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Dealer type">
          {DEALER_CATEGORIES.map((item) => {
            const active = category === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setCategory(item.key);
                  setRouteTarget(null);
                  setRouteSummary(null);
                }}
                aria-pressed={active}
                className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#14532D] text-white'
                    : 'border border-[#D8D1C2] bg-white text-[#172118] hover:border-[#166534]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Nearest Dealer Highlight Strip */}
      {nearestDealer && !searchLoading && (
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#ECF7E8] px-4 py-3">
          <div className="flex items-start gap-2.5">
            <Store className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d]" aria-hidden="true" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-[#15803d]">
                Closest Dealer Found · {nearestDealer.distanceKm.toFixed(1)} km away
              </div>
              <div className="font-display text-sm sm:text-base font-bold text-[#172118]">
                {nearestDealer.name}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleRequestRoute(nearestDealer)}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#166534] px-3.5 py-1.5 text-xs sm:text-sm font-bold text-white hover:bg-[#14532D] whitespace-nowrap cursor-pointer"
          >
            <RouteIcon className="h-4 w-4" aria-hidden="true" />
            Route to Nearest
          </button>
        </div>
      )}

      {/* Map + Nearest Dealers Split Layout */}
      {!GOOGLE_MAPS_API_KEY ? (
        <div className="mt-4 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-4 text-sm font-semibold text-[#92400E]">
          Google Maps API key is not configured yet. Please enable Google Maps to view the
          interactive nearest dealer map.
        </div>
      ) : (
        <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="en" region="IN">
          <div className="mt-4 space-y-3">
            <MapsLoadStatusBanner />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Interactive Google Map (explicit height so it never collapses — CF2) */}
              <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-[#D5CFC0] bg-[#E8E4D8] shadow-xs">
                <div className="relative h-[340px] sm:h-[400px] w-full">
                  <GoogleMap
                    defaultCenter={center}
                    defaultZoom={12}
                    mapId="DEMO_MAP_ID"
                    gestureHandling="greedy"
                    streetViewControl={false}
                    mapTypeControl={true}
                    fullscreenControl={true}
                    internalUsageAttributionIds={MAP_ATTRIBUTION_IDS}
                    className="h-full w-full"
                  >
                    <DealerMapContent
                      center={center}
                      centerLabel={centerLabel}
                      selectedCrop={selectedCrop}
                      category={category}
                      searchNonce={searchNonce}
                      selectedDealer={selectedDealer}
                      routeTarget={routeTarget}
                      routeSummary={routeSummary}
                      routeLoading={routeLoading}
                      onDealersLoaded={setDealers}
                      onSearchLoading={setSearchLoading}
                      onSearchError={setSearchError}
                      onSelectDealer={setSelectedDealer}
                      onRequestRoute={handleRequestRoute}
                      onRouteSummary={setRouteSummary}
                      onRouteLoading={setRouteLoading}
                      onRouteError={setRouteError}
                    />
                  </GoogleMap>

                  {searchLoading && (
                    <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-[#D8D1C2] bg-white/95 px-3.5 py-2 text-xs font-bold text-[#172118] shadow-md">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#1d4ed8]" aria-hidden="true" />
                      Finding nearest dealers...
                    </div>
                  )}
                </div>

                {/* Live Route Summary Strip under Map */}
                {routeSummary && routeTarget && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D5CFC0] bg-white px-4 py-2.5 text-xs sm:text-sm">
                    <div className="flex items-center gap-2 font-semibold text-[#14532D] tabular-nums">
                      <RouteIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Route to <strong>{routeTarget.name}</strong>:{' '}
                        {routeSummary.distanceKm.toFixed(1)} km · ~{routeSummary.durationMins} mins
                        drive
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRouteTarget(null);
                        setRouteSummary(null);
                      }}
                      className="text-xs font-bold text-[#5A675C] hover:text-[#172118] underline cursor-pointer"
                    >
                      Clear Route
                    </button>
                  </div>
                )}

                {routeError && (
                  <div
                    role="alert"
                    className="border-t border-[#F59E0B] bg-[#FFFBEB] px-4 py-2 text-xs font-semibold text-[#92400E]"
                  >
                    {routeError}
                  </div>
                )}
              </div>

              {/* Nearest Dealers Ranked List */}
              <div className="lg:col-span-5 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm font-bold text-[#172118]">
                    Nearest Dealers ({dealers.length})
                  </span>
                  {searchError && (
                    <button
                      type="button"
                      onClick={() => setSearchNonce((n) => n + 1)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8] hover:underline cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Retry
                    </button>
                  )}
                </div>

                {searchError && (
                  <div
                    role="alert"
                    className="mb-2 rounded-xl border border-[#F59E0B] bg-[#FFFBEB] p-3 text-xs font-semibold text-[#92400E]"
                  >
                    {searchError}
                  </div>
                )}

                <div className="max-h-[372px] space-y-2.5 overflow-y-auto pr-1">
                  {!searchLoading && dealers.length === 0 && !searchError && (
                    <div className="rounded-xl border border-[#E5E0D4] bg-white p-5 text-center text-sm text-[#4A584C]">
                      No grain dealers found right around this spot. Try searching a nearby district
                      mandi town above.
                    </div>
                  )}

                  {dealers.map((dealer, idx) => {
                    const rank = idx + 1;
                    const isSelected = selectedDealer?.id === dealer.id;
                    const isNearest = rank === 1;
                    return (
                      <article
                        key={dealer.id}
                        className={`rounded-xl border p-3.5 transition-all ${
                          isSelected
                            ? 'border-[#1d4ed8] bg-[#EFF6FF] shadow-xs'
                            : 'border-[#E5E0D4] bg-white hover:border-[#C2BBA9]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectFromList(dealer)}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                                  isNearest ? 'bg-[#15803d]' : 'bg-[#1d4ed8]'
                                }`}
                              >
                                {rank}
                              </span>
                              <div className="min-w-0">
                                <h4 className="font-display text-sm font-bold text-[#172118] leading-snug">
                                  {dealer.name}
                                </h4>
                                {dealer.address && (
                                  <p className="mt-0.5 text-xs text-[#4A584C] line-clamp-2">
                                    {dealer.address}
                                  </p>
                                )}
                              </div>
                            </div>

                            <span className="shrink-0 font-mono text-xs font-bold text-[#15803d] tabular-nums whitespace-nowrap">
                              {dealer.distanceKm.toFixed(1)} km
                            </span>
                          </div>

                          {dealer.rating !== null && (
                            <div className="mt-1.5 pl-8 flex items-center gap-1 text-xs font-semibold text-[#92400E]">
                              <Star
                                className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]"
                                aria-hidden="true"
                              />
                              <span className="tabular-nums">{dealer.rating.toFixed(1)}</span>
                              {dealer.userRatingCount !== null && (
                                <span className="text-[#5A675C]">
                                  ({dealer.userRatingCount} reviews)
                                </span>
                              )}
                            </div>
                          )}
                        </button>

                        <div className="mt-2.5 pl-8 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={routeLoading && routeTarget?.id === dealer.id}
                            onClick={() => handleRequestRoute(dealer)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#166534] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#14532D] disabled:opacity-60 cursor-pointer"
                          >
                            <RouteIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            {routeLoading && routeTarget?.id === dealer.id
                              ? 'Routing...'
                              : 'Show Route'}
                          </button>

                          {dealer.googleMapsUri && (
                            <a
                              href={dealer.googleMapsUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#D5CFC0] bg-[#FAF8F3] px-2.5 py-1 text-xs font-bold text-[#1d4ed8] hover:bg-[#EFF6FF]"
                            >
                              Directions
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </APIProvider>
      )}
    </section>
  );
}
