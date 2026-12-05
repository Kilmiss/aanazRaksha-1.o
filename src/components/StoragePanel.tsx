import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Warehouse,
  XCircle,
} from 'lucide-react';
import { STORAGE_FACILITIES } from '../data/harvestData';
import type { StorageBookingRecord } from '../services/harvestDb';

interface StoragePanelProps {
  bookings: StorageBookingRecord[];
  onCreateBooking: (booking: {
    facilityId: string;
    facilityName: string;
    bagCount: number;
    weightKg: number;
    monthlyCost: number;
    confirmationText: string;
  }) => Promise<void> | void;
  onCancelBooking: (bookingId: string) => Promise<void> | void;
  onBack: () => void;
}

const KG_PER_BAG = 50;
const STORAGE_BANNER_IMG = '/src/assets/images/card_grain_storage_1796453818675.jpg';

export function StoragePanel({
  bookings,
  onCreateBooking,
  onCancelBooking,
  onBack,
}: StoragePanelProps) {
  const [bagCount, setBagCount] = useState<number>(25);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);

  const totalKg = bagCount * KG_PER_BAG;
  const activeBookings = bookings.filter((b) => b.status === 'Requested');

  const handleReserve = async (
    facilityId: string,
    facilityName: string,
    monthlyCost: number,
    confirmationText: string
  ) => {
    setSubmittingId(facilityId);
    try {
      await onCreateBooking({
        facilityId,
        facilityName,
        bagCount,
        weightKg: totalKg,
        monthlyCost,
        confirmationText,
      });
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <section
      aria-label="Safe and Affordable Grain Storage"
      className="overflow-hidden rounded-2xl border border-[#E3DDD0] bg-white shadow-[0_2px_12px_rgba(23,33,24,0.05)]"
    >
      {!bannerFailed && (
        <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-[#14532D]">
          <img
            src={STORAGE_BANNER_IMG}
            alt="Organized grain storage warehouse with bags elevated on wooden pallets"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f2617]/85 via-[#0f2617]/40 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
            <div className="flex items-center gap-2.5 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                <Warehouse className="h-5 w-5 text-emerald-200" aria-hidden="true" />
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Safe &amp; Affordable Grain Storage
              </h2>
            </div>
          </div>
        </div>
      )}

      <div className="p-5 sm:p-7">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1C2] bg-[#FAF8F3] px-4 py-2.5 text-sm font-bold text-[#172118] transition-colors hover:bg-[#EFECE2] active:scale-[0.98] whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-[#166534]" aria-hidden="true" />
          Back to Home
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#ECE7DC] pb-5">
          <div>
            {bannerFailed && (
              <div className="mb-1 flex items-center gap-2.5">
                <Warehouse className="h-6 w-6 text-[#15803d] shrink-0" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-bold tracking-tight text-[#172118]">
                  Safe &amp; Affordable Grain Storage
                </h2>
              </div>
            )}
            <p className="text-sm sm:text-base text-[#4A584C]">
              Verified local warehouses protected against rats, moisture, and insects.
            </p>
          </div>

          <div className="shrink-0">
            <label
              htmlFor="bagCountInput"
              className="block text-xs font-semibold text-[#4A584C] mb-1.5"
            >
              Estimate monthly cost (50 kg bags)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBagCount((n) => Math.max(5, n - 5))}
                aria-label="Decrease bag count"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] text-lg font-bold text-[#172118] hover:bg-[#EFECE2] cursor-pointer"
              >
                −
              </button>
              <input
                id="bagCountInput"
                type="number"
                min={1}
                max={5000}
                value={bagCount}
                onChange={(e) => setBagCount(Math.max(1, Number(e.target.value) || 1))}
                className="h-11 w-20 rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-3 text-center font-mono text-base font-bold text-[#172118] tabular-nums"
              />
              <button
                type="button"
                onClick={() => setBagCount((n) => n + 5)}
                aria-label="Increase bag count"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] text-lg font-bold text-[#172118] hover:bg-[#EFECE2] cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4">
          {STORAGE_FACILITIES.map((facility) => {
            const monthlyTotal = facility.ratePerBag * bagCount;
            const existingBooking = activeBookings.find((b) => b.facilityId === facility.id);

            return (
              <article
                key={facility.id}
                className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#172118]">
                    {facility.name}
                  </h3>
                  <div className="flex items-center gap-3 text-sm tabular-nums">
                    <span
                      className={`font-mono font-bold ${
                        facility.memberRate ? 'text-[#B45309]' : 'text-[#15803D]'
                      }`}
                    >
                      {facility.rateLabel}
                    </span>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#4A584C]">
                  <span className="inline-flex items-center gap-1 text-[#172118] font-semibold">
                    <MapPin className="h-3.5 w-3.5 text-[#15803d]" aria-hidden="true" />
                    Distance: {facility.distance}
                  </span>
                  {facility.features.map((feat) => (
                    <span key={feat} className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className="text-[#C2BBA9]">
                        ·
                      </span>
                      <span>{feat}</span>
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#ECE7DC] pt-4">
                  <div className="text-sm text-[#4A584C] tabular-nums">
                    Est. for{' '}
                    <strong className="text-[#172118]">
                      {totalKg.toLocaleString('en-IN')} kg
                    </strong>
                    :{' '}
                    <strong className="font-mono text-[#15803D]">
                      ₹{monthlyTotal.toLocaleString('en-IN')} / month
                    </strong>
                  </div>

                  {existingBooking ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] tabular-nums">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Reserved ({existingBooking.weightKg.toLocaleString('en-IN')} kg)
                      </span>
                      <button
                        type="button"
                        onClick={() => void onCancelBooking(existingBooking.id)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#D8D1C2] bg-white px-3 py-1.5 text-xs font-semibold text-[#5A675C] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={submittingId === facility.id}
                      onClick={() =>
                        void handleReserve(
                          facility.id,
                          facility.name,
                          monthlyTotal,
                          facility.confirmationText
                        )
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#14532D] active:scale-[0.98] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      {submittingId === facility.id ? 'Saving...' : facility.actionLabel}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Saved Bookings Summary */}
        {activeBookings.length > 0 && (
          <div className="mt-6 rounded-xl border border-[#BFE2B7] bg-[#EFF8ED] p-4">
            <h3 className="font-display text-sm font-bold text-[#14532D]">
              Saved Storage Reservations ({activeBookings.length})
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm text-[#2F4A34] tabular-nums">
              {activeBookings.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-[#172118]">{b.facilityName}</strong> ·{' '}
                    {b.weightKg.toLocaleString('en-IN')} kg ({b.bagCount} bags) · ₹
                    {b.monthlyCost.toLocaleString('en-IN')}/mo
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
