import { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  IndianRupee,
  PhoneCall,
  ShieldCheck,
  Sprout,
  Sun,
  Truck,
  Warehouse,
} from 'lucide-react';
import type { PanelId } from '../data/harvestData';

interface HomeViewProps {
  onOpenPanel: (panel: PanelId) => void;
  pendingPaymentsTotal: number;
  pendingPaymentsCount: number;
}

const CARD_IMAGES = {
  storage: '/src/assets/images/card_grain_storage_1796453818675.jpg',
  mandi: '/src/assets/images/card_mandi_market_1796453818420.jpg',
  transport: '/src/assets/images/card_farm_transport_1796453818275.jpg',
};

function CardPhoto({
  src,
  alt,
  fallbackBg,
  fallbackIcon,
}: {
  src: string;
  alt: string;
  fallbackBg: string;
  fallbackIcon: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex aspect-[16/10] w-full items-center justify-center ${fallbackBg}`}
        aria-hidden="true"
      >
        {fallbackIcon}
      </div>
    );
  }

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E7E2D4]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
    </div>
  );
}

export function HomeView({
  onOpenPanel,
  pendingPaymentsTotal,
  pendingPaymentsCount,
}: HomeViewProps) {
  return (
    <section aria-label="Post-harvest actions" className="space-y-5">
      {/* Row 1: 3 Featured Photographic Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <button
          type="button"
          onClick={() => onOpenPanel('storage')}
          className="group flex flex-col overflow-hidden rounded-2xl border border-[#C9E2C1] bg-[#ECF7E8] text-left text-[#172118] shadow-[0_2px_10px_rgba(20,83,45,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(20,83,45,0.12)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 cursor-pointer"
        >
          <CardPhoto
            src={CARD_IMAGES.storage}
            alt="Clean rural grain storage warehouse with 50 kg bags on wooden pallets"
            fallbackBg="bg-[#D9EED2] text-[#15803d]"
            fallbackIcon={<Warehouse className="h-12 w-12" />}
          />
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#15803d] text-white shadow-xs">
                  <Warehouse className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#142618]">
                  Store my grains
                </span>
              </div>
              <p className="mt-2.5 text-sm font-medium text-[#166534]">
                Find safe storage nearby
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#CBE4C3] pt-3 text-xs font-semibold text-[#166534] tabular-nums">
              <span>From ₹10 / 50 kg bag · 3.5 km</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPanel('mandi')}
          className="group flex flex-col overflow-hidden rounded-2xl border border-[#C2DBF8] bg-[#EBF4FE] text-left text-[#172118] shadow-[0_2px_10px_rgba(29,78,216,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(29,78,216,0.12)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 cursor-pointer"
        >
          <CardPhoto
            src={CARD_IMAGES.mandi}
            alt="Farmers weighing fresh golden wheat and mustard at a sunlit mandi"
            fallbackBg="bg-[#D4E7FC] text-[#1d4ed8]"
            fallbackIcon={<IndianRupee className="h-12 w-12" />}
          />
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white shadow-xs">
                  <IndianRupee className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#142038]">
                  Sell my grains
                </span>
              </div>
              <p className="mt-2.5 text-sm font-medium text-[#1e40af]">
                Check today&apos;s market prices
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#C4DCFA] pt-3 text-xs font-semibold text-[#1e40af] tabular-nums">
              <span>Wheat up to ₹2,520 / Quintal</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPanel('transport')}
          className="group flex flex-col overflow-hidden rounded-2xl border border-[#F3D5A8] bg-[#FEF3E2] text-left text-[#172118] shadow-[0_2px_10px_rgba(180,83,9,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(180,83,9,0.12)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 cursor-pointer sm:col-span-2 lg:col-span-1"
        >
          <CardPhoto
            src={CARD_IMAGES.transport}
            alt="Red farm tractor pulling a covered grain trolley on a sunlit village road"
            fallbackBg="bg-[#FCE5C2] text-[#b45309]"
            fallbackIcon={<Truck className="h-12 w-12" />}
          />
          <div className="flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#b45309] text-white shadow-xs">
                  <Truck className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#2e1c08]">
                  Book transportation
                </span>
              </div>
              <p className="mt-2.5 text-sm font-medium text-[#9a3412]">
                Find a tractor or truck
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#F2D4A6] pt-3 text-xs font-semibold text-[#9a3412] tabular-nums">
              <span>Direct rate from ₹9 / km · No fee</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </div>
        </button>
      </div>

      {/* Row 2: 3 Essential Post-Harvest Care & Ledger Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <button
          type="button"
          onClick={() => onOpenPanel('drying')}
          className="group flex flex-col justify-between rounded-2xl border border-[#B8E6EA] bg-[#E8FAFB] p-5 text-left text-[#172118] shadow-[0_2px_10px_rgba(15,118,110,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(15,118,110,0.11)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 cursor-pointer min-h-[168px]"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0f766e] text-white shadow-xs">
                <Sun className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <ShieldCheck className="h-6 w-6 text-[#0f766e]/40" aria-hidden="true" />
            </div>
            <span className="mt-4 block font-display text-lg sm:text-xl font-bold tracking-tight text-[#112A2A]">
              Drying Time &amp; Protection
            </span>
            <p className="mt-1 text-sm font-medium text-[#0f766e]">
              Dry grains right &amp; stop rats, insects
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-[#BDE8EC] pt-3 text-xs font-semibold text-[#0f766e]">
            <span>7 crops · Moisture &amp; pest guide</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPanel('payments')}
          className="group flex flex-col justify-between rounded-2xl border border-[#F0DC92] bg-[#FEF9E1] p-5 text-left text-[#172118] shadow-[0_2px_10px_rgba(161,98,7,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(161,98,7,0.11)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 cursor-pointer min-h-[168px]"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#a16207] text-white shadow-xs">
                <BookOpenCheck className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className="font-mono text-xs font-semibold text-[#854d0e] tabular-nums">
                Saved on phone
              </span>
            </div>
            <span className="mt-4 block font-display text-lg sm:text-xl font-bold tracking-tight text-[#2B2008]">
              Grains Sold &amp; Payments
            </span>
            <p className="mt-1 text-sm font-medium text-[#854d0e] tabular-nums">
              {pendingPaymentsCount > 0
                ? `₹${pendingPaymentsTotal.toLocaleString('en-IN')} pending across ${pendingPaymentsCount} ${pendingPaymentsCount === 1 ? 'sale' : 'sales'}`
                : 'Track sold bags & pending money'}
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-[#EEDB92] pt-3 text-xs font-semibold text-[#854d0e]">
            <span>Open payment ledger</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenPanel('help')}
          className="group flex flex-col justify-between rounded-2xl border border-[#DEC9F5] bg-[#F5EEFC] p-5 text-left text-[#172118] shadow-[0_2px_10px_rgba(126,34,206,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(126,34,206,0.11)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700 cursor-pointer min-h-[168px] sm:col-span-2 lg:col-span-1"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#7e22ce] text-white shadow-xs">
                <Sprout className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <PhoneCall className="h-5 w-5 text-[#7e22ce]/45" aria-hidden="true" />
            </div>
            <span className="mt-4 block font-display text-lg sm:text-xl font-bold tracking-tight text-[#251238]">
              Get farming help
            </span>
            <p className="mt-1 text-sm font-medium text-[#6b21a8]">
              Helpline &amp; daily farming tips
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-[#DFCBF5] pt-3 text-xs font-semibold text-[#6b21a8] tabular-nums">
            <span>Free Helpline · 1800-180-1551</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </button>
      </div>
    </section>
  );
}
