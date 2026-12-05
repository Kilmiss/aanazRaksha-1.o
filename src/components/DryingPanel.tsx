import { useState } from 'react';
import {
  ArrowLeft,
  CheckSquare,
  Clock,
  CloudRain,
  Droplets,
  Lightbulb,
  ShieldCheck,
  Square,
  Sun,
  Wind,
} from 'lucide-react';
import {
  DRYING_GUIDE,
  PROTECTION_STEPS,
  type DryingCropKey,
} from '../data/harvestData';
import type { LiveWeatherSnapshot } from '../services/weatherApi';

interface DryingPanelProps {
  defaultCrop?: DryingCropKey;
  checkedSteps: string[];
  onToggleStep: (stepId: string) => void;
  liveWeather?: LiveWeatherSnapshot | null;
  onBack: () => void;
}

const DRYING_CROPS: DryingCropKey[] = [
  'wheat',
  'paddy',
  'maize',
  'mustard',
  'soybean',
  'chickpea',
  'millet',
];

export function DryingPanel({
  defaultCrop = 'wheat',
  checkedSteps,
  onToggleStep,
  liveWeather,
  onBack,
}: DryingPanelProps) {
  const [selectedCrop, setSelectedCrop] = useState<DryingCropKey>(defaultCrop);

  const info = DRYING_GUIDE[selectedCrop];
  const checkedSet = new Set(checkedSteps);
  const completedCount = PROTECTION_STEPS.filter((step) => checkedSet.has(step.id)).length;

  return (
    <section
      aria-label="Crop Drying Time and Protection"
      className="rounded-2xl border border-[#E3DDD0] bg-white p-5 sm:p-7 shadow-[0_2px_12px_rgba(23,33,24,0.05)]"
    >
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1C2] bg-[#FAF8F3] px-4 py-2.5 text-sm font-bold text-[#172118] transition-colors hover:bg-[#EFECE2] active:scale-[0.98] whitespace-nowrap cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
        Back to Home
      </button>

      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0f766e] text-white">
          <Sun className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#172118]">
            Crop Drying Time &amp; Grain Protection
          </h2>
          <p className="mt-0.5 text-sm sm:text-base text-[#4A584C]">
            Select your grain to check exact sun-drying duration and safe storage moisture.
          </p>
        </div>
      </div>

      {/* Live Local Drying Conditions from Weather API */}
      {liveWeather && (
        <div className="mt-5 rounded-xl border border-[#B8E6EA] bg-[#E8FAFB] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[#112A2A]">
            <strong className="font-bold">Live Field Weather ({liveWeather.locationName}):</strong>{' '}
            <span className="font-mono font-semibold tabular-nums">
              {Math.round(liveWeather.temperatureC)}°C
            </span>{' '}
            · Humidity{' '}
            <span className="font-mono font-semibold tabular-nums">
              {liveWeather.humidityPct}%
            </span>{' '}
            · Wind{' '}
            <span className="font-mono font-semibold tabular-nums">
              {Math.round(liveWeather.windKmh)} km/h
            </span>{' '}
            · Rain Risk{' '}
            <span className="font-mono font-semibold tabular-nums">
              {liveWeather.rainProbabilityMaxPct}%
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f766e]">
            {liveWeather.rainProbabilityMaxPct >= 35 ? (
              <>
                <CloudRain className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                Keep tarpaulins ready
              </>
            ) : liveWeather.humidityPct >= 68 ? (
              <>
                <Wind className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
                Seal bags tightly
              </>
            ) : (
              <>
                <Sun className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
                Good drying conditions
              </>
            )}
          </span>
        </div>
      )}

      {/* Crop Buttons */}
      <div className="mt-5">
        <label htmlFor="dryCrop" className="block text-sm font-semibold text-[#172118] mb-2.5">
          Select Grain to Check Exact Drying Time
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Select grain">
          {DRYING_CROPS.map((cropKey) => {
            const active = selectedCrop === cropKey;
            return (
              <button
                key={cropKey}
                type="button"
                onClick={() => setSelectedCrop(cropKey)}
                aria-pressed={active}
                className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0f766e] text-white shadow-xs'
                    : 'border border-[#D8D1C2] bg-[#FAF8F3] text-[#172118] hover:border-[#0f766e]/50 hover:bg-[#E8FAFB]'
                }`}
              >
                {DRYING_GUIDE[cropKey].label}
              </button>
            );
          })}
        </div>

        <select
          id="dryCrop"
          value={selectedCrop}
          onChange={(e) => setSelectedCrop(e.target.value as DryingCropKey)}
          className="sr-only"
          aria-label="Select grain for drying guide"
        >
          {DRYING_CROPS.map((cropKey) => (
            <option key={cropKey} value={cropKey}>
              {DRYING_GUIDE[cropKey].label}
            </option>
          ))}
        </select>
      </div>

      {/* Drying Guide Readout */}
      <div className="mt-5 rounded-xl border border-[#BFE2B7] bg-[#EFF8ED] p-4 sm:p-5 space-y-3">
        <div className="flex items-start gap-3">
          <Clock className="h-5 w-5 text-[#15803d] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm sm:text-base text-[#172118]">
            <strong className="text-[#14532D]">Drying Time Needed:</strong>{' '}
            <span className="tabular-nums font-medium">{info.time}</span>
          </p>
        </div>

        <div className="flex items-start gap-3">
          <Droplets className="h-5 w-5 text-[#0f766e] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm sm:text-base text-[#172118]">
            <strong className="text-[#0f766e]">Safe Storage Moisture:</strong>{' '}
            <span className="font-mono font-bold tabular-nums">{info.moisture}</span>
          </p>
        </div>

        <div className="flex items-start gap-3 border-t border-[#CBE4C3] pt-3">
          <Lightbulb className="h-5 w-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm sm:text-base text-[#2F4A34]">
            <strong className="text-[#92400E]">Practical Tip:</strong> {info.tip}
          </p>
        </div>
      </div>

      {/* Protection Checklist (Synced to Firestore) */}
      <div className="mt-7">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#15803d] shrink-0" aria-hidden="true" />
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#172118]">
              Protect Against Insects, Rats &amp; Moisture
            </h3>
          </div>
          <span className="text-xs sm:text-sm font-semibold text-[#4A584C] tabular-nums">
            {completedCount} of {PROTECTION_STEPS.length} checked
          </span>
        </div>

        <ul className="space-y-2.5">
          {PROTECTION_STEPS.map((step) => {
            const isChecked = checkedSet.has(step.id);
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  aria-pressed={isChecked}
                  className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    isChecked
                      ? 'border-[#9CD491] bg-[#EFF8ED]'
                      : 'border-[#E5E0D4] bg-[#FCFBF8] hover:border-[#C5BEB0]'
                  }`}
                >
                  {isChecked ? (
                    <CheckSquare
                      className="h-5 w-5 text-[#15803d] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      className="h-5 w-5 text-[#8A948A] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-sm sm:text-base text-[#2D3A2E] leading-relaxed">
                    <strong className="text-[#172118]">{step.title}:</strong> {step.detail}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
