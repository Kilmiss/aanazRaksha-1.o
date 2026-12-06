import { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CloudSun,
  Eye,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Wallet,
  Wheat,
} from 'lucide-react';

const HERO_HARVEST_IMG = '/src/assets/images/hero_golden_harvest_1796453815200.jpg';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  onStayLoggedOut: () => void;
  authBusy: boolean;
  authError: string | null;
}

export function AuthGate({
  onSignIn,
  onStayLoggedOut,
  authBusy,
  authError,
}: AuthGateProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F4EC] text-[#172118] flex flex-col justify-between px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-5xl flex-1 items-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-[#DED7C7] bg-white shadow-[0_14px_40px_rgba(20,57,34,0.10)] lg:grid-cols-12 lg:items-stretch"
        >
          {/* Left Editorial Harvest Showcase */}
          <section
            aria-label="About HarvestGuard"
            className="relative flex flex-col justify-between overflow-hidden bg-[#143922] px-6 py-7 sm:px-9 sm:py-10 text-white lg:col-span-7"
          >
            {!heroImgFailed && (
              <img
                src={HERO_HARVEST_IMG}
                alt="Golden wheat harvest field at sunrise with grain bags stacked neatly on wooden pallets"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-br from-[#0A2213]/92 via-[#0F2F1B]/84 to-[#143922]/70" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 font-serif text-xl font-bold tracking-tight text-white">
                <Wheat className="h-5 w-5 text-[#FBBF24]" aria-hidden="true" />
                HarvestGuard
              </div>

              <h1 className="mt-6 font-serif text-3xl sm:text-4xl font-bold leading-[1.15] tracking-tight text-white">
                Protect every bag after harvest. Track every rupee earned.
              </h1>

              <p className="mt-3 max-w-lg text-sm sm:text-base leading-relaxed text-[#E3F1E7]">
                Your simple, daylight-clear farm companion for safe grain storage, live local
                weather alerts, nearby mandi prices, and timely payment records.
              </p>

              <ul className="mt-7 space-y-3.5 text-sm sm:text-[15px] text-[#F1F8F3]">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#FDE68A]">
                    <CloudSun className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <strong className="font-semibold text-white">Live village weather alerts</strong>{' '}
                    — get early rain and high-humidity warnings before drying grain.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#FDE68A]">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <strong className="font-semibold text-white">Nearest grain dealers &amp; mandis</strong>{' '}
                    — compare today&apos;s crop rates, view nearby dealers on the map, and book
                    storage or transport.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#FDE68A]">
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <strong className="font-semibold text-white">Personal payment ledger</strong>{' '}
                    — keep your UPI ID, online transactions, and pending billing notes safely synced
                    to your account.
                  </span>
                </li>
              </ul>
            </div>

            <div className="relative z-10 mt-8 border-t border-white/15 pt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[#D1FAE5]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Phone className="h-3.5 w-3.5 text-[#FDE68A]" aria-hidden="true" />
                Free Kisan Helpline: 1800-180-1551
              </span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span>Works smoothly on mobile &amp; desktop</span>
            </div>
          </section>

          {/* Right Farmer Sign-In Card */}
          <section
            aria-label="Farmer sign in"
            className="flex flex-col justify-between bg-white px-6 py-7 sm:px-9 sm:py-10 lg:col-span-5"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#166534]">
                Farmer Account Sign In
              </p>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#172118]">
                Welcome, Farmer
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A584C]">
                Sign in with your Google account to receive your daily farm greeting and access all
                your saved harvest records.
              </p>

              {/* Step Journey Preview */}
              <ol
                aria-label="Getting started steps"
                className="mt-6 space-y-2.5 rounded-2xl border border-[#ECE6D8] bg-[#FAF8F2] p-4 text-xs sm:text-sm"
              >
                <li className="flex items-center gap-3 font-semibold text-[#14532D]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#14532D] text-xs font-bold text-white tabular-nums">
                    1
                  </span>
                  <span>Sign in securely with Google</span>
                </li>
                <li className="flex items-center gap-3 text-[#4A584C]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#CFC7B5] bg-white text-xs font-bold text-[#4A584C] tabular-nums">
                    2
                  </span>
                  <span>See your personal farm greeting &amp; live weather</span>
                </li>
                <li className="flex items-center gap-3 text-[#4A584C]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#CFC7B5] bg-white text-xs font-bold text-[#4A584C] tabular-nums">
                    3
                  </span>
                  <span>Use storage, mandi map, transport &amp; ledger</span>
                </li>
              </ol>

              {/* Primary Google Sign-In CTA */}
              <div className="mt-6">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void onSignIn()}
                  className="flex min-h-[54px] w-full items-center justify-center gap-3 rounded-2xl bg-[#14532D] px-5 py-3.5 text-base font-bold text-white shadow-[0_6px_18px_rgba(20,83,45,0.22)] transition-all hover:bg-[#166534] active:scale-[0.99] disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] cursor-pointer"
                >
                  {authBusy ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                      <span>Signing you in...</span>
                    </>
                  ) : (
                    <>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white shadow-xs">
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          />
                        </svg>
                      </span>
                      <span>Continue with Google</span>
                    </>
                  )}
                </button>

                {authError && (
                  <div
                    role="alert"
                    className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-3.5 py-3 text-xs sm:text-sm font-medium text-[#991B1B]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{authError}</span>
                  </div>
                )}

                <div className="my-4 flex items-center gap-3" aria-hidden="true">
                  <div className="h-px flex-1 bg-[#E7E1D3]" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6D7A6F]">
                    or
                  </span>
                  <div className="h-px flex-1 bg-[#E7E1D3]" />
                </div>

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={onStayLoggedOut}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-[#CFC7B5] bg-[#FAF8F2] px-5 py-3 text-sm sm:text-base font-bold text-[#172118] transition-colors hover:border-[#166534] hover:bg-[#F3FAF1] active:scale-[0.99] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] cursor-pointer"
                >
                  <Eye className="h-4 w-4 text-[#166534]" aria-hidden="true" />
                  <span>Stay logged out</span>
                </button>
                <p className="mt-2 text-center text-xs leading-relaxed text-[#5A675C]">
                  Preview all features first. You can log in or create an account anytime to book,
                  lock rates, or save records.
                </p>
              </div>
            </div>

            <div className="mt-8 border-t border-[#ECE6D8] pt-4 flex items-start gap-2.5 text-xs leading-relaxed text-[#5A675C]">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]"
                aria-hidden="true"
              />
              <span>
                Your farm profile, payment ledger, bookings, and billing notes are stored privately
                under your own account and never shared with other users.
              </span>
            </div>
          </section>
        </motion.div>
      </div>

      <footer className="mx-auto mt-6 w-full max-w-5xl text-center text-xs text-[#5A675C]">
        HarvestGuard — Post-harvest storage, mandi prices, transport, and payment tracking for
        farmers.
      </footer>
    </div>
  );
}
