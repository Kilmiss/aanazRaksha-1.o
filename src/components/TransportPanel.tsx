import { useState } from 'react';
import { ArrowLeft, CheckCircle2, PhoneCall, Truck, XCircle } from 'lucide-react';
import { VEHICLE_OPTIONS } from '../data/harvestData';
import type { TransportBookingRecord } from '../services/harvestDb';

interface TransportPanelProps {
  bookings: TransportBookingRecord[];
  onCreateBooking: (booking: {
    vehicleId: string;
    vehicleName: string;
    distanceKm: number;
    ratePerKm: number;
    estimatedCost: number;
  }) => Promise<void> | void;
  onCancelBooking: (bookingId: string) => Promise<void> | void;
  onBack: () => void;
}

const TRANSPORT_BANNER_IMG = '/src/assets/images/card_farm_transport_1796453818275.jpg';

export function TransportPanel({
  bookings,
  onCreateBooking,
  onCancelBooking,
  onBack,
}: TransportPanelProps) {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(VEHICLE_OPTIONS[0].id);
  const [distanceKm, setDistanceKm] = useState<number>(12);
  const [submitting, setSubmitting] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);

  const selectedVehicle =
    VEHICLE_OPTIONS.find((v) => v.id === selectedVehicleId) ?? VEHICLE_OPTIONS[0];
  const safeDistance = Math.max(1, distanceKm);
  const estimatedCost = selectedVehicle.ratePerKm * safeDistance;
  const activeBookings = bookings.filter((b) => b.status === 'Requested');

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await onCreateBooking({
        vehicleId: selectedVehicle.id,
        vehicleName: selectedVehicle.name,
        distanceKm: safeDistance,
        ratePerKm: selectedVehicle.ratePerKm,
        estimatedCost,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-label="Book Affordable Transportation"
      className="overflow-hidden rounded-2xl border border-[#E3DDD0] bg-white shadow-[0_2px_12px_rgba(23,33,24,0.05)]"
    >
      {!bannerFailed && (
        <div className="relative h-36 sm:h-44 w-full overflow-hidden bg-[#7c2d12]">
          <img
            src={TRANSPORT_BANNER_IMG}
            alt="Farm tractor pulling a covered grain trolley on a sunlit village road"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2a1506]/85 via-[#2a1506]/35 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-center gap-2.5 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
              <Truck className="h-5 w-5 text-amber-200" aria-hidden="true" />
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Book Affordable Transportation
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
          <ArrowLeft className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
          Back to Home
        </button>

        {bannerFailed && (
          <div className="mb-1 flex items-center gap-2.5">
            <Truck className="h-6 w-6 text-[#B45309] shrink-0" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-bold tracking-tight text-[#172118]">
              Book Affordable Transportation
            </h2>
          </div>
        )}
        <p className="text-sm sm:text-base text-[#4A584C]">
          Direct local driver rates with no middleman fees.
        </p>

        {/* Vehicle Selection */}
        <div className="mt-5">
          <span className="block text-sm font-semibold text-[#172118] mb-2.5">
            Choose Vehicle
          </span>
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            role="radiogroup"
            aria-label="Choose Vehicle"
          >
            {VEHICLE_OPTIONS.map((vehicle) => {
              const selected = vehicle.id === selectedVehicleId;
              return (
                <button
                  key={vehicle.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedVehicleId(vehicle.id)}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer min-h-[104px] ${
                    selected
                      ? 'border-[#B45309] bg-[#FEF3E2] text-[#172118] ring-1 ring-[#B45309]'
                      : 'border-[#E5E0D4] bg-[#FCFBF8] text-[#172118] hover:border-[#D6AE72]'
                  }`}
                >
                  <div>
                    <span className="font-display font-bold text-[#172118]">
                      {vehicle.name}
                    </span>
                    <span className="mt-1 block text-xs text-[#4A584C]">
                      {vehicle.capacity}
                    </span>
                  </div>
                  <span className="mt-3 font-mono text-sm font-bold text-[#B45309] tabular-nums">
                    ₹{vehicle.ratePerKm} / km
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Distance Input + Touch Stepper */}
        <div className="mt-5">
          <label htmlFor="tripDist" className="block text-sm font-semibold text-[#172118] mb-2">
            Distance to Mandi or Warehouse (km)
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDistanceKm((d) => Math.max(1, d - 2))}
              aria-label="Decrease distance"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] text-xl font-bold text-[#172118] hover:bg-[#EFECE2] cursor-pointer"
            >
              −
            </button>
            <input
              id="tripDist"
              type="number"
              min={1}
              max={500}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Math.max(1, Number(e.target.value) || 1))}
              className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-4 font-mono text-lg font-bold text-[#172118] tabular-nums"
            />
            <button
              type="button"
              onClick={() => setDistanceKm((d) => d + 2)}
              aria-label="Increase distance"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] text-xl font-bold text-[#172118] hover:bg-[#EFECE2] cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        {/* Fare Readout */}
        <div className="mt-5 rounded-xl border border-[#BFE2B7] bg-[#EFF8ED] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
            <span className="text-sm font-semibold text-[#166534]">Estimated Cost</span>
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#14532D] tabular-nums">
              ₹{estimatedCost.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#2F4A34]">
            Direct driver rate ({selectedVehicle.name} · ₹{selectedVehicle.ratePerKm}/km ×{' '}
            {safeDistance} km), no middleman fee.
          </p>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleConfirm()}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#166534] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#14532D] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          <PhoneCall className="h-5 w-5" aria-hidden="true" />
          {submitting ? 'Booking Driver...' : 'Confirm & Call Driver'}
        </button>

        {/* Saved Transport Bookings */}
        {activeBookings.length > 0 && (
          <div className="mt-6 space-y-2.5 border-t border-[#ECE7DC] pt-5">
            <h3 className="font-display text-base font-bold text-[#172118]">
              Active Transport Bookings ({activeBookings.length})
            </h3>
            {activeBookings.map((b) => (
              <article
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#9CD491] bg-[#EFF8ED] p-3.5"
              >
                <div className="flex items-start gap-2.5 text-sm text-[#14532D] tabular-nums">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" aria-hidden="true" />
                  <span>
                    <strong>{b.vehicleName}</strong> · {b.distanceKm} km · Est.{' '}
                    <strong className="font-mono">
                      ₹{b.estimatedCost.toLocaleString('en-IN')}
                    </strong>{' '}
                    — Driver notified
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void onCancelBooking(b.id)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#D8D1C2] bg-white px-3 py-1 text-xs font-semibold text-[#5A675C] hover:text-[#B91C1C] cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
