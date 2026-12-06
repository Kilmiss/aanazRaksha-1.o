import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CloudRain,
  Droplets,
  Loader2,
  LogOut,
  MapPin,
  Pencil,
  Sun,
  Thermometer,
  Truck,
  Wallet,
  Warehouse,
  Wheat,
  Wind,
} from 'lucide-react';
import {
  MANDI_CROP_LABELS,
  type FarmerProfile,
  type MandiCropKey,
  type PanelId,
} from '../data/harvestData';
import type { LiveWeatherSnapshot } from '../services/weatherApi';
import type { ProfileTab } from './ProfilePanel';

const HERO_HARVEST_IMG = '/src/assets/images/hero_golden_harvest_1796453815200.jpg';

const CROP_OPTIONS = Object.entries(MANDI_CROP_LABELS) as [MandiCropKey, string][];

function getTimeOfDayGreeting(): { greeting: string; note: string } {
  const hour = new Date().getHours();
  if (hour < 12) {
    return {
      greeting: 'Good Morning',
      note: 'Morning sun is ideal for checking moisture, planning grain drying, and reviewing fresh mandi rates.',
    };
  }
  if (hour < 17) {
    return {
      greeting: 'Good Afternoon',
      note: 'Check afternoon mandi prices, find nearby grain dealers, or book safe storage before evening.',
    };
  }
  return {
    greeting: 'Good Evening',
    note: 'Review today’s sales, check pending payments, and confirm tomorrow’s weather before covering your grain.',
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatTodayLabel(): string {
  try {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  } catch {
    return 'Today';
  }
}

interface FarmerGreetingProps {
  profile: FarmerProfile;
  userEmail?: string | null;
  isNewFarmer: boolean;
  liveWeather: LiveWeatherSnapshot | null;
  weatherLoading: boolean;
  pendingPaymentsCount: number;
  pendingPaymentsTotal: number;
  activeBookingsCount: number;
  authBusy: boolean;
  onSaveQuickProfile: (updates: {
    name: string;
    village: string;
    primaryCrop: MandiCropKey;
  }) => Promise<void>;
  onEnterApp: (targetPanel?: PanelId, profileTab?: ProfileTab) => void;
  onSignOut: () => Promise<void>;
}

export function FarmerGreeting({
  profile,
  userEmail,
  isNewFarmer,
  liveWeather,
  weatherLoading,
  pendingPaymentsCount,
  pendingPaymentsTotal,
  activeBookingsCount,
  authBusy,
  onSaveQuickProfile,
  onEnterApp,
  onSignOut,
}: FarmerGreetingProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [editingDetails, setEditingDetails] = useState(isNewFarmer);
  const [nameInput, setNameInput] = useState(profile.name);
  const [villageInput, setVillageInput] = useState(profile.village);
  const [cropInput, setCropInput] = useState<MandiCropKey>(profile.primaryCrop);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNameInput(profile.name);
    setVillageInput(profile.village);
    setCropInput(profile.primaryCrop);
  }, [profile.name, profile.village, profile.primaryCrop]);

  useEffect(() => {
    if (isNewFarmer) {
      setEditingDetails(true);
    }
  }, [isNewFarmer]);

  const { greeting, note } = getTimeOfDayGreeting();
  const displayName = profile.name.trim() || 'Farmer';
  const topAlert = liveWeather?.alerts?.[0] ?? null;

  const handleConfirmAndEnter = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (editingDetails) {
      setSaving(true);
      try {
        await onSaveQuickProfile({
          name: nameInput.trim() || displayName,
          village: villageInput.trim() || 'Karnal, Haryana',
          primaryCrop: cropInput,
        });
        setEditingDetails(false);
        onEnterApp('home');
      } finally {
        setSaving(false);
      }
      return;
    }
    onEnterApp('home');
  };

  return (
    <div className="min-h-screen bg-[#F6F4EC] text-[#172118] flex flex-col">
      {/* Quiet Top Bar */}
      <header className="border-b border-[#E3DDD0] bg-[#FAF8F2]/95 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-4 sm:px-6 py-3">
          <div className="inline-flex items-center gap-2 font-serif text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap">
            <Wheat className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
            HarvestGuard
          </div>

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void onSignOut()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D5CFC0] bg-white px-3.5 py-2 text-sm font-semibold text-[#4A584C] hover:border-[#B91C1C]/40 hover:text-[#991B1B] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-10">
        <motion.section
          aria-label="Personalized farmer greeting"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="overflow-hidden rounded-3xl border border-[#DED7C7] bg-white shadow-[0_14px_40px_rgba(20,57,34,0.10)]"
        >
          {/* Warm Harvest Greeting Header */}
          <div className="relative overflow-hidden bg-[#143922] px-6 py-7 sm:px-9 sm:py-9 text-white">
            {!heroImgFailed && (
              <img
                src={HERO_HARVEST_IMG}
                alt="Golden harvest field at sunrise"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0A2213]/92 via-[#0E2B19]/84 to-[#143922]/60" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
              <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#FDE68A] bg-[#166534] text-xl sm:text-2xl font-bold text-white shadow-md">
                {profile.avatarDataUrl ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{getInitials(displayName)}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-semibold text-[#FDE68A]">
                  {formatTodayLabel()}
                  {userEmail ? ` · Signed in as ${userEmail}` : ''}
                </p>
                <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  {greeting}, {displayName}!
                </h1>
                <p className="mt-2 max-w-2xl text-sm sm:text-base leading-relaxed text-[#E3F1E7]">
                  {isNewFarmer
                    ? 'Welcome to HarvestGuard! Confirm your village and main crop below so we can tailor live weather alerts, nearby grain dealers, and mandi prices for you.'
                    : note}
                </p>
              </div>
            </div>
          </div>

          {/* Greeting Body: Live Weather + Farm Summary / Quick Setup + Primary Enter CTA */}
          <div className="space-y-6 px-6 py-6 sm:px-9 sm:py-8">
            {/* Live Local Weather Greeting Strip */}
            <div
              className={`rounded-2xl border p-4 sm:p-5 ${
                topAlert?.severity === 'major'
                  ? 'border-[#F59E0B] bg-[#FFFBEB]'
                  : 'border-[#DCE7DC] bg-[#F4FAF4]'
              }`}
            >
              {liveWeather ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        topAlert?.severity === 'major'
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#DCFCE7] text-[#166534]'
                      }`}
                    >
                      {topAlert?.type === 'rain' ? (
                        <CloudRain className="h-5 w-5" aria-hidden="true" />
                      ) : topAlert?.type === 'humidity' ? (
                        <Wind className="h-5 w-5" aria-hidden="true" />
                      ) : topAlert?.severity === 'major' ? (
                        <AlertTriangle className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
                      ) : (
                        <Sun className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-bold text-[#172118]">
                        <span>{topAlert ? topAlert.label : 'Local Farm Weather'}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A584C]">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {liveWeather.locationName}
                        </span>
                      </div>
                      <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#334035]">
                        {topAlert
                          ? topAlert.message
                          : 'Clear conditions right now for inspecting grain and planning transport.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 border-t border-black/10 pt-3 sm:border-t-0 sm:pt-0 text-sm font-bold text-[#172118] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Thermometer className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                      {Math.round(liveWeather.temperatureC)}°C
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Droplets className="h-4 w-4 text-[#1d4ed8]" aria-hidden="true" />
                      {liveWeather.humidityPct}%
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-sm font-medium text-[#4A584C]">
                  {weatherLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#166534]" aria-hidden="true" />
                  ) : (
                    <Sun className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                  )}
                  <span>
                    Checking live weather for {profile.village || 'your area'}...
                  </span>
                </div>
              )}
            </div>

            {/* First-time inline setup OR returning farmer summary */}
            {editingDetails ? (
              <form
                onSubmit={(e) => void handleConfirmAndEnter(e)}
                className="space-y-4 rounded-2xl border border-[#E3DDD0] bg-[#FAF8F2] p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#172118]">
                    {isNewFarmer ? 'Confirm your farm details' : 'Update your farm details'}
                  </h2>
                  {!isNewFarmer && (
                    <button
                      type="button"
                      onClick={() => setEditingDetails(false)}
                      className="text-xs font-semibold text-[#4A584C] underline hover:text-[#14532D] cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  <label className="block">
                    <span className="text-xs font-bold text-[#3D4B40]">Your Name</span>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="mt-1 h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm font-medium text-[#172118] focus:border-[#166534] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold text-[#3D4B40]">Village / District</span>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={villageInput}
                      onChange={(e) => setVillageInput(e.target.value)}
                      placeholder="e.g. Karnal, Haryana"
                      className="mt-1 h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm font-medium text-[#172118] focus:border-[#166534] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold text-[#3D4B40]">Main Crop</span>
                    <select
                      value={cropInput}
                      onChange={(e) => setCropInput(e.target.value as MandiCropKey)}
                      className="mt-1 h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm font-medium text-[#172118] focus:border-[#166534] focus:outline-none"
                    >
                      {CROP_OPTIONS.map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#14532D] px-6 py-3.5 text-base font-bold text-white shadow-[0_6px_18px_rgba(20,83,45,0.20)] transition-all hover:bg-[#166534] active:scale-[0.99] disabled:opacity-65 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      <span>Saving your farm details...</span>
                    </>
                  ) : (
                    <>
                      <span>Save &amp; Enter HarvestGuard</span>
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                {/* Returning Farmer Snapshot */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#ECE6D8] bg-[#FAF8F2] px-4 py-3.5">
                    <div className="text-xs font-semibold text-[#5A675C]">Village &amp; Main Crop</div>
                    <div className="mt-1 text-sm sm:text-base font-bold text-[#172118] truncate">
                      {profile.village || 'Karnal, Haryana'}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-[#166534]">
                      {MANDI_CROP_LABELS[profile.primaryCrop]}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#ECE6D8] bg-[#FAF8F2] px-4 py-3.5">
                    <div className="text-xs font-semibold text-[#5A675C]">Pending Payments</div>
                    <div className="mt-1 font-mono text-base sm:text-lg font-bold text-[#172118] tabular-nums">
                      ₹{pendingPaymentsTotal.toLocaleString('en-IN')}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[#4A584C] tabular-nums">
                      {pendingPaymentsCount === 0
                        ? 'All sales settled'
                        : `${pendingPaymentsCount} ${pendingPaymentsCount === 1 ? 'sale' : 'sales'} awaiting payment`}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-2xl border border-[#ECE6D8] bg-[#FAF8F2] px-4 py-3.5">
                    <div>
                      <div className="text-xs font-semibold text-[#5A675C]">Active Bookings</div>
                      <div className="mt-1 font-mono text-base sm:text-lg font-bold text-[#172118] tabular-nums">
                        {activeBookingsCount}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingDetails(true)}
                      className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#166534] hover:underline self-start cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      Edit farm details
                    </button>
                  </div>
                </div>

                {/* Main Primary CTA */}
                <button
                  type="button"
                  onClick={() => void handleConfirmAndEnter()}
                  className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#14532D] px-6 py-3.5 text-base font-bold text-white shadow-[0_6px_18px_rgba(20,83,45,0.20)] transition-all hover:bg-[#166534] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] cursor-pointer"
                >
                  <span>Enter HarvestGuard Dashboard</span>
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Quick-Jump Shortcuts into App Features */}
            <div className="border-t border-[#ECE6D8] pt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#5A675C]">
                Or jump directly to a tool
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => onEnterApp('storage')}
                  className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#E3DDD0] bg-[#FAF8F2] px-3.5 py-2.5 text-left text-xs sm:text-sm font-bold text-[#172118] hover:border-[#166534] hover:bg-[#F3FAF1] transition-colors cursor-pointer"
                >
                  <Warehouse className="h-4 w-4 shrink-0 text-[#166534]" aria-hidden="true" />
                  <span>Safe Storage</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('mandi')}
                  className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#E3DDD0] bg-[#FAF8F2] px-3.5 py-2.5 text-left text-xs sm:text-sm font-bold text-[#172118] hover:border-[#166534] hover:bg-[#F3FAF1] transition-colors cursor-pointer"
                >
                  <MapPin className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                  <span>Mandi &amp; Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('transport')}
                  className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#E3DDD0] bg-[#FAF8F2] px-3.5 py-2.5 text-left text-xs sm:text-sm font-bold text-[#172118] hover:border-[#166534] hover:bg-[#F3FAF1] transition-colors cursor-pointer"
                >
                  <Truck className="h-4 w-4 shrink-0 text-[#166534]" aria-hidden="true" />
                  <span>Transport</span>
                </button>
                <button
                  type="button"
                  onClick={() => onEnterApp('profile', 'ledger')}
                  className="flex min-h-[56px] items-center gap-2.5 rounded-2xl border border-[#E3DDD0] bg-[#FAF8F2] px-3.5 py-2.5 text-left text-xs sm:text-sm font-bold text-[#172118] hover:border-[#166534] hover:bg-[#F3FAF1] transition-colors cursor-pointer"
                >
                  <Wallet className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
                  <span>Payment Ledger</span>
                </button>
              </div>
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
