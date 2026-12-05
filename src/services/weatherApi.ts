import type { WeatherAlert } from '../data/harvestData';

export interface LiveWeatherSnapshot {
  locationName: string;
  latitude: number;
  longitude: number;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  rainProbabilityMaxPct: number;
  rainMmNext48h: number;
  updatedAtLabel: string;
  isLive: boolean;
  alerts: WeatherAlert[];
  dailyForecast: {
    date: string;
    maxTempC: number;
    rainProbPct: number;
    rainMm: number;
  }[];
}

export interface GeocodedPlace {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
}

export const DEFAULT_WEATHER_LOCATION: GeocodedPlace = {
  name: 'Karnal',
  region: 'Haryana, India',
  latitude: 29.6857,
  longitude: 76.9905,
};

export async function geocodeLocation(query: string): Promise<GeocodedPlace | null> {
  const cleaned = query.trim();
  if (!cleaned) return null;

  // Use the last comma-separated segment or full query (e.g. "Rampur, Karnal" -> try full then "Karnal")
  const parts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const candidates = [cleaned, ...(parts.length > 1 ? [parts[parts.length - 1]] : [])];

  for (const term of candidates) {
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        term
      )}&count=1&language=en&format=json`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = (await res.json()) as {
        results?: {
          name: string;
          admin1?: string;
          country?: string;
          latitude: number;
          longitude: number;
        }[];
      };
      const hit = data.results?.[0];
      if (hit) {
        return {
          name: hit.name,
          region: [hit.admin1, hit.country].filter(Boolean).join(', '),
          latitude: hit.latitude,
          longitude: hit.longitude,
        };
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

function buildPostHarvestAlerts(params: {
  locationName: string;
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
  rainProbToday: number;
  rainProbTomorrow: number;
  rainMm48h: number;
}): WeatherAlert[] {
  const {
    locationName,
    temperatureC,
    humidityPct,
    windKmh,
    rainProbToday,
    rainProbTomorrow,
    rainMm48h,
  } = params;

  const alerts: WeatherAlert[] = [];
  const maxRainProb = Math.max(rainProbToday, rainProbTomorrow);

  if (maxRainProb >= 35 || rainMm48h >= 1) {
    alerts.push({
      id: 'live-rain',
      type: 'rain',
      severity: 'major',
      label: `Major Rain Warning (${maxRainProb}% chance)`,
      message: `Live forecast for ${locationName}: Up to ${rainMm48h.toFixed(
        1
      )} mm rain expected in the next 48 hours. Move drying grains under shelter and cover open stacks before evening.`,
    });
  }

  if (humidityPct >= 68) {
    alerts.push({
      id: 'live-humidity',
      type: 'humidity',
      severity: 'major',
      label: `Major Humidity Alert (${humidityPct}%)`,
      message: `Current air humidity in ${locationName} is ${humidityPct}%. Keep airtight storage bags tightly sealed so outside moisture does not spoil dry grain.`,
    });
  }

  if (windKmh >= 24) {
    alerts.push({
      id: 'live-wind',
      type: 'humidity',
      severity: 'major',
      label: `High Wind Advisory (${Math.round(windKmh)} km/h)`,
      message: `Strong winds in ${locationName} (${Math.round(
        windKmh
      )} km/h). Weigh down drying tarpaulins and check grain shed shutters.`,
    });
  }

  // Always include live drying suitability card
  const dryingGood = temperatureC >= 20 && humidityPct < 68 && rainProbToday < 35;
  alerts.push({
    id: 'live-drying',
    type: dryingGood ? 'sunny' : rainProbToday >= 35 ? 'rain' : 'humidity',
    severity: dryingGood ? 'advisory' : 'major',
    label: dryingGood
      ? `Ideal Drying Weather (${Math.round(temperatureC)}°C)`
      : `Caution for Grain Drying (${Math.round(temperatureC)}°C)`,
    message: dryingGood
      ? `Live conditions in ${locationName}: ${Math.round(
          temperatureC
        )}°C, ${humidityPct}% humidity, ${rainProbToday}% rain chance today. Great window to sun-dry wheat, paddy, or mustard and turn every 2–3 hours.`
      : `Live conditions in ${locationName}: ${Math.round(
          temperatureC
        )}°C with ${humidityPct}% humidity and ${rainProbToday}% rain risk today. Keep tarpaulins ready and avoid leaving uncovered grain outdoors.`,
  });

  // Ensure at least 2 helpful alerts so Next Alert cycling is always rewarding
  if (alerts.length === 1) {
    alerts.push({
      id: 'live-48h-outlook',
      type: maxRainProb >= 25 ? 'rain' : 'humidity',
      severity: maxRainProb >= 25 ? 'major' : 'advisory',
      label: `48-Hour Storage Outlook (${locationName})`,
      message: `Tomorrow rain probability is ${rainProbTomorrow}% with wind near ${Math.round(
        windKmh
      )} km/h and humidity at ${humidityPct}%. Cool sun-dried grain in the shade for 2 hours before bagging.`,
    });
  }

  return alerts;
}

export async function fetchLiveWeather(
  latitude: number,
  longitude: number,
  locationName: string
): Promise<LiveWeatherSnapshot> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
      latitude.toFixed(4)
    )}&longitude=${encodeURIComponent(longitude.toFixed(4))}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation` +
    `&daily=temperature_2m_max,precipitation_probability_max,precipitation_sum` +
    `&forecast_days=3&timezone=auto`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Weather API returned status ${res.status}`);
  }

  const data = (await res.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      wind_speed_10m?: number;
    };
    daily?: {
      time?: string[];
      temperature_2m_max?: number[];
      precipitation_probability_max?: number[];
      precipitation_sum?: number[];
    };
  };

  const temperatureC = Number(data.current?.temperature_2m ?? 28);
  const humidityPct = Math.round(Number(data.current?.relative_humidity_2m ?? 52));
  const windKmh = Number(data.current?.wind_speed_10m ?? 10);

  const times = data.daily?.time ?? [];
  const maxTemps = data.daily?.temperature_2m_max ?? [];
  const rainProbs = data.daily?.precipitation_probability_max ?? [];
  const rainSums = data.daily?.precipitation_sum ?? [];

  const dailyForecast = times.map((date, idx) => ({
    date,
    maxTempC: Math.round(Number(maxTemps[idx] ?? temperatureC)),
    rainProbPct: Math.round(Number(rainProbs[idx] ?? 0)),
    rainMm: Number(rainSums[idx] ?? 0),
  }));

  const rainProbToday = dailyForecast[0]?.rainProbPct ?? 0;
  const rainProbTomorrow = dailyForecast[1]?.rainProbPct ?? 0;
  const rainMmNext48h =
    (dailyForecast[0]?.rainMm ?? 0) + (dailyForecast[1]?.rainMm ?? 0);

  const alerts = buildPostHarvestAlerts({
    locationName,
    temperatureC,
    humidityPct,
    windKmh,
    rainProbToday,
    rainProbTomorrow,
    rainMm48h: rainMmNext48h,
  });

  const now = new Date();
  const updatedAtLabel = now.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return {
    locationName,
    latitude,
    longitude,
    temperatureC,
    humidityPct,
    windKmh,
    rainProbabilityMaxPct: Math.max(rainProbToday, rainProbTomorrow),
    rainMmNext48h,
    updatedAtLabel,
    isLive: true,
    alerts,
    dailyForecast,
  };
}
