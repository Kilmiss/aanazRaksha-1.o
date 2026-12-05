import { useState } from 'react';
import { ArrowLeft, CheckCircle2, IndianRupee, MapPin, XCircle } from 'lucide-react';
import {
  MANDI_CROP_LABELS,
  MANDI_DATA,
  type MandiCropKey,
} from '../data/harvestData';
import type { MandiLockRecord } from '../services/harvestDb';
import { NearestDealerMap } from './NearestDealerMap';

interface MandiPanelProps {
  defaultCrop?: MandiCropKey;
  farmerVillage?: string;
  initialMapCenter?: { lat: number; lng: number };
  locks: MandiLockRecord[];
  onCreateLock: (lock: {
    mandiId: string;
    mandiName: string;
    crop: MandiCropKey;
    pricePerQuintal: number;
    priceLabel: string;
    paymentTerm: string;
  }) => Promise<void> | void;
  onCancelLock: (lockId: string) => Promise<void> | void;
  onNotify?: (message: string) => void;
  onBack: () => void;
}

const CROP_KEYS: MandiCropKey[] = ['wheat', 'paddy', 'mustard', 'maize', 'chickpea'];
const MANDI_BANNER_IMG = '/src/assets/images/card_mandi_market_1796453818420.jpg';

export function MandiPanel({
  defaultCrop = 'wheat',
  farmerVillage,
  initialMapCenter,
  locks,
  onCreateLock,
  onCancelLock,
  onNotify,
  onBack,
}: MandiPanelProps) {
  const [selectedCrop, setSelectedCrop] = useState<MandiCropKey>(defaultCrop);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  const entries = MANDI_DATA[selectedCrop] ?? [];
  const activeLocks = locks.filter((l) => l.status === 'Locked');

  const handleLock = async (
    mandiId: string,
    mandiName: string,
    pricePerQuintal: number,
    priceLabel: string,
    paymentTerm: string
  ) => {
    setSubmittingId(mandiId);
    try {
      await onCreateLock({
        mandiId,
        mandiName,
        crop: selectedCrop,
        pricePerQuintal,
        priceLabel,
        paymentTerm,
      });
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <section
      aria-label="Nearby Mandis and Current Prices"
      className="overflow-hidden rounded-2xl border border-[#E3DDD0] bg-white shadow-[0_2px_12px_rgba(23,33,24,0.05)]"
    >
      {!bannerFailed && (
        <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-[#1e3a8a]">
          <img
            src={MANDI_BANNER_IMG}
            alt="Farmers at a busy sunlit agricultural mandi weighing fresh harvested grain"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101c38]/85 via-[#101c38]/40 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-center gap-2.5 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
              <IndianRupee className="h-5 w-5 text-sky-200" aria-hidden="true" />
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Nearby Mandis &amp; Today&apos;s Prices
            </h2>
          </div>
        </div>
      )}

      <div className="p-5 sm:p-7">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1C2] bg-[#FAF8F3] px-4 py-2.5 text-sm font-bold text-[#172118] transition-colors hover:bg-[#EFECE2] active:scale-[0.98] whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-[#1d4ed8]" aria-hidden="true" />
          Back to Home
        </button>

        {bannerFailed && (
          <div className="mb-1 flex items-center gap-2.5">
            <IndianRupee className="h-6 w-6 text-[#1d4ed8] shrink-0" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-bold tracking-tight text-[#172118]">
              Nearby Mandis &amp; Today&apos;s Prices
            </h2>
          </div>
        )}
        <p className="text-sm sm:text-base text-[#4A584C]">
          Compare prices and choose verified buyers with guaranteed timely payments.
        </p>

        {/* Quick 1-Tap Crop Filter Buttons */}
        <div className="mt-5 space-y-2.5">
          <label htmlFor="cropFilter" className="block text-sm font-semibold text-[#172118]">
            Select your crop
          </label>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose crop">
            {CROP_KEYS.map((cropKey) => {
              const active = selectedCrop === cropKey;
              return (
                <button
                  key={cropKey}
                  type="button"
                  onClick={() => setSelectedCrop(cropKey)}
                  aria-pressed={active}
                  className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#1d4ed8] text-white shadow-xs'
                      : 'border border-[#D8D1C2] bg-[#FAF8F3] text-[#172118] hover:border-[#1d4ed8]/50 hover:bg-[#EFF6FF]'
                  }`}
                >
                  {MANDI_CROP_LABELS[cropKey]}
                </button>
              );
            })}
          </div>

          <select
            id="cropFilter"
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value as MandiCropKey)}
            className="sr-only"
            aria-label="Select your crop"
          >
            {CROP_KEYS.map((cropKey) => (
              <option key={cropKey} value={cropKey}>
                {MANDI_CROP_LABELS[cropKey]}
              </option>
            ))}
          </select>
        </div>

        {/* Interactive Google Map Showing Nearest Grain Dealers & Mandis */}
        <NearestDealerMap
          selectedCrop={selectedCrop}
          farmerVillage={farmerVillage}
          initialCenter={initialMapCenter}
          onNotify={onNotify}
        />

        {/* Verified Mandi Rate Listings */}
        <div className="mt-6">
          <h3 className="font-display text-base sm:text-lg font-bold text-[#172118] mb-3">
            Today&apos;s Verified Mandi Rates for {MANDI_CROP_LABELS[selectedCrop]}
          </h3>
          <div className="grid grid-cols-1 gap-4">
          {entries.map((mandi) => {
            const existingLock = activeLocks.find((l) => l.mandiId === mandi.id);

            return (
              <article
                key={mandi.id}
                className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#172118]">
                      {mandi.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#4A584C]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#172118]">
                        <MapPin className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />
                        {mandi.distance}
                      </span>
                      <span aria-hidden="true" className="text-[#C2BBA9]">
                        ·
                      </span>
                      <span>{mandi.note}</span>
                      <span aria-hidden="true" className="text-[#C2BBA9]">
                        ·
                      </span>
                      <span className="font-semibold text-[#1d4ed8]">{mandi.paymentTerm}</span>
                    </div>
                  </div>

                  <div className="font-mono text-xl font-bold text-[#15803D] tabular-nums whitespace-nowrap">
                    {mandi.priceLabel}
                  </div>
                </div>

                <div className="mt-4 border-t border-[#ECE7DC] pt-4 flex flex-wrap items-center justify-between gap-3">
                  {existingLock ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Rate locked for today — Buyer will contact you shortly.
                      </span>
                      <button
                        type="button"
                        onClick={() => void onCancelLock(existingLock.id)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#D8D1C2] bg-white px-3 py-1.5 text-xs font-semibold text-[#5A675C] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Release Lock
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={submittingId === mandi.id}
                      onClick={() =>
                        void handleLock(
                          mandi.id,
                          mandi.name,
                          mandi.pricePerQuintal,
                          mandi.priceLabel,
                          mandi.paymentTerm
                        )
                      }
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#14532D] active:scale-[0.98] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                    >
                      {submittingId === mandi.id ? 'Locking...' : "Lock Today's Rate"}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
          </div>
        </div>

        {activeLocks.length > 0 && (
          <div className="mt-6 rounded-xl border border-[#C2DBF8] bg-[#EFF6FF] p-4">
            <h3 className="font-display text-sm font-bold text-[#1e3a8a]">
              Saved Locked Mandi Rates ({activeLocks.length})
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-[#1e3a8a] tabular-nums">
              {activeLocks.map((l) => (
                <li key={l.id}>
                  <strong>{MANDI_CROP_LABELS[l.crop]}</strong> at {l.mandiName} · {l.priceLabel} ·{' '}
                  {l.paymentTerm}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
