import { ArrowLeft, HelpCircle, PhoneCall, Sprout, ThermometerSun } from 'lucide-react';

interface HelpPanelProps {
  onBack: () => void;
}

export function HelpPanel({ onBack }: HelpPanelProps) {
  return (
    <section
      aria-label="Farming Help and Daily Tips"
      className="rounded-2xl border border-[#E3DDD0] bg-white p-5 sm:p-7 shadow-[0_2px_12px_rgba(23,33,24,0.05)]"
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1C2] bg-[#FAF8F3] px-4 py-2.5 text-sm font-bold text-[#172118] transition-colors hover:bg-[#EFECE2] active:scale-[0.98] whitespace-nowrap cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 text-[#7e22ce]" aria-hidden="true" />
        Back to Home
      </button>

      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7e22ce] text-white">
          <Sprout className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#172118]">
            Farming Help &amp; Daily Support
          </h2>
          <p className="mt-0.5 text-sm sm:text-base text-[#4A584C]">
            Free farmer helpline and quick post-harvest checks you can do right on the farm.
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {/* Helpline Card */}
        <article className="rounded-xl border border-[#BFE2B7] bg-[#EFF8ED] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#14532D]">
              National Farmer Support Helpline (Free)
            </h3>
            <p className="mt-1 text-sm sm:text-base text-[#2F4A34]">
              Toll-Free:{' '}
              <strong className="font-mono text-[#14532D] tabular-nums">1800-180-1551</strong>{' '}
              (Available 6:00 AM to 10:00 PM daily)
            </p>
          </div>
          <a
            href="tel:18001801551"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#14532D] whitespace-nowrap"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Call Helpline
          </a>
        </article>

        {/* Daily Post-Harvest Tips */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <article className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-[#B45309] font-display font-bold text-base">
              <ThermometerSun className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h3>Quick Bite Test for Grain Dryness</h3>
            </div>
            <p className="mt-2 text-sm sm:text-base text-[#3A463B] leading-relaxed">
              Gently bite a single grain. If it breaks with a crisp{' '}
              <em className="font-semibold text-[#172118]">&ldquo;snap&rdquo;</em> sound, it is dry
              enough for safe storage. If it bends or feels soft, dry it for 1 more sunny day.
            </p>
          </article>

          <article className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-[#1d4ed8] font-display font-bold text-base">
              <Sprout className="h-5 w-5 shrink-0" aria-hidden="true" />
              <h3>Cool Before Bagging</h3>
            </div>
            <p className="mt-2 text-sm sm:text-base text-[#3A463B] leading-relaxed">
              Never fill warm sun-dried grain directly into plastic or airtight bags. Let it cool
              in the shade for 2 hours first to prevent condensation and mold.
            </p>
          </article>
        </div>

        {/* Common Post-Harvest Questions (Aligned with JSON-LD FAQPage) */}
        <div className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#7e22ce] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#172118]">
              Common Post-Harvest Questions
            </h3>
          </div>

          <div className="space-y-3 border-t border-[#ECE7DC] pt-3">
            <div>
              <h4 className="font-bold text-[#172118] text-sm sm:text-base">
                How long does wheat need to dry before safe storage?
              </h4>
              <p className="mt-1 text-sm text-[#4A584C] leading-relaxed">
                Wheat requires 2 to 3 sunny days of drying, turned every 2 to 3 hours, until grain
                moisture drops to 12% or lower.
              </p>
            </div>

            <div className="border-t border-[#ECE7DC] pt-3">
              <h4 className="font-bold text-[#172118] text-sm sm:text-base">
                How can farmers protect stored grains from insects, rats, and moisture?
              </h4>
              <p className="mt-1 text-sm text-[#4A584C] leading-relaxed">
                Keep grain bags raised on wooden pallets away from damp walls, dry grains
                thoroughly before bagging, use airtight hermetic storage bags or dried neem leaves
                against insects, and seal entry gaps with wire mesh against rats.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
