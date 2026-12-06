import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  Droplets,
  Eye,
  Loader2,
  LocateFixed,
  LogIn,
  MapPin,
  Mic,
  MicOff,
  RefreshCw,
  Search,
  Sun,
  Thermometer,
  Wheat,
  Wind,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  DEFAULT_PROFILES,
  DEFAULT_SALES,
  MANDI_CROP_LABELS,
  WEATHER_ALERTS,
  type FarmerProfile,
  type MandiCropKey,
  type OnlineTransaction,
  type PanelId,
  type ProfileNote,
  type ProfileNoteCategory,
} from './data/harvestData';
import {
  addNoteToDb,
  addSaleToDb,
  addTransactionToDb,
  cancelMandiLockInDb,
  cancelStorageBookingInDb,
  cancelTransportBookingInDb,
  createMandiLockInDb,
  createStorageBookingInDb,
  createTransportBookingInDb,
  deleteNoteFromDb,
  deleteSaleFromDb,
  deleteTransactionFromDb,
  editNoteInDb,
  ensureFarmerProfile,
  markSalePaidInDb,
  subscribeToFarmerDatabase,
  toggleNoteDoneInDb,
  updateFarmerProfileInDb,
  updateProtectionChecklistInDb,
  type CloudFarmerProfile,
  type CloudSaleRecord,
  type MandiLockRecord,
  type StorageBookingRecord,
  type TransportBookingRecord,
} from './services/harvestDb';
import {
  DEFAULT_WEATHER_LOCATION,
  fetchLiveWeather,
  geocodeLocation,
  type LiveWeatherSnapshot,
} from './services/weatherApi';
import { HomeView } from './components/HomeView';
import { StoragePanel } from './components/StoragePanel';
import { MandiPanel } from './components/MandiPanel';
import { TransportPanel } from './components/TransportPanel';
import { DryingPanel } from './components/DryingPanel';
import { HelpPanel } from './components/HelpPanel';
import { ProfilePanel, type ProfileTab } from './components/ProfilePanel';
import { AuthGate } from './components/AuthGate';
import { FarmerGreeting } from './components/FarmerGreeting';
import { SignInRequiredModal } from './components/SignInRequiredModal';
import { sanitizeImageSrc } from './utils/safeUrl';

const SALES_STORAGE_KEY = 'farmerSalesRecordsV2';
const PROFILES_STORAGE_KEY = 'harvestGuardProfiles';
const ACTIVE_PROFILE_STORAGE_KEY = 'harvestGuardActiveProfileId';
const CHECKLIST_STORAGE_KEY = 'harvestGuardProtectionSteps';
const STORAGE_BOOKINGS_KEY = 'harvestGuardStorageBookings';
const MANDI_LOCKS_KEY = 'harvestGuardMandiLocks';
const TRANSPORT_BOOKINGS_KEY = 'harvestGuardTransportBookings';
const LOCAL_CLOUD_AVATAR_PREFIX = 'harvestGuardLocalAvatar_';

const HERO_HARVEST_IMG = '/src/assets/images/hero_golden_harvest_1796453815200.jpg';
const DEFAULT_VOICE_PROMPT =
  'Tap and speak in English: "Storage", "Mandi prices", "Tractor", "Drying", "Payments", or "Profile"';

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function getProfileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // Ignore storage read errors
  }
  return fallback;
}

function saveJsonStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function formatForecastDay(dateStr: string, index: number): string {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  try {
    const parsed = new Date(`${dateStr}T12:00:00`);
    return parsed.toLocaleDateString('en-IN', { weekday: 'short' });
  } catch {
    return dateStr;
  }
}

const DEFAULT_CLOUD_SALES: CloudSaleRecord[] = DEFAULT_SALES.map((s) => ({
  id: `starter-sale-${s.id}`,
  crop: s.crop,
  buyer: s.buyer,
  amount: s.amount,
  status: s.status,
  createdAt: new Date().toISOString(),
}));

export default function App() {
  const [activePanel, setActivePanel] = useState<PanelId>('home');
  const [profileInitialTab, setProfileInitialTab] = useState<ProfileTab>('details');
  const [weatherIndex, setWeatherIndex] = useState<number>(0);
  const [weatherAlertOpen, setWeatherAlertOpen] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<string>(DEFAULT_VOICE_PROMPT);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // --- Firebase Auth & Onboarding Journey State ---
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(false);
  const [signInPromptFeature, setSignInPromptFeature] = useState<string | null>(null);
  const [forceNewAccountSetup, setForceNewAccountSetup] = useState<boolean>(false);
  const [hasEnteredApp, setHasEnteredApp] = useState<boolean>(false);
  const [isNewFarmer, setIsNewFarmer] = useState<boolean>(false);
  const [cloudProfileReady, setCloudProfileReady] = useState<boolean>(false);

  // --- Cloud Firestore Real-Time State ---
  const [cloudProfile, setCloudProfile] = useState<CloudFarmerProfile | null>(null);
  const [cloudSales, setCloudSales] = useState<CloudSaleRecord[]>([]);
  const [cloudTransactions, setCloudTransactions] = useState<OnlineTransaction[]>([]);
  const [cloudNotes, setCloudNotes] = useState<ProfileNote[]>([]);
  const [cloudStorageBookings, setCloudStorageBookings] = useState<StorageBookingRecord[]>([]);
  const [cloudMandiLocks, setCloudMandiLocks] = useState<MandiLockRecord[]>([]);
  const [cloudTransportBookings, setCloudTransportBookings] = useState<TransportBookingRecord[]>([]);
  const [localCloudAvatar, setLocalCloudAvatar] = useState<string | null>(null);

  // --- Guest / Local Fallback State (Used when signed out) ---
  const [guestProfiles, setGuestProfiles] = useState<FarmerProfile[]>(() => {
    const loaded = loadJsonStorage<FarmerProfile[]>(PROFILES_STORAGE_KEY, DEFAULT_PROFILES);
    return Array.isArray(loaded) && loaded.length > 0 ? loaded : DEFAULT_PROFILES;
  });

  const [activeGuestProfileId, setActiveGuestProfileId] = useState<string>(() => {
    try {
      return localStorage.getItem(ACTIVE_PROFILE_STORAGE_KEY) || DEFAULT_PROFILES[0].id;
    } catch {
      return DEFAULT_PROFILES[0].id;
    }
  });

  const [guestSales, setGuestSales] = useState<CloudSaleRecord[]>(() => {
    const loaded = loadJsonStorage<CloudSaleRecord[]>(SALES_STORAGE_KEY, DEFAULT_CLOUD_SALES);
    return Array.isArray(loaded) ? loaded : DEFAULT_CLOUD_SALES;
  });

  const [guestCheckedSteps, setGuestCheckedSteps] = useState<string[]>(() =>
    loadJsonStorage<string[]>(CHECKLIST_STORAGE_KEY, [])
  );
  const [guestStorageBookings, setGuestStorageBookings] = useState<StorageBookingRecord[]>(() =>
    loadJsonStorage<StorageBookingRecord[]>(STORAGE_BOOKINGS_KEY, [])
  );
  const [guestMandiLocks, setGuestMandiLocks] = useState<MandiLockRecord[]>(() =>
    loadJsonStorage<MandiLockRecord[]>(MANDI_LOCKS_KEY, [])
  );
  const [guestTransportBookings, setGuestTransportBookings] = useState<TransportBookingRecord[]>(
    () => loadJsonStorage<TransportBookingRecord[]>(TRANSPORT_BOOKINGS_KEY, [])
  );

  // --- Live Weather API State (Open-Meteo) ---
  const [liveWeather, setLiveWeather] = useState<LiveWeatherSnapshot | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherQuery, setWeatherQuery] = useState<string>('');
  const [weatherSearchError, setWeatherSearchError] = useState<string | null>(null);
  const manualWeatherPinRef = useRef<boolean>(false);

  // Persist guest states locally
  useEffect(() => saveJsonStorage(PROFILES_STORAGE_KEY, guestProfiles), [guestProfiles]);
  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_PROFILE_STORAGE_KEY, activeGuestProfileId);
    } catch {
      // Ignore
    }
  }, [activeGuestProfileId]);
  useEffect(() => saveJsonStorage(SALES_STORAGE_KEY, guestSales), [guestSales]);
  useEffect(() => saveJsonStorage(CHECKLIST_STORAGE_KEY, guestCheckedSteps), [guestCheckedSteps]);
  useEffect(
    () => saveJsonStorage(STORAGE_BOOKINGS_KEY, guestStorageBookings),
    [guestStorageBookings]
  );
  useEffect(() => saveJsonStorage(MANDI_LOCKS_KEY, guestMandiLocks), [guestMandiLocks]);
  useEffect(
    () => saveJsonStorage(TRANSPORT_BOOKINGS_KEY, guestTransportBookings),
    [guestTransportBookings]
  );

  // Cleanup timers & voice recognition
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const showNotice = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  }, []);

  // --- Auth Listener ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        setIsPreviewMode(false);
        setSignInPromptFeature(null);
      } else {
        setHasEnteredApp(false);
        setIsNewFarmer(false);
        setForceNewAccountSetup(false);
        setActivePanel('home');
        setWeatherAlertOpen(false);
      }
    });
    return unsubscribe;
  }, []);

  // --- Firestore Subscriptions (Strictly Gated on authReady && authUser) ---
  useEffect(() => {
    if (!authReady) return;

    if (!authUser) {
      setCloudProfileReady(false);
      setCloudProfile(null);
      setCloudSales([]);
      setCloudTransactions([]);
      setCloudNotes([]);
      setCloudStorageBookings([]);
      setCloudMandiLocks([]);
      setCloudTransportBookings([]);
      setLocalCloudAvatar(null);
      return;
    }

    // Load any custom local avatar saved for this signed-in user (kept out of Firestore to avoid base64 blobs)
    try {
      const savedAvatar = localStorage.getItem(`${LOCAL_CLOUD_AVATAR_PREFIX}${authUser.uid}`);
      setLocalCloudAvatar(savedAvatar || null);
    } catch {
      setLocalCloudAvatar(null);
    }

    let cancelled = false;
    let unsubDb: (() => void) | null = null;

    const initCloud = async () => {
      try {
        const { isNewFarmer: createdNow } = await ensureFarmerProfile(authUser.uid, {
          name: authUser.displayName,
          photoUrl: authUser.photoURL,
        });
        if (cancelled) return;
        setIsNewFarmer(createdNow);
        setCloudProfileReady(true);
        unsubDb = subscribeToFarmerDatabase(authUser.uid, {
          onProfile: setCloudProfile,
          onSales: setCloudSales,
          onTransactions: setCloudTransactions,
          onNotes: setCloudNotes,
          onStorageBookings: setCloudStorageBookings,
          onMandiLocks: setCloudMandiLocks,
          onTransportBookings: setCloudTransportBookings,
        });
      } catch (err) {
        console.error('Could not initialize farmer database:', err);
      }
    };

    void initCloud();

    return () => {
      cancelled = true;
      if (unsubDb) {
        unsubDb();
      }
    };
  }, [authReady, authUser]);

  const isAuthenticated = Boolean(authReady && authUser);

  // Unified active profile & data collections
  const activeGuestProfile = useMemo(() => {
    return (
      guestProfiles.find((p) => p.id === activeGuestProfileId) ??
      guestProfiles[0] ??
      DEFAULT_PROFILES[0]
    );
  }, [guestProfiles, activeGuestProfileId]);

  const activeProfile: FarmerProfile = useMemo(() => {
    if (isAuthenticated && authUser) {
      return {
        id: authUser.uid,
        name: cloudProfile?.name || authUser.displayName || 'Farmer',
        phone: cloudProfile?.phone || '',
        village: cloudProfile?.village ?? 'Karnal, Haryana',
        farmAcres: cloudProfile?.farmAcres || '',
        primaryCrop: cloudProfile?.primaryCrop || 'wheat',
        avatarDataUrl: sanitizeImageSrc(
          localCloudAvatar || cloudProfile?.photoUrl || authUser.photoURL
        ),
        paymentId: cloudProfile?.paymentId || '',
        bankLabel: cloudProfile?.bankLabel || '',
        transactions: cloudTransactions,
        notes: cloudNotes,
      };
    }
    return {
      ...activeGuestProfile,
      avatarDataUrl: sanitizeImageSrc(activeGuestProfile.avatarDataUrl),
    };
  }, [
    isAuthenticated,
    authUser,
    cloudProfile,
    localCloudAvatar,
    cloudTransactions,
    cloudNotes,
    activeGuestProfile,
  ]);

  const activeSales = isAuthenticated ? cloudSales : guestSales;
  const activeTransactions = isAuthenticated ? cloudTransactions : activeGuestProfile.transactions;
  const activeNotes = isAuthenticated ? cloudNotes : activeGuestProfile.notes;
  const activeCheckedSteps = isAuthenticated
    ? cloudProfile?.checkedProtectionSteps ?? []
    : guestCheckedSteps;
  const activeStorageBookings = isAuthenticated ? cloudStorageBookings : guestStorageBookings;
  const activeMandiLocks = isAuthenticated ? cloudMandiLocks : guestMandiLocks;
  const activeTransportBookings = isAuthenticated
    ? cloudTransportBookings
    : guestTransportBookings;

  // --- Live Weather Loading (Open-Meteo Geocoding + Forecast API) ---
  const loadWeatherForPlace = useCallback(
    async (placeQuery: string, isManualSearch = false) => {
      setWeatherLoading(true);
      setWeatherSearchError(null);
      try {
        const trimmed = placeQuery.trim();
        let target = trimmed ? await geocodeLocation(trimmed) : null;

        if (!target) {
          if (isManualSearch) {
            setWeatherSearchError(
              `Could not find "${trimmed}". Try a nearby district or town name.`
            );
            setWeatherLoading(false);
            return;
          }
          target = DEFAULT_WEATHER_LOCATION;
        }

        const label = target.region ? `${target.name}, ${target.region}` : target.name;
        const snapshot = await fetchLiveWeather(target.latitude, target.longitude, label);
        setLiveWeather(snapshot);
        setWeatherIndex(0);
        if (isManualSearch) {
          manualWeatherPinRef.current = true;
          showNotice(`Live weather updated for ${label}.`);
        }
      } catch {
        if (isManualSearch) {
          setWeatherSearchError('Could not reach live weather right now. Showing saved alerts.');
        }
      } finally {
        setWeatherLoading(false);
      }
    },
    [showNotice]
  );

  const loadWeatherByGps = useCallback(() => {
    if (!navigator.geolocation) {
      setWeatherSearchError('GPS location is not available on this browser.');
      return;
    }
    setWeatherLoading(true);
    setWeatherSearchError(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const snapshot = await fetchLiveWeather(
            position.coords.latitude,
            position.coords.longitude,
            'Your Farm GPS Location'
          );
          manualWeatherPinRef.current = true;
          setLiveWeather(snapshot);
          setWeatherIndex(0);
          showNotice('Live weather updated using your farm GPS location.');
        } catch {
          setWeatherSearchError('Could not load weather for your GPS location.');
        } finally {
          setWeatherLoading(false);
        }
      },
      () => {
        setWeatherLoading(false);
        setWeatherSearchError(
          'Location permission was blocked. Enter your village or district name below instead.'
        );
      },
      { timeout: 10000 }
    );
  }, [showNotice]);

  // Auto-load live weather when authenticated or previewing features
  useEffect(() => {
    if ((!isAuthenticated && !isPreviewMode) || manualWeatherPinRef.current) return;
    const villageTerm = activeProfile.village.trim() || DEFAULT_WEATHER_LOCATION.name;
    void loadWeatherForPlace(villageTerm, false);
  }, [isAuthenticated, isPreviewMode, activeProfile.village, loadWeatherForPlace]);

  // Helper to gate feature actions while logged out in Preview Mode
  const requireAuthForFeature = useCallback(
    (featureDescription: string): boolean => {
      if (authUser) return true;
      setAuthError(null);
      setSignInPromptFeature(featureDescription);
      return false;
    },
    [authUser]
  );

  const handleWeatherSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!requireAuthForFeature('check custom village or district weather')) return;
    if (!weatherQuery.trim()) return;
    void loadWeatherForPlace(weatherQuery.trim(), true);
  };

  const handleWeatherGpsClick = () => {
    if (!requireAuthForFeature('use your farm GPS location for weather alerts')) return;
    loadWeatherByGps();
  };

  // --- Auth Actions ---
  const handleSignIn = useCallback(async (mode: 'login' | 'create' = 'login') => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, googleProvider);
      setSignInPromptFeature(null);
      setIsPreviewMode(false);
      setHasEnteredApp(false);
      setForceNewAccountSetup(mode === 'create');
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(
          'Sign-in window was closed before finishing. Tap to log in or create an account whenever you are ready.'
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in window. Please allow pop-ups for this site and try again.'
        );
      } else {
        setAuthError('Could not complete Google sign-in right now. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleStayLoggedOut = useCallback(() => {
    setAuthError(null);
    setIsPreviewMode(true);
    setActivePanel('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setIsPreviewMode(false);
      setSignInPromptFeature(null);
      setForceNewAccountSetup(false);
      setHasEnteredApp(false);
      setActivePanel('home');
      setAuthError(null);
      setToastMessage(null);
    } catch {
      showNotice('Could not sign out right now. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  }, [showNotice]);

  // Ensure cloud user doc exists before subcollection writes
  const requireCloudReady = useCallback(async (user: User) => {
    if (!cloudProfileReady) {
      await ensureFarmerProfile(user.uid, {
        name: user.displayName,
        photoUrl: user.photoURL,
      });
      setCloudProfileReady(true);
    }
  }, [cloudProfileReady]);

  // --- Profile & Details Actions ---
  const handleSaveDetails = async (updates: {
    name: string;
    phone: string;
    village: string;
    farmAcres: string;
    primaryCrop: MandiCropKey;
    paymentId: string;
    bankLabel: string;
  }) => {
    if (!requireAuthForFeature('save your farmer profile and payment ID')) return;
    if (!authUser) return;
    await requireCloudReady(authUser);
    await updateFarmerProfileInDb(authUser.uid, {
      ...updates,
      photoUrl: cloudProfile?.photoUrl ?? authUser.photoURL ?? '',
    });
    manualWeatherPinRef.current = false;
    showNotice(`Saved ${updates.name}'s profile to your cloud account.`);
  };

  const handleSaveQuickProfile = async (updates: {
    name: string;
    village: string;
    primaryCrop: MandiCropKey;
  }) => {
    if (!authUser) return;
    await requireCloudReady(authUser);
    await updateFarmerProfileInDb(authUser.uid, {
      name: updates.name,
      phone: cloudProfile?.phone ?? '',
      village: updates.village,
      farmAcres: cloudProfile?.farmAcres ?? '',
      primaryCrop: updates.primaryCrop,
      photoUrl: cloudProfile?.photoUrl ?? authUser.photoURL ?? '',
      paymentId: cloudProfile?.paymentId ?? '',
      bankLabel: cloudProfile?.bankLabel ?? '',
    });
    manualWeatherPinRef.current = false;
    setIsNewFarmer(false);
    setForceNewAccountSetup(false);
    showNotice(`Welcome, ${updates.name}! Your farm details are saved.`);
  };

  const handleEnterApp = useCallback((targetPanel?: PanelId, profileTab?: ProfileTab) => {
    if (profileTab) {
      setProfileInitialTab(profileTab);
    }
    setActivePanel(targetPanel ?? 'home');
    setWeatherAlertOpen(false);
    setHasEnteredApp(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUploadPhoto = (dataUrl: string) => {
    if (!requireAuthForFeature('upload a profile photo')) return;
    if (!authUser) return;
    try {
      localStorage.setItem(`${LOCAL_CLOUD_AVATAR_PREFIX}${authUser.uid}`, dataUrl);
    } catch {
      // Ignore quota error
    }
    setLocalCloudAvatar(dataUrl);
    showNotice('Profile photo updated.');
  };

  const handleRemovePhoto = async () => {
    if (!requireAuthForFeature('update your profile photo')) return;
    if (!authUser) return;
    try {
      localStorage.removeItem(`${LOCAL_CLOUD_AVATAR_PREFIX}${authUser.uid}`);
    } catch {
      // Ignore
    }
    setLocalCloudAvatar(null);
    if (cloudProfile?.photoUrl) {
      await requireCloudReady(authUser);
      await updateFarmerProfileInDb(authUser.uid, {
        name: cloudProfile.name,
        phone: cloudProfile.phone,
        village: cloudProfile.village,
        farmAcres: cloudProfile.farmAcres,
        primaryCrop: cloudProfile.primaryCrop,
        photoUrl: '',
        paymentId: cloudProfile.paymentId,
        bankLabel: cloudProfile.bankLabel,
      });
    }
    showNotice('Profile photo removed.');
  };

  const handleSelectProfile = (profileId: string) => {
    if (!requireAuthForFeature('switch farmer profiles')) return;
    const target = guestProfiles.find((p) => p.id === profileId);
    if (!target) return;
    setActiveGuestProfileId(target.id);
    manualWeatherPinRef.current = false;
    showNotice(`Switched profile to ${target.name}.`);
  };

  const handleCreateProfile = (farmerName: string) => {
    if (!requireAuthForFeature('create a new farmer profile')) return;
    const created: FarmerProfile = {
      id: `farmer-${Date.now()}`,
      name: farmerName,
      phone: '',
      village: '',
      farmAcres: '',
      primaryCrop: 'wheat',
      avatarDataUrl: null,
      paymentId: '',
      bankLabel: '',
      transactions: [],
      notes: [],
    };
    setGuestProfiles((prev) => [...prev, created]);
    setActiveGuestProfileId(created.id);
    showNotice(`Created personalized profile for ${farmerName}.`);
  };

  // --- Payment Ledger (Sales) Actions ---
  const handleAddSale = async (record: {
    crop: string;
    buyer: string;
    amount: number;
    status: 'Pending' | 'Paid';
  }) => {
    if (!requireAuthForFeature('record a grain sale in your Payment Ledger')) return;
    if (!authUser) return;
    await requireCloudReady(authUser);
    await addSaleToDb(authUser.uid, record);
    showNotice(`Saved sale record for ${record.crop} to cloud database.`);
  };

  const handleMarkPaid = async (id: string) => {
    if (!requireAuthForFeature('mark a payment as received')) return;
    if (!authUser) return;
    await markSalePaidInDb(authUser.uid, id);
    showNotice('Payment marked as received and synced to your Online Transactions.');
  };

  const handleDeleteSale = async (id: string) => {
    if (!requireAuthForFeature('manage records in your Payment Ledger')) return;
    if (!authUser) return;
    await deleteSaleFromDb(authUser.uid, id);
    showNotice('Sale record removed from database.');
  };

  // --- Online Transactions Actions ---
  const handleAddTransaction = async (txn: Omit<OnlineTransaction, 'id' | 'source'>) => {
    if (!requireAuthForFeature('add an online transaction')) return;
    if (!authUser) return;
    await requireCloudReady(authUser);
    await addTransactionToDb(authUser.uid, txn);
    showNotice('Online transaction saved to your cloud history.');
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!requireAuthForFeature('manage your online transaction history')) return;
    if (!authUser) return;
    await deleteTransactionFromDb(authUser.uid, id);
    showNotice('Transaction removed from cloud history.');
  };

  // --- Notes (Pending Billing & Desired Things) Actions ---
  const handleAddNote = async (note: {
    category: ProfileNoteCategory;
    text: string;
    amount?: number;
    dueOrTarget?: string;
  }) => {
    if (!requireAuthForFeature('save pending billing and desired item notes')) return;
    if (!authUser) return;
    await requireCloudReady(authUser);
    await addNoteToDb(authUser.uid, note);
    showNotice(
      note.category === 'pending_billing'
        ? 'Pending billing note saved to cloud.'
        : 'Desired item saved to your cloud notes.'
    );
  };

  const handleToggleNoteDone = async (id: string, done: boolean) => {
    if (!requireAuthForFeature('update your billing notes')) return;
    if (!authUser) return;
    await toggleNoteDoneInDb(authUser.uid, id, done);
  };

  const handleEditNote = async (
    id: string,
    updates: { text: string; amount?: number; dueOrTarget?: string }
  ) => {
    if (!requireAuthForFeature('edit your billing notes')) return;
    if (!authUser) return;
    await editNoteInDb(authUser.uid, id, updates);
    showNotice('Note updated.');
  };

  const handleDeleteNote = async (id: string) => {
    if (!requireAuthForFeature('delete notes from your profile')) return;
    if (!authUser) return;
    await deleteNoteFromDb(authUser.uid, id);
    showNotice('Note deleted.');
  };

  // --- Protection Checklist Action ---
  const handleToggleProtectionStep = async (stepId: string) => {
    if (!requireAuthForFeature('save your grain protection checklist')) return;
    if (!authUser) return;
    const nextSteps = activeCheckedSteps.includes(stepId)
      ? activeCheckedSteps.filter((id) => id !== stepId)
      : [...activeCheckedSteps, stepId];
    await requireCloudReady(authUser);
    await updateProtectionChecklistInDb(authUser.uid, nextSteps);
  };

  // --- Storage Booking Actions ---
  const handleCreateStorageBooking = async (booking: {
    facilityId: string;
    facilityName: string;
    bagCount: number;
    weightKg: number;
    monthlyCost: number;
    confirmationText: string;
  }) => {
    if (!requireAuthForFeature('reserve safe grain storage')) return;
    if (!authUser) return;
    await requireCloudReady(authUser);
    await createStorageBookingInDb(authUser.uid, booking);
    showNotice(booking.confirmationText);
  };

  const handleCancelStorageBooking = async (bookingId: string) => {
    if (!requireAuthForFeature('manage your storage bookings')) return;
    if (!authUser) return;
    await cancelStorageBookingInDb(authUser.uid, bookingId);
    showNotice('Storage reservation cancelled.');
  };

  // --- Mandi Rate Lock Actions ---
  const handleCreateMandiLock = async (lock: {
    mandiId: string;
    mandiName: string;
    crop: MandiCropKey;
    pricePerQuintal: number;
    priceLabel: string;
    paymentTerm: string;
  }) => {
    if (!requireAuthForFeature("lock today's mandi rate")) return;
    if (!authUser) return;
    await requireCloudReady(authUser);
    await createMandiLockInDb(authUser.uid, lock);
    showNotice(
      `Today's rate locked at ${lock.mandiName} (${lock.priceLabel})! Show your confirmation at the mandi gate.`
    );
  };

  const handleCancelMandiLock = async (lockId: string) => {
    if (!requireAuthForFeature('manage your mandi rate locks')) return;
    if (!authUser) return;
    await cancelMandiLockInDb(authUser.uid, lockId);
    showNotice('Mandi rate lock released.');
  };

  // --- Transport Booking Actions ---
  const handleCreateTransportBooking = async (booking: {
    vehicleId: string;
    vehicleName: string;
    distanceKm: number;
    ratePerKm: number;
    estimatedCost: number;
  }) => {
    if (!requireAuthForFeature('book a tractor or truck')) return;
    if (!authUser) return;
    await requireCloudReady(authUser);
    await createTransportBookingInDb(authUser.uid, booking);
    showNotice(
      `${booking.vehicleName} booked for ${booking.distanceKm} km (Est. ₹${booking.estimatedCost.toLocaleString(
        'en-IN'
      )}). Driver will call you in 10 minutes.`
    );
  };

  const handleCancelTransportBooking = async (bookingId: string) => {
    if (!requireAuthForFeature('manage your transport bookings')) return;
    if (!authUser) return;
    await cancelTransportBookingInDb(authUser.uid, bookingId);
    showNotice('Transport booking cancelled.');
  };

  // --- Navigation & Voice ---
  const voiceSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const openProfileWithTab = useCallback((tab: ProfileTab) => {
    setProfileInitialTab(tab);
    setActivePanel('profile');
    setWeatherAlertOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openPanel = useCallback(
    (panel: PanelId) => {
      if (panel === 'payments') {
        openProfileWithTab('ledger');
        return;
      }
      if (panel === 'profile') {
        openProfileWithTab('details');
        return;
      }
      setActivePanel(panel);
      setWeatherAlertOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [openProfileWithTab]
  );

  const goHome = useCallback(() => {
    setActivePanel('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeWeatherAlerts =
    liveWeather && liveWeather.alerts.length > 0 ? liveWeather.alerts : WEATHER_ALERTS;
  const safeWeatherIdx = weatherIndex % activeWeatherAlerts.length;
  const currentAlert = activeWeatherAlerts[safeWeatherIdx];

  const cycleWeather = () => {
    setWeatherIndex((prev) => (prev + 1) % activeWeatherAlerts.length);
  };

  const startVoice = () => {
    if (!requireAuthForFeature('use the voice assistant')) return;
    const SpeechRec = getSpeechRecognitionCtor();
    if (!SpeechRec) {
      setVoiceStatus(
        'Voice is not supported on this browser — please tap any big card below.'
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setVoiceStatus(DEFAULT_VOICE_PROMPT);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    setIsListening(true);
    setVoiceStatus('Listening... Speak clearly in English.');

    rec.onresult = (event) => {
      const spokenText = event.results[0]?.[0]?.transcript?.toLowerCase().trim() ?? '';
      setIsListening(false);
      setVoiceStatus(`Heard: "${spokenText}"`);

      if (spokenText.includes('home') || spokenText.includes('back')) {
        goHome();
      } else if (
        spokenText.includes('pay') ||
        spokenText.includes('sold') ||
        spokenText.includes('ledger')
      ) {
        openProfileWithTab('ledger');
      } else if (spokenText.includes('transaction') || spokenText.includes('upi')) {
        openProfileWithTab('transactions');
      } else if (spokenText.includes('note') || spokenText.includes('bill')) {
        openProfileWithTab('notes');
      } else if (
        spokenText.includes('profile') ||
        spokenText.includes('account') ||
        spokenText.includes('photo')
      ) {
        openProfileWithTab('details');
      } else if (
        spokenText.includes('stor') ||
        spokenText.includes('warehouse') ||
        spokenText.includes('safe')
      ) {
        openPanel('storage');
      } else if (
        spokenText.includes('sell') ||
        spokenText.includes('mandi') ||
        spokenText.includes('price') ||
        spokenText.includes('market') ||
        spokenText.includes('dealer') ||
        spokenText.includes('map')
      ) {
        openPanel('mandi');
      } else if (
        spokenText.includes('tract') ||
        spokenText.includes('truck') ||
        spokenText.includes('transport')
      ) {
        openPanel('transport');
      } else if (
        spokenText.includes('dry') ||
        spokenText.includes('rat') ||
        spokenText.includes('insect') ||
        spokenText.includes('moisture')
      ) {
        openPanel('drying');
      } else if (spokenText.includes('weather') || spokenText.includes('rain')) {
        setActivePanel('home');
        setWeatherAlertOpen(true);
      } else {
        openPanel('help');
      }
    };

    rec.onerror = () => {
      setIsListening(false);
      setVoiceStatus('Could not hear clearly. Please try again or tap a card.');
    };

    rec.onend = () => {
      setIsListening(false);
    };

    try {
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceStatus('Could not start microphone. Please allow mic permission or tap a card.');
    }
  };

  const pendingSales = activeSales.filter((s) => s.status === 'Pending');
  const pendingTotal = pendingSales.reduce((sum, s) => sum + s.amount, 0);
  const activeBookingsCount =
    activeStorageBookings.filter((b) => b.status !== 'Cancelled').length +
    activeMandiLocks.filter((l) => l.status !== 'Cancelled').length +
    activeTransportBookings.filter((t) => t.status !== 'Cancelled').length;
  const firstName = activeProfile.name.trim().split(/\s+/)[0] || 'Profile';

  const quotaBanner = mapsQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  // Stage 0: Checking Firebase Auth session before showing Sign-In or Greeting
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F4EC] text-[#172118] flex flex-col">
        {quotaBanner}
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="inline-flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-[#14532D]">
            <Wheat className="h-6 w-6 text-[#B45309]" aria-hidden="true" />
            HarvestGuard
          </div>
          <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#4A584C]">
            <Loader2 className="h-4 w-4 animate-spin text-[#166534]" aria-hidden="true" />
            <span>Preparing your farm workspace...</span>
          </div>
        </div>
      </div>
    );
  }

  // Stage 1: Farmer opens app -> Sign-In / Authentication Screen (unless Preview Mode selected)
  if (!authUser && !isPreviewMode) {
    return (
      <>
        {quotaBanner}
        <AuthGate
          onSignIn={() => handleSignIn('login')}
          onStayLoggedOut={handleStayLoggedOut}
          authBusy={authBusy}
          authError={authError}
        />
      </>
    );
  }

  // Stage 2: Authenticated Farmer -> Dedicated Personalized Greeting Screen
  if (authUser && !hasEnteredApp) {
    return (
      <>
        {quotaBanner}
        <FarmerGreeting
          profile={activeProfile}
          userEmail={authUser.email}
          isNewFarmer={isNewFarmer || forceNewAccountSetup}
          liveWeather={liveWeather}
          weatherLoading={weatherLoading}
          pendingPaymentsCount={pendingSales.length}
          pendingPaymentsTotal={pendingTotal}
          activeBookingsCount={activeBookingsCount}
          authBusy={authBusy}
          onSaveQuickProfile={handleSaveQuickProfile}
          onEnterApp={handleEnterApp}
          onSignOut={handleSignOut}
        />
      </>
    );
  }

  // Stage 3: Farmer enjoys all features of HarvestGuard
  return (
    <div className="min-h-screen bg-[#F6F4EC] text-[#172118] flex flex-col">
      {quotaBanner}
      {/* Clean 3-Zone Top Navigation Bar with Personalized Profile Trigger */}
      <header className="border-b border-[#E3DDD0] bg-[#FAF8F2]/95 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 sm:gap-6 px-4 sm:px-6 py-3">
          <button
            type="button"
            onClick={goHome}
            className="inline-flex items-center gap-2 font-serif text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wheat className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
            HarvestGuard
          </button>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#4A584C]"
          >
            <button
              type="button"
              onClick={() => openPanel('storage')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activePanel === 'storage'
                  ? 'text-[#14532D] underline underline-offset-4 decoration-2'
                  : 'hover:text-[#14532D]'
              }`}
            >
              Storage
            </button>
            <button
              type="button"
              onClick={() => openPanel('mandi')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activePanel === 'mandi'
                  ? 'text-[#14532D] underline underline-offset-4 decoration-2'
                  : 'hover:text-[#14532D]'
              }`}
            >
              Mandi Prices
            </button>
            <button
              type="button"
              onClick={() => openPanel('transport')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activePanel === 'transport'
                  ? 'text-[#14532D] underline underline-offset-4 decoration-2'
                  : 'hover:text-[#14532D]'
              }`}
            >
              Transport
            </button>
            <button
              type="button"
              onClick={() => openPanel('drying')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activePanel === 'drying'
                  ? 'text-[#14532D] underline underline-offset-4 decoration-2'
                  : 'hover:text-[#14532D]'
              }`}
            >
              Drying &amp; Care
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => openProfileWithTab('details')}
                aria-label="Open farmer profile menu"
                className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePanel === 'profile'
                    ? 'bg-[#14532D] text-white'
                    : 'border border-[#D5CFC0] bg-white text-[#172118] hover:border-[#166534] hover:bg-[#F3FAF1]'
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#166534] text-xs font-bold text-white">
                  {activeProfile.avatarDataUrl ? (
                    <img
                      src={activeProfile.avatarDataUrl}
                      alt={`${activeProfile.name} avatar`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{getProfileInitials(activeProfile.name)}</span>
                  )}
                </span>
                <span className="max-w-[110px] truncate">{firstName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setSignInPromptFeature('book storage, lock mandi rates, and save your records');
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-bold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Preview Mode Notice Bar (Shown only when browsing logged out) */}
      {!isAuthenticated && isPreviewMode && (
        <div className="border-b border-[#EEDB92] bg-[#FEF9E1] px-4 py-2.5 text-[#5C3D06]">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <Eye className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
              <span>
                Preview mode — explore all features freely. Log in or create an account to book,
                lock rates, or save records.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setSignInPromptFeature('access your full HarvestGuard farmer account');
              }}
              className="font-bold text-[#14532D] underline underline-offset-2 hover:text-[#166534] whitespace-nowrap cursor-pointer"
            >
              Log in / Create account
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-5 sm:py-7">
        <main className="space-y-5">
          {/* Personalized Golden Harvest Welcome Hero with Live Weather Alert Icon on Header */}
          {activePanel === 'home' && (
            <section
              aria-label="Farmer welcome banner"
              className="relative overflow-hidden rounded-3xl border border-[#D8D1C2] bg-[#143922] shadow-[0_8px_28px_rgba(20,57,34,0.12)]"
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
              <div className="absolute inset-0 bg-gradient-to-r from-[#0B2314]/92 via-[#0E2B19]/78 to-[#0E2B19]/40" />

              <div className="relative z-10 flex flex-col justify-between px-5 py-6 sm:px-8 sm:py-8 min-h-[196px] sm:min-h-[224px]">
                {/* Top Header Row: Greeting + Major Weather Alert Icon Button */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 sm:gap-4 max-w-2xl">
                    {isAuthenticated && activeProfile.avatarDataUrl && (
                      <button
                        type="button"
                        onClick={() => openProfileWithTab('details')}
                        aria-label="Edit your profile"
                        className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-full border-2 border-[#FDE68A] shadow-md cursor-pointer"
                      >
                        <img
                          src={activeProfile.avatarDataUrl}
                          alt={activeProfile.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    )}
                    <div>
                      <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
                        {isAuthenticated && activeProfile.name.trim()
                          ? `Hello, ${activeProfile.name.trim()}!`
                          : 'Hello Farmer!'}
                      </h1>
                      <p className="mt-1.5 text-sm sm:text-lg font-medium text-[#E5F2E8]">
                        {isAuthenticated
                          ? "What would you like to do today? Protect your harvest, compare today's mandi rates, and track every rupee earned."
                          : "Preview HarvestGuard's tools below — safe storage, live mandi prices, nearest dealer map, transport, and drying guides."}
                      </p>
                      {isAuthenticated && (activeProfile.village || activeProfile.farmAcres) && (
                        <p className="mt-2 text-xs sm:text-sm font-medium text-[#BBF7D0]">
                          {[
                            activeProfile.village,
                            activeProfile.farmAcres ? `${activeProfile.farmAcres} Acres` : '',
                            `Main Crop: ${MANDI_CROP_LABELS[activeProfile.primaryCrop]}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Live Major Weather Alert Icon Trigger on Hello Farmer Header */}
                  <button
                    type="button"
                    onClick={() => setWeatherAlertOpen((open) => !open)}
                    aria-expanded={weatherAlertOpen}
                    aria-label="View live major weather alert"
                    title="View live major weather alert"
                    className={`relative flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl border transition-all active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 cursor-pointer shadow-md ${
                      weatherAlertOpen
                        ? 'border-[#FDE68A] bg-[#F59E0B] text-[#1C1917]'
                        : 'border-[#FCD34D]/80 bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]'
                    }`}
                  >
                    {currentAlert.type === 'rain' && (
                      <CloudRain
                        className="h-6 w-6 sm:h-7 sm:w-7"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    )}
                    {currentAlert.type === 'humidity' && (
                      <Wind
                        className="h-6 w-6 sm:h-7 sm:w-7"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    )}
                    {currentAlert.type === 'sunny' && (
                      <Sun
                        className="h-6 w-6 sm:h-7 sm:w-7"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    )}
                    {currentAlert.severity === 'major' && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#B91C1C] text-white shadow-sm"
                      >
                        <AlertTriangle className="h-3 w-3" strokeWidth={2.6} />
                      </span>
                    )}
                  </button>
                </div>

                {/* Expandable Live Major Weather Alert Card when Weather Icon is Tapped */}
                {weatherAlertOpen && (
                  <div
                    role="region"
                    aria-label="Live major weather alert details"
                    className="mt-4 rounded-2xl border border-[#F59E0B] bg-[#FFFBEB] p-4 sm:p-5 text-[#172118] shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B45309]">
                          {currentAlert.severity === 'major' ? (
                            <AlertTriangle className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
                          ) : (
                            <Sun className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
                          )}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-sm sm:text-base font-bold text-[#92400E]">
                              {currentAlert.label}
                            </span>
                            {liveWeather && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B5A38]">
                                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                                {liveWeather.locationName}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm leading-relaxed text-[#2C2416]">
                            {currentAlert.message}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setWeatherAlertOpen(false)}
                        aria-label="Close weather alert"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#78350F] hover:bg-[#FEF3C7] cursor-pointer"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Live Conditions + 3-Day Forecast from Open-Meteo */}
                    {liveWeather && (
                      <div className="mt-3.5 rounded-xl border border-[#F3DC9B] bg-white/85 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold text-[#172118]">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Thermometer className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                              {Math.round(liveWeather.temperatureC)}°C
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Droplets className="h-4 w-4 text-[#1d4ed8]" aria-hidden="true" />
                              {liveWeather.humidityPct}% Humidity
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Wind className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
                              {Math.round(liveWeather.windKmh)} km/h
                            </span>
                          </div>
                          <span className="text-xs font-medium text-[#6B5A38]">
                            Updated {liveWeather.updatedAtLabel}
                          </span>
                        </div>

                        {liveWeather.dailyForecast.length > 0 && (
                          <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[#F5E6BA] pt-2.5">
                            {liveWeather.dailyForecast.map((day, idx) => (
                              <div
                                key={day.date}
                                className="rounded-lg bg-[#FFFBEB] px-2.5 py-1.5 text-center"
                              >
                                <div className="text-xs font-bold text-[#78350F]">
                                  {formatForecastDay(day.date, idx)}
                                </div>
                                <div className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-[#172118] tabular-nums">
                                  {day.maxTempC}°C
                                </div>
                                <div className="text-[11px] font-semibold text-[#1d4ed8] tabular-nums">
                                  {day.rainProbPct}% rain
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Village Lookup + GPS + Alert Cycling */}
                    <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-[#F3DC9B] pt-3">
                      <form
                        onSubmit={handleWeatherSearchSubmit}
                        className="flex flex-1 items-center gap-2"
                      >
                        <input
                          type="text"
                          value={weatherQuery}
                          onChange={(e) => setWeatherQuery(e.target.value)}
                          placeholder="Check another town or district..."
                          aria-label="Search village or district weather"
                          className="h-10 min-w-0 flex-1 rounded-xl border border-[#DFB968] bg-white px-3 text-xs sm:text-sm text-[#172118] placeholder:text-[#8A7A58]"
                        />
                        <button
                          type="submit"
                          disabled={weatherLoading}
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#92400E] px-3 text-xs sm:text-sm font-bold text-white hover:bg-[#78350F] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                        >
                          {weatherLoading ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Search className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Check
                        </button>
                        <button
                          type="button"
                          disabled={weatherLoading}
                          onClick={handleWeatherGpsClick}
                          title="Use my current GPS location"
                          aria-label="Use my current GPS location"
                          className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#DFB968] bg-white px-2.5 text-xs font-bold text-[#78350F] hover:bg-[#FEF3C7] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                        >
                          <LocateFixed className="h-4 w-4" aria-hidden="true" />
                          GPS
                        </button>
                      </form>

                      <button
                        type="button"
                        onClick={cycleWeather}
                        className="min-h-[40px] rounded-xl border border-[#DFB968] bg-white px-3.5 py-1.5 text-xs sm:text-sm font-bold text-[#78350F] hover:bg-[#FEF3C7] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Next Alert ({safeWeatherIdx + 1}/{activeWeatherAlerts.length})
                      </button>
                    </div>

                    {weatherSearchError && (
                      <p role="alert" className="mt-2 text-xs font-semibold text-[#B91C1C]">
                        {weatherSearchError}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-semibold text-[#FDE68A] tabular-nums">
                  {liveWeather ? (
                    <span>
                      {liveWeather.locationName.split(',')[0]}:{' '}
                      {Math.round(liveWeather.temperatureC)}°C · {liveWeather.humidityPct}% Humidity
                    </span>
                  ) : (
                    <span>Top Wheat Rate: ₹2,520 / Quintal</span>
                  )}
                  <span aria-hidden="true" className="text-white/45">
                    ·
                  </span>
                  <span>1,250 kg Storage from ₹250 / mo</span>
                  <span aria-hidden="true" className="text-white/45">
                    ·
                  </span>
                  <span>Free Helpline: 1800-180-1551</span>
                </div>
              </div>
            </section>
          )}

          {/* Voice Assistant Bar (At Top Directly Below Header) */}
          <button
            type="button"
            onClick={startVoice}
            aria-live="polite"
            className={`flex w-full items-center gap-4 rounded-2xl border p-4 sm:p-5 text-left transition-all duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 cursor-pointer min-h-[80px] shadow-[0_4px_16px_rgba(20,83,45,0.14)] ${
              isListening
                ? 'border-[#34D399] bg-[#0F3F22] text-white'
                : 'border-[#166534] bg-[#14532D] text-white hover:bg-[#166534]'
            }`}
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-sm transition-colors ${
                isListening
                  ? 'bg-[#34D399] text-[#052E16]'
                  : 'bg-[#F59E0B] text-[#1C1917]'
              }`}
            >
              {voiceSupported ? (
                <Mic className="h-6 w-6" strokeWidth={2.4} aria-hidden="true" />
              ) : (
                <MicOff className="h-6 w-6 text-[#1C1917]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                {isListening ? 'Listening now... speak clearly' : 'Speak instead of typing'}
              </div>
              <div className="mt-0.5 text-sm text-[#D1FAE5] leading-snug">{voiceStatus}</div>
            </div>
          </button>

          {/* Active Screen */}
          {activePanel === 'home' && (
            <HomeView
              onOpenPanel={openPanel}
              pendingPaymentsTotal={pendingTotal}
              pendingPaymentsCount={pendingSales.length}
            />
          )}

          {activePanel === 'storage' && (
            <StoragePanel
              bookings={activeStorageBookings}
              onCreateBooking={handleCreateStorageBooking}
              onCancelBooking={handleCancelStorageBooking}
              onBack={goHome}
            />
          )}

          {activePanel === 'mandi' && (
            <MandiPanel
              defaultCrop={activeProfile.primaryCrop}
              farmerVillage={activeProfile.village}
              initialMapCenter={
                liveWeather
                  ? { lat: liveWeather.latitude, lng: liveWeather.longitude }
                  : undefined
              }
              locks={activeMandiLocks}
              onCreateLock={handleCreateMandiLock}
              onCancelLock={handleCancelMandiLock}
              onNotify={showNotice}
              onBack={goHome}
            />
          )}

          {activePanel === 'transport' && (
            <TransportPanel
              bookings={activeTransportBookings}
              onCreateBooking={handleCreateTransportBooking}
              onCancelBooking={handleCancelTransportBooking}
              onBack={goHome}
            />
          )}

          {activePanel === 'drying' && (
            <DryingPanel
              defaultCrop={activeProfile.primaryCrop}
              checkedSteps={activeCheckedSteps}
              onToggleStep={(stepId) => void handleToggleProtectionStep(stepId)}
              liveWeather={liveWeather}
              onBack={goHome}
            />
          )}

          {activePanel === 'help' && <HelpPanel onBack={goHome} />}

          {activePanel === 'profile' && (
            <ProfilePanel
              isAuthenticated={isAuthenticated}
              userEmail={authUser?.email}
              authBusy={authBusy}
              onSignIn={() => {
                setAuthError(null);
                setSignInPromptFeature('sync your farmer profile, payment ledger, and notes');
              }}
              onSignOut={handleSignOut}
              profiles={guestProfiles}
              activeProfile={activeProfile}
              sales={activeSales}
              transactions={activeTransactions}
              notes={activeNotes}
              initialTab={profileInitialTab}
              onSaveDetails={handleSaveDetails}
              onUploadPhoto={handleUploadPhoto}
              onRemovePhoto={() => void handleRemovePhoto()}
              onAddSale={handleAddSale}
              onMarkPaid={handleMarkPaid}
              onDeleteSale={handleDeleteSale}
              onAddTransaction={handleAddTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onAddNote={handleAddNote}
              onToggleNoteDone={handleToggleNoteDone}
              onEditNote={handleEditNote}
              onDeleteNote={handleDeleteNote}
              onSelectProfile={handleSelectProfile}
              onCreateProfile={handleCreateProfile}
              onBack={goHome}
              onNotify={showNotice}
            />
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="mx-auto w-full max-w-5xl px-4 sm:px-6 pb-8 pt-4">
        <div className="border-t border-[#E3DDD0] pt-4 text-sm text-[#5A675C] leading-relaxed">
          <p>
            <strong className="text-[#172118]">HarvestGuard</strong> — Simple post-harvest guide
            for safe grain storage, pest and moisture protection, crop drying times, nearby mandi
            prices, affordable transport, and timely payment tracking.
          </p>
        </div>
      </footer>

      {/* Sign-In / Create Account Popup Modal (Triggered when using a feature in Preview Mode) */}
      {signInPromptFeature && !isAuthenticated && (
        <SignInRequiredModal
          featureLabel={signInPromptFeature}
          authBusy={authBusy}
          authError={authError}
          onLoginAccount={() => handleSignIn('login')}
          onCreateAccount={() => handleSignIn('create')}
          onClose={() => {
            setSignInPromptFeature(null);
            setAuthError(null);
          }}
        />
      )}

      {/* Accessible Inline Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl border border-[#166534] bg-[#14532D] px-4 py-3.5 text-sm font-semibold text-white shadow-xl"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#86EFAC]" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#D1FAE5] hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
