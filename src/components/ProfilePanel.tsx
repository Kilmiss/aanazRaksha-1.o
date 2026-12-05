import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  BookOpenCheck,
  Camera,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Cloud,
  Copy,
  CreditCard,
  Edit3,
  FileText,
  LogIn,
  LogOut,
  Plus,
  Receipt,
  Save,
  Sparkles,
  Square,
  Trash2,
  User,
  UserPlus,
  Wallet,
} from 'lucide-react';
import {
  MANDI_CROP_LABELS,
  type FarmerProfile,
  type MandiCropKey,
  type OnlineTransaction,
  type ProfileNote,
  type ProfileNoteCategory,
} from '../data/harvestData';
import type { CloudSaleRecord } from '../services/harvestDb';

export type ProfileTab = 'details' | 'ledger' | 'transactions' | 'notes';

interface ProfilePanelProps {
  isAuthenticated: boolean;
  userEmail?: string | null;
  authBusy?: boolean;
  onSignIn: () => Promise<void> | void;
  onSignOut: () => Promise<void> | void;
  profiles: FarmerProfile[];
  activeProfile: FarmerProfile;
  sales: CloudSaleRecord[];
  transactions: OnlineTransaction[];
  notes: ProfileNote[];
  initialTab?: ProfileTab;
  onSaveDetails: (updates: {
    name: string;
    phone: string;
    village: string;
    farmAcres: string;
    primaryCrop: MandiCropKey;
    paymentId: string;
    bankLabel: string;
  }) => Promise<void> | void;
  onUploadPhoto: (dataUrl: string) => void;
  onRemovePhoto: () => void;
  onAddSale: (record: {
    crop: string;
    buyer: string;
    amount: number;
    status: 'Pending' | 'Paid';
  }) => Promise<void> | void;
  onMarkPaid: (id: string) => Promise<void> | void;
  onDeleteSale: (id: string) => Promise<void> | void;
  onAddTransaction: (txn: Omit<OnlineTransaction, 'id' | 'source'>) => Promise<void> | void;
  onDeleteTransaction: (id: string) => Promise<void> | void;
  onAddNote: (note: {
    category: ProfileNoteCategory;
    text: string;
    amount?: number;
    dueOrTarget?: string;
  }) => Promise<void> | void;
  onToggleNoteDone: (id: string, done: boolean) => Promise<void> | void;
  onEditNote: (
    id: string,
    updates: { text: string; amount?: number; dueOrTarget?: string }
  ) => Promise<void> | void;
  onDeleteNote: (id: string) => Promise<void> | void;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  onBack: () => void;
  onNotify: (message: string) => void;
}

type LedgerFilter = 'All' | 'Pending' | 'Paid';
type TxnFilter = 'all' | 'received' | 'paid';
type NoteFilter = 'all' | ProfileNoteCategory;

const CROP_KEYS: MandiCropKey[] = ['wheat', 'paddy', 'mustard', 'maize', 'chickpea'];

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ProfilePanel({
  isAuthenticated,
  userEmail,
  authBusy = false,
  onSignIn,
  onSignOut,
  profiles,
  activeProfile,
  sales,
  transactions,
  notes,
  initialTab = 'details',
  onSaveDetails,
  onUploadPhoto,
  onRemovePhoto,
  onAddSale,
  onMarkPaid,
  onDeleteSale,
  onAddTransaction,
  onDeleteTransaction,
  onAddNote,
  onToggleNoteDone,
  onEditNote,
  onDeleteNote,
  onSelectProfile,
  onCreateProfile,
  onBack,
  onNotify,
}: ProfilePanelProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);

  // Sync tab whenever caller explicitly opens a specific section (e.g., Payment Ledger)
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Editable Profile Details & Payment ID
  const [name, setName] = useState(activeProfile.name);
  const [phone, setPhone] = useState(activeProfile.phone);
  const [village, setVillage] = useState(activeProfile.village);
  const [farmAcres, setFarmAcres] = useState(activeProfile.farmAcres);
  const [primaryCrop, setPrimaryCrop] = useState<MandiCropKey>(activeProfile.primaryCrop);
  const [paymentId, setPaymentId] = useState(activeProfile.paymentId);
  const [bankLabel, setBankLabel] = useState(activeProfile.bankLabel);
  const [copiedId, setCopiedId] = useState(false);

  // Add New Farmer Profile inline form
  const [showNewProfileForm, setShowNewProfileForm] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');

  // Payment Ledger Tab State
  const [saleCrop, setSaleCrop] = useState('');
  const [saleBuyer, setSaleBuyer] = useState('');
  const [saleAmount, setSaleAmount] = useState('');
  const [saleStatus, setSaleStatus] = useState<'Pending' | 'Paid'>('Pending');
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('All');
  const [saleError, setSaleError] = useState<string | null>(null);

  // Transactions Tab State
  const [txnFilter, setTxnFilter] = useState<TxnFilter>('all');
  const [showAddTxn, setShowAddTxn] = useState(false);
  const [txnTitle, setTxnTitle] = useState('');
  const [txnParty, setTxnParty] = useState('');
  const [txnAmount, setTxnAmount] = useState('');
  const [txnDirection, setTxnDirection] = useState<'received' | 'paid'>('received');
  const [txnMethod, setTxnMethod] = useState<'UPI' | 'Bank Transfer'>('UPI');
  const [txnRef, setTxnRef] = useState('');
  const [txnError, setTxnError] = useState<string | null>(null);

  // Notes Tab State (Pending Billing & Desired Things)
  const [noteFilter, setNoteFilter] = useState<NoteFilter>('all');
  const [noteCategory, setNoteCategory] = useState<ProfileNoteCategory>('pending_billing');
  const [noteText, setNoteText] = useState('');
  const [noteAmount, setNoteAmount] = useState('');
  const [noteDueOrTarget, setNoteDueOrTarget] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [editNoteAmount, setEditNoteAmount] = useState('');
  const [editNoteDue, setEditNoteDue] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(activeProfile.name);
    setPhone(activeProfile.phone);
    setVillage(activeProfile.village);
    setFarmAcres(activeProfile.farmAcres);
    setPrimaryCrop(activeProfile.primaryCrop);
    setPaymentId(activeProfile.paymentId);
    setBankLabel(activeProfile.bankLabel);
    setEditingNoteId(null);
  }, [activeProfile]);

  // Ledger Totals & Filter
  const totalSalesPaid = sales
    .filter((s) => s.status === 'Paid')
    .reduce((sum, s) => sum + s.amount, 0);
  const totalSalesPending = sales
    .filter((s) => s.status === 'Pending')
    .reduce((sum, s) => sum + s.amount, 0);
  const visibleSales = sales.filter((s) =>
    ledgerFilter === 'All' ? true : s.status === ledgerFilter
  );

  // Combine manual online transactions + any paid grain sales not already listed
  const paidSaleTransactions: OnlineTransaction[] = sales
    .filter((s) => s.status === 'Paid')
    .filter(
      (s) =>
        !transactions.some(
          (t) =>
            t.amount === s.amount &&
            t.counterparty.toLowerCase() === s.buyer.toLowerCase()
        )
    )
    .map((s) => ({
      id: `sale-paid-${s.id}`,
      title: `Mandi Sale Credit · ${s.crop}`,
      counterparty: s.buyer,
      amount: s.amount,
      direction: 'received',
      method: 'Bank Transfer',
      referenceId: `SALE-${s.id.slice(-6).toUpperCase()}`,
      date: (s.createdAt || new Date().toISOString()).slice(0, 10),
      source: 'sale',
    }));

  const allTransactions = [...paidSaleTransactions, ...transactions];
  const filteredTransactions = allTransactions.filter((t) =>
    txnFilter === 'all' ? true : t.direction === txnFilter
  );

  const totalReceivedOnline = allTransactions
    .filter((t) => t.direction === 'received')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalPaidOnline = allTransactions
    .filter((t) => t.direction === 'paid')
    .reduce((sum, t) => sum + t.amount, 0);

  const visibleNotes = notes.filter((n) =>
    noteFilter === 'all' ? true : n.category === noteFilter
  );

  const openPendingBillingTotal = notes
    .filter((n) => n.category === 'pending_billing' && !n.done)
    .reduce((sum, n) => sum + (n.amount ?? 0), 0);
  const openDesiredCount = notes.filter(
    (n) => n.category === 'desired_thing' && !n.done
  ).length;

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a valid image file (JPG or PNG).');
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      onUploadPhoto(dataUrl);
    } catch {
      onNotify('Could not load that image. Please try another photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleRemovePhoto = () => {
    onRemovePhoto();
  };

  const handleSaveDetails = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'Farmer';
    await onSaveDetails({
      name: cleanName,
      phone: phone.trim(),
      village: village.trim(),
      farmAcres: farmAcres.trim(),
      primaryCrop,
      paymentId: paymentId.trim(),
      bankLabel: bankLabel.trim(),
    });
  };

  const handleCopyPaymentId = async () => {
    if (!activeProfile.paymentId) return;
    try {
      await navigator.clipboard.writeText(activeProfile.paymentId);
      setCopiedId(true);
      onNotify(`Copied Payment ID: ${activeProfile.paymentId}`);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      onNotify(`Your Payment ID: ${activeProfile.paymentId}`);
    }
  };

  const handleCreateProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = newProfileName.trim();
    if (!clean) return;
    onCreateProfile(clean);
    setNewProfileName('');
    setShowNewProfileForm(false);
  };

  const handleAddSaleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCrop = saleCrop.trim();
    const cleanBuyer = saleBuyer.trim();
    const numericAmount = Number(saleAmount);

    if (!cleanCrop || !cleanBuyer || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setSaleError('Please enter crop & quantity, buyer or mandi name, and a valid amount.');
      return;
    }

    setSaleError(null);
    await onAddSale({
      crop: cleanCrop,
      buyer: cleanBuyer,
      amount: numericAmount,
      status: saleStatus,
    });
    setSaleCrop('');
    setSaleBuyer('');
    setSaleAmount('');
    setSaleStatus('Pending');
  };

  const handleAddTransaction = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = txnTitle.trim();
    const cleanParty = txnParty.trim();
    const numericAmount = Number(txnAmount);

    if (!cleanTitle || !cleanParty || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setTxnError('Please enter transaction title, party name, and a valid amount.');
      return;
    }

    await onAddTransaction({
      title: cleanTitle,
      counterparty: cleanParty,
      amount: numericAmount,
      direction: txnDirection,
      method: txnMethod,
      referenceId:
        txnRef.trim() || `${txnMethod === 'UPI' ? 'UPI' : 'UTR'}${String(Date.now()).slice(-9)}`,
      date: new Date().toISOString().slice(0, 10),
    });
    setTxnError(null);
    setTxnTitle('');
    setTxnParty('');
    setTxnAmount('');
    setTxnRef('');
    setShowAddTxn(false);
  };

  const handleDeleteTransaction = async (id: string) => {
    await onDeleteTransaction(id);
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    const cleanText = noteText.trim();
    if (!cleanText) {
      setNoteError('Please write your pending bill or desired item note.');
      return;
    }

    const parsedAmount = noteAmount.trim() ? Number(noteAmount) : undefined;
    await onAddNote({
      category: noteCategory,
      text: cleanText,
      amount:
        parsedAmount && Number.isFinite(parsedAmount) && parsedAmount > 0
          ? parsedAmount
          : undefined,
      dueOrTarget: noteDueOrTarget.trim() || undefined,
    });

    setNoteError(null);
    setNoteText('');
    setNoteAmount('');
    setNoteDueOrTarget('');
  };

  const toggleNoteDone = async (id: string, currentDone: boolean) => {
    await onToggleNoteDone(id, !currentDone);
  };

  const startEditingNote = (note: ProfileNote) => {
    setEditingNoteId(note.id);
    setEditNoteText(note.text);
    setEditNoteAmount(note.amount ? String(note.amount) : '');
    setEditNoteDue(note.dueOrTarget ?? '');
  };

  const saveEditedNote = async (id: string) => {
    const clean = editNoteText.trim();
    if (!clean) return;
    const parsedAmount = editNoteAmount.trim() ? Number(editNoteAmount) : undefined;
    await onEditNote(id, {
      text: clean,
      amount:
        parsedAmount && Number.isFinite(parsedAmount) && parsedAmount > 0
          ? parsedAmount
          : undefined,
      dueOrTarget: editNoteDue.trim() || undefined,
    });
    setEditingNoteId(null);
  };

  const deleteNote = async (id: string) => {
    await onDeleteNote(id);
  };

  return (
    <section
      aria-label="Farmer Profile Menu"
      className="rounded-2xl border border-[#E3DDD0] bg-white p-5 sm:p-7 shadow-[0_2px_12px_rgba(23,33,24,0.05)]"
    >
      {/* Back Button + Account Actions */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1C2] bg-[#FAF8F3] px-4 py-2.5 text-sm font-bold text-[#172118] transition-colors hover:bg-[#EFECE2] active:scale-[0.98] whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-[#166534]" aria-hidden="true" />
          Back to Home
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!isAuthenticated && profiles.length > 1 && (
            <select
              aria-label="Switch farmer profile"
              value={activeProfile.id}
              onChange={(e) => onSelectProfile(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[#D8D1C2] bg-[#FAF8F3] px-3 py-2 text-sm font-semibold text-[#172118]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => setShowNewProfileForm((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#C9E2C1] bg-[#ECF7E8] px-3.5 py-2 text-sm font-bold text-[#166534] hover:bg-[#DCF0D6] transition-colors whitespace-nowrap cursor-pointer"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              New Farmer Profile
            </button>
          )}
        </div>
      </div>

      {/* Cloud Database Account Banner */}
      <div
        className={`mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 ${
          isAuthenticated
            ? 'border-[#C9E2C1] bg-[#F3FAF1]'
            : 'border-[#DCE7F7] bg-[#F4F8FE]'
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isAuthenticated
                ? 'bg-[#DCFCE7] text-[#15803d]'
                : 'bg-[#DBEAFE] text-[#1d4ed8]'
            }`}
          >
            <Cloud className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="text-sm font-bold text-[#172118]">
              {isAuthenticated
                ? 'Saved to Your Cloud Account'
                : 'Sign in to Sync Across Phones'}
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-[#4A584C]">
              {isAuthenticated
                ? `Signed in as ${userEmail || 'your Google account'}. Your profile, payment ledger, bookings, mandi locks, and notes sync automatically.`
                : 'Sign in with Google to save your payment ledger, storage bookings, mandi rate locks, transport bookings, and notes to your private cloud database.'}
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignOut()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D1C2] bg-white px-4 py-2 text-sm font-bold text-[#172118] hover:bg-[#FAF8F3] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-4 w-4 text-[#5A675C]" aria-hidden="true" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onSignIn()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2 text-sm font-bold text-white hover:bg-[#1e40af] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {authBusy ? 'Signing in...' : 'Sign in with Google'}
            </button>
          )}
        </div>
      </div>

      {/* Inline New Profile Creator */}
      {showNewProfileForm && (
        <form
          onSubmit={handleCreateProfileSubmit}
          className="mb-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-xl border border-[#C9E2C1] bg-[#F3FAF1] p-4"
        >
          <input
            type="text"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            placeholder="Enter farmer's name (e.g., Sunita Devi)"
            className="h-11 flex-1 rounded-xl border border-[#C9E2C1] bg-white px-3.5 text-sm text-[#172118] placeholder:text-[#8A948A]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#166534] px-4 py-2 text-sm font-bold text-white hover:bg-[#14532D] whitespace-nowrap cursor-pointer"
            >
              Create &amp; Switch
            </button>
            <button
              type="button"
              onClick={() => setShowNewProfileForm(false)}
              className="min-h-[44px] rounded-xl border border-[#D8D1C2] bg-white px-3.5 py-2 text-sm font-semibold text-[#4A584C] hover:bg-[#FAF8F3] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Personalized Profile Header Card with Photo Upload */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 rounded-2xl border border-[#E5E0D4] bg-[#FAF8F3] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-[#166534] bg-[#14532D] flex items-center justify-center text-white font-serif text-2xl font-bold shadow-xs">
              {activeProfile.avatarDataUrl ? (
                <img
                  src={activeProfile.avatarDataUrl}
                  alt={`${activeProfile.name} profile photo`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{getInitials(activeProfile.name)}</span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
              aria-label="Upload profile picture"
            />
          </div>

          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#172118]">
              {activeProfile.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[#4A584C]">
              {activeProfile.village && <span>{activeProfile.village}</span>}
              {activeProfile.village && activeProfile.farmAcres && (
                <span aria-hidden="true" className="text-[#C2BBA9]">
                  ·
                </span>
              )}
              {activeProfile.farmAcres && (
                <span className="tabular-nums">{activeProfile.farmAcres} Acres</span>
              )}
              <span aria-hidden="true" className="text-[#C2BBA9]">
                ·
              </span>
              <span>Main Crop: {MANDI_CROP_LABELS[activeProfile.primaryCrop]}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#166534] px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#14532D] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                {activeProfile.avatarDataUrl ? 'Change Photo' : 'Add Profile Photo'}
              </button>
              {activeProfile.avatarDataUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#D8D1C2] bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#5A675C] hover:text-[#B91C1C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Remove Photo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Payment ID Readout */}
        <div className="rounded-xl border border-[#D8D1C2] bg-white px-4 py-3 sm:min-w-[220px]">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#4A584C]">
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
              Payment / UPI ID
            </span>
            {activeProfile.paymentId && (
              <button
                type="button"
                onClick={handleCopyPaymentId}
                className="inline-flex items-center gap-1 text-[#166534] hover:underline cursor-pointer"
              >
                {copiedId ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            )}
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-[#172118] break-all">
            {activeProfile.paymentId || 'Not added yet'}
          </div>
          {activeProfile.bankLabel && (
            <div className="mt-0.5 text-xs text-[#5A675C]">{activeProfile.bankLabel}</div>
          )}
        </div>
      </div>

      {/* Section Tabs (Including Payment Ledger Inside Profile Menu) */}
      <div
        role="tablist"
        aria-label="Profile sections"
        className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-2 rounded-2xl border border-[#E3DDD0] bg-[#F4F1E8] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'details'}
          onClick={() => setActiveTab('details')}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'details'
              ? 'bg-white text-[#14532D] shadow-xs'
              : 'text-[#4A584C] hover:text-[#172118]'
          }`}
        >
          <User className="h-4 w-4 shrink-0" aria-hidden="true" />
          Details &amp; UPI
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ledger'}
          onClick={() => setActiveTab('ledger')}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'ledger'
              ? 'bg-white text-[#14532D] shadow-xs'
              : 'text-[#4A584C] hover:text-[#172118]'
          }`}
        >
          <BookOpenCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          Payment Ledger ({sales.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'transactions'}
          onClick={() => setActiveTab('transactions')}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'transactions'
              ? 'bg-white text-[#14532D] shadow-xs'
              : 'text-[#4A584C] hover:text-[#172118]'
          }`}
        >
          <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
          Online Txns ({allTransactions.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'notes'}
          onClick={() => setActiveTab('notes')}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'notes'
              ? 'bg-white text-[#14532D] shadow-xs'
              : 'text-[#4A584C] hover:text-[#172118]'
          }`}
        >
          <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
          Billing &amp; Notes ({notes.length})
        </button>
      </div>

      {/* TAB 1: EDITABLE FARMER DETAILS & PAYMENT ID */}
      {activeTab === 'details' && (
        <form onSubmit={handleSaveDetails} className="mt-6 space-y-6">
          <div>
            <h3 className="font-display text-lg font-bold text-[#172118]">
              Personal &amp; Farm Details
            </h3>
            <p className="mt-0.5 text-sm text-[#4A584C]">
              Updating your name, village, and main crop personalizes your HarvestGuard greeting,
              mandi prices, and drying guide.
            </p>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profName"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="profName"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-3.5 text-base text-[#172118]"
                />
              </div>

              <div>
                <label
                  htmlFor="profPhone"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Mobile Number
                </label>
                <input
                  id="profPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-3.5 font-mono text-base text-[#172118] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="profVillage"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Village / District
                </label>
                <input
                  id="profVillage"
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="e.g., Rampur, Karnal"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-3.5 text-base text-[#172118]"
                />
              </div>

              <div>
                <label
                  htmlFor="profAcres"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Farm Size (Acres)
                </label>
                <input
                  id="profAcres"
                  type="text"
                  value={farmAcres}
                  onChange={(e) => setFarmAcres(e.target.value)}
                  placeholder="e.g., 6"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-3.5 font-mono text-base text-[#172118] tabular-nums"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profCrop"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Primary Crop (Sets your default Mandi &amp; Drying screen)
                </label>
                <select
                  id="profCrop"
                  value={primaryCrop}
                  onChange={(e) => setPrimaryCrop(e.target.value as MandiCropKey)}
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-3.5 text-base font-medium text-[#172118]"
                >
                  {CROP_KEYS.map((cropKey) => (
                    <option key={cropKey} value={cropKey}>
                      {MANDI_CROP_LABELS[cropKey]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-[#ECE7DC] pt-6">
            <h3 className="font-display text-lg font-bold text-[#172118]">
              Payment ID for Direct Transfers
            </h3>
            <p className="mt-0.5 text-sm text-[#4A584C]">
              Keep your UPI ID or bank details ready to share with verified mandi buyers and
              cooperatives.
            </p>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profPaymentId"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  UPI / Payment ID
                </label>
                <input
                  id="profPaymentId"
                  type="text"
                  value={paymentId}
                  onChange={(e) => setPaymentId(e.target.value)}
                  placeholder="yourname@upi"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-3.5 font-mono text-base text-[#172118]"
                />
              </div>

              <div>
                <label
                  htmlFor="profBankLabel"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Bank Account Note (Optional)
                </label>
                <input
                  id="profBankLabel"
                  type="text"
                  value={bankLabel}
                  onChange={(e) => setBankLabel(e.target.value)}
                  placeholder="State Bank of India · •••• 4821"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-[#FAF8F3] px-3.5 text-base text-[#172118]"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-3 text-base font-bold text-white transition-colors hover:bg-[#14532D] active:scale-[0.99] cursor-pointer"
          >
            <Save className="h-5 w-5" aria-hidden="true" />
            Save Profile &amp; Payment ID
          </button>
        </form>
      )}

      {/* TAB 2: PAYMENT LEDGER (GRAINS SOLD & PENDING PAYMENTS) */}
      {activeTab === 'ledger' && (
        <div className="mt-6 space-y-5">
          <div>
            <h3 className="font-display text-lg font-bold text-[#172118]">
              Grains Sold &amp; Payment Ledger
            </h3>
            <p className="mt-0.5 text-sm text-[#4A584C]">
              Track every grain sale, pending buyer payment, and received payout right on your
              phone.
            </p>
          </div>

          {/* Summary Totals */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5">
            <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A584C]">
                <CheckCircle2 className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
                Received
              </span>
              <strong className="font-mono text-2xl font-bold text-[#15803d] tabular-nums">
                ₹{totalSalesPaid.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1 border-t sm:border-t-0 sm:border-l border-[#E5E0D4] pt-3 sm:pt-0 sm:pl-5">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A584C]">
                <Clock className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                Pending
              </span>
              <strong className="font-mono text-2xl font-bold text-[#B45309] tabular-nums">
                ₹{totalSalesPending.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>

          {/* Add Sale Form */}
          <form
            onSubmit={handleAddSaleSubmit}
            className="rounded-xl border border-[#E5E0D4] bg-[#FAF8F3] p-4 sm:p-5 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ledgerSaleCrop"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Crop &amp; Quantity (e.g., Wheat - 20 Quintals)
                </label>
                <input
                  id="ledgerSaleCrop"
                  type="text"
                  value={saleCrop}
                  onChange={(e) => setSaleCrop(e.target.value)}
                  placeholder="Wheat - 20 Quintals"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-white px-3.5 text-base text-[#172118] placeholder:text-[#8A948A]"
                />
              </div>

              <div>
                <label
                  htmlFor="ledgerSaleBuyer"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Buyer or Mandi Name
                </label>
                <input
                  id="ledgerSaleBuyer"
                  type="text"
                  value={saleBuyer}
                  onChange={(e) => setSaleBuyer(e.target.value)}
                  placeholder="Green Valley Traders, Central Mandi"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-white px-3.5 text-base text-[#172118] placeholder:text-[#8A948A]"
                />
              </div>

              <div>
                <label
                  htmlFor="ledgerSaleAmount"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Total Amount (₹)
                </label>
                <input
                  id="ledgerSaleAmount"
                  type="number"
                  min={1}
                  value={saleAmount}
                  onChange={(e) => setSaleAmount(e.target.value)}
                  placeholder="45000"
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-white px-3.5 font-mono text-base font-semibold text-[#172118] placeholder:text-[#8A948A] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="ledgerSaleStatus"
                  className="block text-sm font-semibold text-[#172118] mb-1.5"
                >
                  Payment Status
                </label>
                <select
                  id="ledgerSaleStatus"
                  value={saleStatus}
                  onChange={(e) => setSaleStatus(e.target.value as 'Pending' | 'Paid')}
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-white px-3.5 text-base font-medium text-[#172118]"
                >
                  <option value="Pending">Payment Pending</option>
                  <option value="Paid">Payment Received</option>
                </select>
              </div>
            </div>

            {saleError && (
              <p role="alert" className="text-sm font-semibold text-[#B45309]">
                {saleError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#166534] px-5 py-3 text-base font-bold text-white transition-colors hover:bg-[#14532D] active:scale-[0.99] cursor-pointer"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
              Save Sale Record
            </button>
          </form>

          {/* Filter & Sales List */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h4 className="font-display text-base sm:text-lg font-bold text-[#172118]">
                Saved Sales ({visibleSales.length})
              </h4>
              <div className="flex items-center gap-1 rounded-xl bg-[#F4F1E8] p-1 border border-[#E3DDD0]">
                {(['All', 'Pending', 'Paid'] as LedgerFilter[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLedgerFilter(tab)}
                    className={`min-h-[36px] rounded-lg px-3.5 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      ledgerFilter === tab
                        ? 'bg-white text-[#172118] shadow-xs'
                        : 'text-[#5A675C] hover:text-[#172118]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {visibleSales.length === 0 ? (
              <div className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-6 text-center text-sm text-[#4A584C]">
                No sale records in this view yet. Add a grain sale above to track payments.
              </div>
            ) : (
              <div className="space-y-3">
                {visibleSales.map((sale) => (
                  <article
                    key={sale.id}
                    className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <h4 className="font-display text-base sm:text-lg font-bold text-[#172118]">
                          {sale.crop}
                        </h4>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#4A584C]">
                          <span>{sale.buyer}</span>
                          <span aria-hidden="true" className="text-[#C2BBA9]">
                            ·
                          </span>
                          <span className="font-mono font-bold text-[#172118] tabular-nums">
                            ₹{sale.amount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1.5 text-sm font-bold whitespace-nowrap ${
                            sale.status === 'Paid' ? 'text-[#15803d]' : 'text-[#B45309]'
                          }`}
                        >
                          {sale.status === 'Paid' ? (
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Clock className="h-4 w-4" aria-hidden="true" />
                          )}
                          {sale.status === 'Paid' ? 'Payment Received' : 'Payment Pending'}
                        </span>

                        <button
                          type="button"
                          onClick={() => onDeleteSale(sale.id)}
                          aria-label={`Delete sale record for ${sale.crop}`}
                          className="flex h-10 w-10 items-center justify-center rounded-lg text-[#7A847B] hover:bg-[#F3ECEA] hover:text-[#B91C1C] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {sale.status === 'Pending' && (
                      <div className="mt-3.5 border-t border-[#ECE7DC] pt-3.5">
                        <button
                          type="button"
                          onClick={() => onMarkPaid(sale.id)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#166534] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#14532D] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Mark Payment Received
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: WATCH ALL ONLINE TRANSACTIONS */}
      {activeTab === 'transactions' && (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5">
            <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A584C]">
                <ArrowDownLeft className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
                Total Received Online
              </span>
              <strong className="font-mono text-2xl font-bold text-[#15803d] tabular-nums">
                ₹{totalReceivedOnline.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1 border-t sm:border-t-0 sm:border-l border-[#E5E0D4] pt-3 sm:pt-0 sm:pl-5">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A584C]">
                <ArrowUpRight className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                Total Paid Online
              </span>
              <strong className="font-mono text-2xl font-bold text-[#B45309] tabular-nums">
                ₹{totalPaidOnline.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-[#E3DDD0] bg-[#F4F1E8] p-1">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'received', label: 'Received' },
                  { key: 'paid', label: 'Paid Out' },
                ] as { key: TxnFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTxnFilter(item.key)}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    txnFilter === item.key
                      ? 'bg-white text-[#172118] shadow-xs'
                      : 'text-[#5A675C] hover:text-[#172118]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAddTxn((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#166534] px-4 py-2 text-sm font-bold text-white hover:bg-[#14532D] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Record Online Transaction
            </button>
          </div>

          {showAddTxn && (
            <form
              onSubmit={handleAddTransaction}
              className="rounded-xl border border-[#C9E2C1] bg-[#F5FBF3] p-4 sm:p-5 space-y-4"
            >
              <h4 className="font-display text-base font-bold text-[#14532D]">
                Add Online UPI or Bank Transaction
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="txnTitle" className="block text-xs font-semibold text-[#172118] mb-1">
                    Transaction Purpose
                  </label>
                  <input
                    id="txnTitle"
                    type="text"
                    value={txnTitle}
                    onChange={(e) => setTxnTitle(e.target.value)}
                    placeholder="e.g., Mustard Sale UPI Payout"
                    className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm text-[#172118]"
                  />
                </div>
                <div>
                  <label htmlFor="txnParty" className="block text-xs font-semibold text-[#172118] mb-1">
                    Buyer, Warehouse, or Driver Name
                  </label>
                  <input
                    id="txnParty"
                    type="text"
                    value={txnParty}
                    onChange={(e) => setTxnParty(e.target.value)}
                    placeholder="e.g., Central Mandi Traders"
                    className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm text-[#172118]"
                  />
                </div>
                <div>
                  <label htmlFor="txnAmount" className="block text-xs font-semibold text-[#172118] mb-1">
                    Amount (₹)
                  </label>
                  <input
                    id="txnAmount"
                    type="number"
                    min={1}
                    value={txnAmount}
                    onChange={(e) => setTxnAmount(e.target.value)}
                    placeholder="5000"
                    className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 font-mono text-sm text-[#172118] tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="txnDirection"
                    className="block text-xs font-semibold text-[#172118] mb-1"
                  >
                    Transaction Type
                  </label>
                  <select
                    id="txnDirection"
                    value={txnDirection}
                    onChange={(e) => setTxnDirection(e.target.value as 'received' | 'paid')}
                    className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm font-medium text-[#172118]"
                  >
                    <option value="received">Money Received (+)</option>
                    <option value="paid">Money Paid Out (−)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="txnMethod" className="block text-xs font-semibold text-[#172118] mb-1">
                    Payment Mode
                  </label>
                  <select
                    id="txnMethod"
                    value={txnMethod}
                    onChange={(e) => setTxnMethod(e.target.value as 'UPI' | 'Bank Transfer')}
                    className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm font-medium text-[#172118]"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer (NEFT / IMPS)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="txnRef" className="block text-xs font-semibold text-[#172118] mb-1">
                    Reference / UTR ID (Optional)
                  </label>
                  <input
                    id="txnRef"
                    type="text"
                    value={txnRef}
                    onChange={(e) => setTxnRef(e.target.value)}
                    placeholder="Auto-generated if left blank"
                    className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 font-mono text-sm text-[#172118]"
                  />
                </div>
              </div>

              {txnError && (
                <p role="alert" className="text-sm font-semibold text-[#B45309]">
                  {txnError}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#166534] px-5 py-2 text-sm font-bold text-white hover:bg-[#14532D] cursor-pointer"
                >
                  Save Transaction
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddTxn(false)}
                  className="min-h-[44px] rounded-xl border border-[#D8D1C2] bg-white px-4 py-2 text-sm font-semibold text-[#4A584C] hover:bg-[#FAF8F3] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {filteredTransactions.length === 0 ? (
            <div className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-6 text-center text-sm text-[#4A584C]">
              No online transactions in this view yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTransactions.map((txn) => {
                const isCredit = txn.direction === 'received';
                return (
                  <article
                    key={txn.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isCredit
                            ? 'bg-[#DCFCE7] text-[#15803d]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {isCredit ? (
                          <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                        )}
                      </span>
                      <div>
                        <h4 className="font-display text-base font-bold text-[#172118]">
                          {txn.title}
                        </h4>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-[#4A584C]">
                          <span>{txn.counterparty}</span>
                          <span aria-hidden="true" className="text-[#C2BBA9]">
                            ·
                          </span>
                          <span>{txn.method}</span>
                          <span aria-hidden="true" className="text-[#C2BBA9]">
                            ·
                          </span>
                          <span className="font-mono text-xs">{txn.referenceId}</span>
                          <span aria-hidden="true" className="text-[#C2BBA9]">
                            ·
                          </span>
                          <span className="tabular-nums">{txn.date}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0">
                      <span
                        className={`font-mono text-lg font-bold tabular-nums whitespace-nowrap ${
                          isCredit ? 'text-[#15803d]' : 'text-[#B45309]'
                        }`}
                      >
                        {isCredit ? '+' : '−'}₹{txn.amount.toLocaleString('en-IN')}
                      </span>

                      {txn.source !== 'sale' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTransaction(txn.id)}
                          aria-label={`Remove transaction ${txn.title}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#7A847B] hover:bg-[#F3ECEA] hover:text-[#B91C1C] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: NOTES (PENDING BILLING & DESIRED THINGS) */}
      {activeTab === 'notes' && (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-4 sm:p-5">
            <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A584C]">
                <Receipt className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
                Open Pending Billing
              </span>
              <strong className="font-mono text-2xl font-bold text-[#B45309] tabular-nums">
                ₹{openPendingBillingTotal.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="flex items-center justify-between sm:flex-col sm:items-start gap-1 border-t sm:border-t-0 sm:border-l border-[#E5E0D4] pt-3 sm:pt-0 sm:pl-5">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A584C]">
                <Sparkles className="h-4 w-4 text-[#1d4ed8]" aria-hidden="true" />
                Desired Things Planned
              </span>
              <strong className="font-mono text-2xl font-bold text-[#1d4ed8] tabular-nums">
                {openDesiredCount} {openDesiredCount === 1 ? 'item' : 'items'}
              </strong>
            </div>
          </div>

          <form
            onSubmit={handleAddNote}
            className="rounded-xl border border-[#E5E0D4] bg-[#FAF8F3] p-4 sm:p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setNoteCategory('pending_billing')}
                className={`min-h-[42px] rounded-xl px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  noteCategory === 'pending_billing'
                    ? 'bg-[#B45309] text-white'
                    : 'border border-[#D8D1C2] bg-white text-[#172118] hover:bg-[#FEF3E2]'
                }`}
              >
                Pending Billing
              </button>
              <button
                type="button"
                onClick={() => setNoteCategory('desired_thing')}
                className={`min-h-[42px] rounded-xl px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  noteCategory === 'desired_thing'
                    ? 'bg-[#1d4ed8] text-white'
                    : 'border border-[#D8D1C2] bg-white text-[#172118] hover:bg-[#EBF4FE]'
                }`}
              >
                Desired Thing / Goal
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3">
                <label
                  htmlFor="noteTextInput"
                  className="block text-sm font-semibold text-[#172118] mb-1"
                >
                  {noteCategory === 'pending_billing'
                    ? 'Pending Bill Details'
                    : 'What do you want to buy or plan next?'}
                </label>
                <input
                  id="noteTextInput"
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={
                    noteCategory === 'pending_billing'
                      ? 'e.g., Pay fertilizer shop balance'
                      : 'e.g., Buy tarpaulin sheet for grain drying'
                  }
                  className="h-12 w-full rounded-xl border border-[#D5CFC0] bg-white px-3.5 text-base text-[#172118] placeholder:text-[#8A948A]"
                />
              </div>

              <div>
                <label
                  htmlFor="noteAmountInput"
                  className="block text-xs font-semibold text-[#4A584C] mb-1"
                >
                  Amount / Budget (₹, optional)
                </label>
                <input
                  id="noteAmountInput"
                  type="number"
                  min={1}
                  value={noteAmount}
                  onChange={(e) => setNoteAmount(e.target.value)}
                  placeholder="2500"
                  className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 font-mono text-sm text-[#172118] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="noteDueInput"
                  className="block text-xs font-semibold text-[#4A584C] mb-1"
                >
                  Due Date or Target (optional)
                </label>
                <input
                  id="noteDueInput"
                  type="text"
                  value={noteDueOrTarget}
                  onChange={(e) => setNoteDueOrTarget(e.target.value)}
                  placeholder={
                    noteCategory === 'pending_billing' ? 'e.g., Due Monday' : 'e.g., After wheat sale'
                  }
                  className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm text-[#172118]"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#166534] px-4 py-2 text-sm font-bold text-white hover:bg-[#14532D] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Save Note
                </button>
              </div>
            </div>

            {noteError && (
              <p role="alert" className="text-sm font-semibold text-[#B45309]">
                {noteError}
              </p>
            )}
          </form>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-display text-lg font-bold text-[#172118]">
              My Notes ({visibleNotes.length})
            </h3>
            <div className="flex items-center gap-1 rounded-xl border border-[#E3DDD0] bg-[#F4F1E8] p-1">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'pending_billing', label: 'Pending Billing' },
                  { key: 'desired_thing', label: 'Desired Things' },
                ] as { key: NoteFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setNoteFilter(tab.key)}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    noteFilter === tab.key
                      ? 'bg-white text-[#172118] shadow-xs'
                      : 'text-[#5A675C] hover:text-[#172118]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleNotes.length === 0 ? (
            <div className="rounded-xl border border-[#E5E0D4] bg-[#FCFBF8] p-6 text-center text-sm text-[#4A584C]">
              No notes here yet. Add a pending bill or desired item above to remember it.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleNotes.map((note) => {
                const isEditing = editingNoteId === note.id;
                const isBilling = note.category === 'pending_billing';

                return (
                  <article
                    key={note.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      note.done
                        ? 'border-[#C9E2C1] bg-[#F3FAF1]'
                        : 'border-[#E5E0D4] bg-[#FCFBF8]'
                    }`}
                  >
                    {isEditing ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={editNoteText}
                          onChange={(e) => setEditNoteText(e.target.value)}
                          className="h-11 w-full rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm text-[#172118]"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="number"
                            value={editNoteAmount}
                            onChange={(e) => setEditNoteAmount(e.target.value)}
                            placeholder="Amount (₹)"
                            className="h-10 rounded-xl border border-[#D5CFC0] bg-white px-3 font-mono text-sm text-[#172118]"
                          />
                          <input
                            type="text"
                            value={editNoteDue}
                            onChange={(e) => setEditNoteDue(e.target.value)}
                            placeholder="Due or target"
                            className="h-10 rounded-xl border border-[#D5CFC0] bg-white px-3 text-sm text-[#172118]"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => saveEditedNote(note.id)}
                            className="min-h-[40px] rounded-xl bg-[#166534] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#14532D] cursor-pointer"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="min-h-[40px] rounded-xl border border-[#D8D1C2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4A584C] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => void toggleNoteDone(note.id, note.done)}
                          className="flex flex-1 items-start gap-3 text-left cursor-pointer"
                        >
                          {note.done ? (
                            <CheckSquare
                              className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Square
                              className="mt-0.5 h-5 w-5 shrink-0 text-[#8A948A]"
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <p
                              className={`text-sm sm:text-base font-semibold ${
                                note.done ? 'line-through text-[#6B7A6D]' : 'text-[#172118]'
                              }`}
                            >
                              {note.text}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                              <span className={isBilling ? 'text-[#B45309]' : 'text-[#1d4ed8]'}>
                                {isBilling ? 'Pending Billing' : 'Desired Thing'}
                              </span>
                              {note.amount && (
                                <>
                                  <span aria-hidden="true" className="text-[#C2BBA9]">
                                    ·
                                  </span>
                                  <span className="font-mono text-[#172118] tabular-nums">
                                    ₹{note.amount.toLocaleString('en-IN')}
                                  </span>
                                </>
                              )}
                              {note.dueOrTarget && (
                                <>
                                  <span aria-hidden="true" className="text-[#C2BBA9]">
                                    ·
                                  </span>
                                  <span className="text-[#5A675C]">{note.dueOrTarget}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditingNote(note)}
                            aria-label="Edit note"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A675C] hover:bg-[#EFECE2] hover:text-[#172118] transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteNote(note.id)}
                            aria-label="Delete note"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#7A847B] hover:bg-[#F3ECEA] hover:text-[#B91C1C] transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
