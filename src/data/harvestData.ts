export type PanelId =
  | 'home'
  | 'storage'
  | 'mandi'
  | 'transport'
  | 'drying'
  | 'payments'
  | 'help'
  | 'profile';

export interface WeatherAlert {
  id: string;
  type: 'sunny' | 'rain' | 'humidity';
  severity: 'major' | 'advisory';
  label: string;
  message: string;
}

export interface StorageFacility {
  id: string;
  name: string;
  rateLabel: string;
  ratePerBag: number;
  memberRate?: boolean;
  distance: string;
  features: string[];
  actionLabel: string;
  confirmationText: string;
}

export type MandiCropKey = 'wheat' | 'paddy' | 'mustard' | 'maize' | 'chickpea';

export interface MandiEntry {
  id: string;
  name: string;
  distance: string;
  pricePerQuintal: number;
  priceLabel: string;
  note: string;
  paymentTerm: string;
}

export interface VehicleOption {
  id: string;
  name: string;
  capacity: string;
  ratePerKm: number;
  highlight?: string;
}

export type DryingCropKey =
  | 'wheat'
  | 'paddy'
  | 'maize'
  | 'mustard'
  | 'soybean'
  | 'chickpea'
  | 'millet';

export interface DryingGuideEntry {
  label: string;
  time: string;
  moisture: string;
  tip: string;
}

export interface ProtectionStep {
  id: string;
  title: string;
  detail: string;
}

export interface SaleRecord {
  id: number;
  crop: string;
  buyer: string;
  amount: number;
  status: 'Paid' | 'Pending';
  createdAt?: string;
}

export const WEATHER_ALERTS: WeatherAlert[] = [
  {
    id: 'rain',
    type: 'rain',
    severity: 'major',
    label: 'Major Rain Warning',
    message:
      'Clouds and light showers expected tomorrow afternoon. Move drying grains under shelter and seal warehouse doors before evening.',
  },
  {
    id: 'humidity',
    type: 'humidity',
    severity: 'major',
    label: 'Major Humidity Alert (78%)',
    message:
      'High moisture in the air today. Keep sealed storage bags closed so outside dampness does not spoil dry grains.',
  },
  {
    id: 'sunny',
    type: 'sunny',
    severity: 'advisory',
    label: 'Sunny Drying Window (32°C)',
    message:
      'Clear sunny day today — ideal for drying harvested grains! Light rain expected in 2 days; cover open crops before evening.',
  },
];

export const STORAGE_FACILITIES: StorageFacility[] = [
  {
    id: 'village-coop',
    name: 'Village Cooperative Warehouse',
    rateLabel: '₹12 / bag / month',
    ratePerBag: 12,
    distance: '3.5 km',
    features: ['Elevated rat-proof floor', 'Free moisture check'],
    actionLabel: 'Reserve Space',
    confirmationText: 'Storage space request sent! Manager will call you shortly.',
  },
  {
    id: 'safeharvest-rural',
    name: 'SafeHarvest Rural Warehousing',
    rateLabel: '₹16 / bag / month',
    ratePerBag: 16,
    distance: '8 km',
    features: ['Hermetic airtight bags available', 'Warehouse loan receipt option'],
    actionLabel: 'Reserve Space',
    confirmationText: 'Space booked! Confirmation sent to your phone.',
  },
  {
    id: 'fpo-silo',
    name: 'Farmer Producer Shared Silo',
    rateLabel: '₹10 / bag (Members)',
    ratePerBag: 10,
    memberRate: true,
    distance: '5 km',
    features: ['Temperature controlled', 'Zero insect spoilage'],
    actionLabel: 'Book Shared Space',
    confirmationText: 'Connected to Farmer Producer Coordinator!',
  },
];

export const MANDI_CROP_LABELS: Record<MandiCropKey, string> = {
  wheat: 'Wheat',
  paddy: 'Paddy / Rice',
  mustard: 'Mustard',
  maize: 'Maize',
  chickpea: 'Chickpea',
};

export const MANDI_DATA: Record<MandiCropKey, MandiEntry[]> = {
  wheat: [
    {
      id: 'wheat-central',
      name: 'Central Agricultural Mandi',
      distance: '10 km',
      pricePerQuintal: 2480,
      priceLabel: '₹2,480 / Quintal',
      note: 'Above Support Price',
      paymentTerm: '24-Hour Bank Transfer',
    },
    {
      id: 'wheat-fpo',
      name: 'Farmer Producer Direct Hub',
      distance: '6 km',
      pricePerQuintal: 2520,
      priceLabel: '₹2,520 / Quintal',
      note: 'Best Rate Today',
      paymentTerm: 'Instant Direct Payment',
    },
  ],
  paddy: [
    {
      id: 'paddy-district',
      name: 'District Grain Mandi',
      distance: '14 km',
      pricePerQuintal: 2340,
      priceLabel: '₹2,340 / Quintal',
      note: 'Standard Rate',
      paymentTerm: '48-Hour Bank Transfer',
    },
    {
      id: 'paddy-mill',
      name: 'Regional Rice Mill Gate',
      distance: '9 km',
      pricePerQuintal: 2410,
      priceLabel: '₹2,410 / Quintal',
      note: '₹70 Bonus for Clean Grain',
      paymentTerm: 'Same-Day Payment',
    },
  ],
  mustard: [
    {
      id: 'mustard-oilseed',
      name: 'Oilseed Mandi Yard',
      distance: '12 km',
      pricePerQuintal: 5950,
      priceLabel: '₹5,950 / Quintal',
      note: 'Strong Market Demand',
      paymentTerm: '24-Hour Bank Transfer',
    },
  ],
  maize: [
    {
      id: 'maize-feed',
      name: 'Feed Processing Buyer',
      distance: '7 km',
      pricePerQuintal: 2290,
      priceLabel: '₹2,290 / Quintal',
      note: 'High Buyer Demand',
      paymentTerm: 'Same-Day Payment',
    },
  ],
  chickpea: [
    {
      id: 'chickpea-pulse',
      name: 'Pulse Wholesale Mandi',
      distance: '11 km',
      pricePerQuintal: 5680,
      priceLabel: '₹5,680 / Quintal',
      note: 'Good Quality Bonus',
      paymentTerm: '24-Hour Bank Transfer',
    },
  ],
};

export const VEHICLE_OPTIONS: VehicleOption[] = [
  {
    id: 'tractor',
    name: 'Tractor Trolley',
    capacity: 'Up to 40 Quintals',
    ratePerKm: 18,
  },
  {
    id: 'mini-truck',
    name: 'Mini Truck',
    capacity: 'Up to 15 Quintals',
    ratePerKm: 14,
  },
  {
    id: 'shared-load',
    name: 'Shared Village Load',
    capacity: 'Save 40% on transport',
    ratePerKm: 9,
    highlight: 'Best Value',
  },
];

export const DRYING_GUIDE: Record<DryingCropKey, DryingGuideEntry> = {
  wheat: {
    label: 'Wheat',
    time: '2 to 3 sunny days (14–18 hours total sun)',
    moisture: '12% or lower',
    tip: 'Spread 2 inches thick on a clean tarpaulin and turn every 2–3 hours. Cool before bagging.',
  },
  paddy: {
    label: 'Paddy / Rice',
    time: '3 to 4 days (gentle sun / partial shade)',
    moisture: '13% to 14%',
    tip: 'Avoid harsh midday heat for too long, or rice kernels may crack during milling.',
  },
  maize: {
    label: 'Maize',
    time: '4 to 5 sunny days',
    moisture: '12% or lower',
    tip: 'Dry cobs first, then shell and sun-dry the kernels for 1 extra day to prevent mold.',
  },
  mustard: {
    label: 'Mustard',
    time: '2 to 3 sunny days',
    moisture: '8% to 9%',
    tip: 'Oilseeds spoil fast if damp; ensure seeds rattle crisply before sealing bags.',
  },
  soybean: {
    label: 'Soybean',
    time: '2 to 3 sunny days',
    moisture: '10% to 11%',
    tip: 'Turn gently while drying so outer seed coats do not split.',
  },
  chickpea: {
    label: 'Chickpea',
    time: '2 to 3 sunny days',
    moisture: '10% to 11%',
    tip: 'Cool in the shade in the evening and store immediately in airtight bags.',
  },
  millet: {
    label: 'Pearl Millet',
    time: '2 to 3 sunny days',
    moisture: '12% or lower',
    tip: 'Keep off bare soil by drying on woven mats or clean sheets.',
  },
};

export const PROTECTION_STEPS: ProtectionStep[] = [
  {
    id: 'wooden-pallets',
    title: 'Wooden Pallets',
    detail:
      'Never place grain bags directly on a damp floor; stack them 6 inches high on wooden planks and 1 foot away from walls.',
  },
  {
    id: 'hermetic-bags',
    title: 'Airtight Hermetic Bags',
    detail:
      'Triple-layer storage bags cut off oxygen and naturally eliminate insects without harmful chemical sprays.',
  },
  {
    id: 'neem-shield',
    title: 'Natural Insect Shield',
    detail:
      'Mix dried neem leaves (200 grams per quintal) or use approved grain-safe pouches in traditional bins.',
  },
  {
    id: 'rat-prevention',
    title: 'Rat Prevention',
    detail:
      'Seal door gaps with metal sheets or wire mesh, and keep spilled grain swept clean around storage rooms.',
  },
];

export const DEFAULT_SALES: SaleRecord[] = [
  {
    id: 1,
    crop: 'Wheat - 15 Quintals',
    buyer: 'Village Cooperative Center',
    amount: 36750,
    status: 'Paid',
  },
  {
    id: 2,
    crop: 'Mustard - 8 Quintals',
    buyer: 'Central Mandi Traders',
    amount: 47600,
    status: 'Pending',
  },
];

export interface OnlineTransaction {
  id: string;
  title: string;
  counterparty: string;
  amount: number;
  direction: 'received' | 'paid';
  method: 'UPI' | 'Bank Transfer';
  referenceId: string;
  date: string;
  source?: 'manual' | 'sale';
}

export type ProfileNoteCategory = 'pending_billing' | 'desired_thing';

export interface ProfileNote {
  id: string;
  category: ProfileNoteCategory;
  text: string;
  amount?: number;
  dueOrTarget?: string;
  done: boolean;
  createdAt: string;
}

export interface FarmerProfile {
  id: string;
  name: string;
  phone: string;
  village: string;
  farmAcres: string;
  primaryCrop: MandiCropKey;
  avatarDataUrl: string | null;
  paymentId: string;
  bankLabel: string;
  transactions: OnlineTransaction[];
  notes: ProfileNote[];
}

export const DEFAULT_PROFILES: FarmerProfile[] = [
  {
    id: 'farmer-default',
    name: 'Rajesh Kumar',
    phone: '+91 98765 43210',
    village: 'Rampur, Karnal',
    farmAcres: '6',
    primaryCrop: 'wheat',
    avatarDataUrl: null,
    paymentId: 'rajesh.farm@upi',
    bankLabel: 'State Bank of India · •••• 4821',
    transactions: [
      {
        id: 'txn-101',
        title: 'Wheat Sale Direct Payout',
        counterparty: 'Village Cooperative Center',
        amount: 36750,
        direction: 'received',
        method: 'Bank Transfer',
        referenceId: 'UTR4328190441',
        date: '2026-12-03',
        source: 'manual',
      },
      {
        id: 'txn-102',
        title: 'Warehouse Storage Deposit (1,250 kg)',
        counterparty: 'Village Cooperative Warehouse',
        amount: 300,
        direction: 'paid',
        method: 'UPI',
        referenceId: 'UPI9920147832',
        date: '2026-12-02',
        source: 'manual',
      },
      {
        id: 'txn-103',
        title: 'Tractor Trolley Trip to Mandi (12 km)',
        counterparty: 'Harish Transport Services',
        amount: 216,
        direction: 'paid',
        method: 'UPI',
        referenceId: 'UPI9918442105',
        date: '2026-12-01',
        source: 'manual',
      },
    ],
    notes: [
      {
        id: 'note-1',
        category: 'pending_billing',
        text: 'Pay remaining balance at village seed and fertilizer store',
        amount: 4200,
        dueOrTarget: 'Due Friday',
        done: false,
        createdAt: '2026-12-03',
      },
      {
        id: 'note-2',
        category: 'pending_billing',
        text: 'Diesel bill for tractor harvesting work',
        amount: 1850,
        dueOrTarget: 'This week',
        done: false,
        createdAt: '2026-12-02',
      },
      {
        id: 'note-3',
        category: 'desired_thing',
        text: 'Buy 20 triple-layer hermetic grain storage bags for wheat',
        amount: 3200,
        dueOrTarget: 'Before next harvest',
        done: false,
        createdAt: '2026-12-01',
      },
      {
        id: 'note-4',
        category: 'desired_thing',
        text: 'Handheld digital grain moisture meter',
        amount: 2400,
        dueOrTarget: 'Next season',
        done: false,
        createdAt: '2026-11-30',
      },
    ],
  },
];

