import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  MandiCropKey,
  OnlineTransaction,
  ProfileNote,
  ProfileNoteCategory,
  SaleRecord,
} from '../data/harvestData';

export interface CloudFarmerProfile {
  uid: string;
  name: string;
  phone: string;
  village: string;
  farmAcres: string;
  primaryCrop: MandiCropKey;
  photoUrl: string;
  paymentId: string;
  bankLabel: string;
  checkedProtectionSteps: string[];
}

export interface StorageBookingRecord {
  id: string;
  facilityId: string;
  facilityName: string;
  bagCount: number;
  weightKg: number;
  monthlyCost: number;
  status: 'Requested' | 'Cancelled';
}

export interface MandiLockRecord {
  id: string;
  mandiId: string;
  mandiName: string;
  crop: MandiCropKey;
  pricePerQuintal: number;
  priceLabel: string;
  paymentTerm: string;
  status: 'Locked' | 'Cancelled';
}

export interface TransportBookingRecord {
  id: string;
  vehicleId: string;
  vehicleName: string;
  distanceKm: number;
  ratePerKm: number;
  estimatedCost: number;
  status: 'Requested' | 'Cancelled';
}

export interface CloudSaleRecord extends Omit<SaleRecord, 'id'> {
  id: string;
}

const VALID_CROPS: MandiCropKey[] = ['wheat', 'paddy', 'mustard', 'maize', 'chickpea'];

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function sanitizeCrop(crop: string): MandiCropKey {
  return VALID_CROPS.includes(crop as MandiCropKey) ? (crop as MandiCropKey) : 'wheat';
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureFarmerProfile(
  uid: string,
  defaults: { name?: string | null; photoUrl?: string | null }
): Promise<{ isNewFarmer: boolean }> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const safeName = clampString(defaults.name || 'Farmer', 100) || 'Farmer';
      const safePhoto = clampString(defaults.photoUrl || '', 500);
      await setDoc(ref, {
        uid,
        name: safeName,
        phone: '',
        village: 'Karnal, Haryana',
        farmAcres: '',
        primaryCrop: 'wheat',
        photoUrl: safePhoto,
        paymentId: '',
        bankLabel: '',
        checkedProtectionSteps: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { isNewFarmer: true };
    }
    return { isNewFarmer: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return { isNewFarmer: false };
  }
}

export async function updateFarmerProfileInDb(
  uid: string,
  updates: {
    name: string;
    phone: string;
    village: string;
    farmAcres: string;
    primaryCrop: MandiCropKey;
    photoUrl: string;
    paymentId: string;
    bankLabel: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: clampString(updates.name || 'Farmer', 100) || 'Farmer',
      phone: clampString(updates.phone, 30),
      village: clampString(updates.village, 120),
      farmAcres: clampString(updates.farmAcres, 20),
      primaryCrop: sanitizeCrop(updates.primaryCrop),
      photoUrl: clampString(updates.photoUrl, 500),
      paymentId: clampString(updates.paymentId, 100),
      bankLabel: clampString(updates.bankLabel, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProtectionChecklistInDb(
  uid: string,
  steps: string[]
): Promise<void> {
  const path = `users/${uid}`;
  const bounded = steps
    .map((s) => clampString(s, 60))
    .filter(Boolean)
    .slice(0, 10);
  try {
    await updateDoc(doc(db, 'users', uid), {
      checkedProtectionSteps: bounded,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Sales (Payment Ledger) ---
export async function addSaleToDb(
  uid: string,
  record: { crop: string; buyer: string; amount: number; status: 'Pending' | 'Paid' }
): Promise<void> {
  const id = makeDocId('sale');
  const path = `users/${uid}/sales/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'sales', id), {
      ownerId: uid,
      crop: clampString(record.crop, 120),
      buyer: clampString(record.buyer, 140),
      amount: Math.min(100000000, Math.max(1, Number(record.amount))),
      status: record.status === 'Paid' ? 'Paid' : 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markSalePaidInDb(uid: string, saleId: string): Promise<void> {
  const path = `users/${uid}/sales/${saleId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'sales', saleId), {
      status: 'Paid',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSaleFromDb(uid: string, saleId: string): Promise<void> {
  const path = `users/${uid}/sales/${saleId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sales', saleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Online Transactions ---
export async function addTransactionToDb(
  uid: string,
  txn: Omit<OnlineTransaction, 'id' | 'source'>
): Promise<void> {
  const id = makeDocId('txn');
  const path = `users/${uid}/transactions/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'transactions', id), {
      ownerId: uid,
      title: clampString(txn.title, 140),
      counterparty: clampString(txn.counterparty, 140),
      amount: Math.min(100000000, Math.max(1, Number(txn.amount))),
      direction: txn.direction === 'paid' ? 'paid' : 'received',
      method: txn.method === 'Bank Transfer' ? 'Bank Transfer' : 'UPI',
      referenceId: clampString(txn.referenceId || `REF${Date.now()}`, 80),
      date: clampString(txn.date || new Date().toISOString().slice(0, 10), 30),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTransactionFromDb(uid: string, txnId: string): Promise<void> {
  const path = `users/${uid}/transactions/${txnId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', txnId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Notes (Pending Billing & Desired Things) ---
export async function addNoteToDb(
  uid: string,
  note: {
    category: ProfileNoteCategory;
    text: string;
    amount?: number;
    dueOrTarget?: string;
  }
): Promise<void> {
  const id = makeDocId('note');
  const path = `users/${uid}/notes/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'notes', id), {
      ownerId: uid,
      category: note.category === 'desired_thing' ? 'desired_thing' : 'pending_billing',
      text: clampString(note.text, 300),
      amount:
        note.amount && Number.isFinite(note.amount) && note.amount > 0
          ? Math.min(100000000, Number(note.amount))
          : 0,
      dueOrTarget: clampString(note.dueOrTarget || '', 80),
      done: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleNoteDoneInDb(
  uid: string,
  noteId: string,
  done: boolean
): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notes', noteId), {
      done,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function editNoteInDb(
  uid: string,
  noteId: string,
  updates: { text: string; amount?: number; dueOrTarget?: string }
): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'notes', noteId), {
      text: clampString(updates.text, 300),
      amount:
        updates.amount && Number.isFinite(updates.amount) && updates.amount > 0
          ? Math.min(100000000, Number(updates.amount))
          : 0,
      dueOrTarget: clampString(updates.dueOrTarget || '', 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNoteFromDb(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Storage Bookings ---
export async function createStorageBookingInDb(
  uid: string,
  booking: {
    facilityId: string;
    facilityName: string;
    bagCount: number;
    weightKg: number;
    monthlyCost: number;
  }
): Promise<void> {
  const id = makeDocId('stbk');
  const path = `users/${uid}/storageBookings/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'storageBookings', id), {
      ownerId: uid,
      facilityId: clampString(booking.facilityId, 80),
      facilityName: clampString(booking.facilityName, 140),
      bagCount: Math.min(10000, Math.max(1, Math.round(booking.bagCount))),
      weightKg: Math.min(500000, Math.max(1, Math.round(booking.weightKg))),
      monthlyCost: Math.min(10000000, Math.max(1, Math.round(booking.monthlyCost))),
      status: 'Requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelStorageBookingInDb(uid: string, bookingId: string): Promise<void> {
  const path = `users/${uid}/storageBookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'storageBookings', bookingId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Mandi Rate Locks ---
export async function createMandiLockInDb(
  uid: string,
  lock: {
    mandiId: string;
    mandiName: string;
    crop: MandiCropKey;
    pricePerQuintal: number;
    priceLabel: string;
    paymentTerm: string;
  }
): Promise<void> {
  const id = makeDocId('mlock');
  const path = `users/${uid}/mandiLocks/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'mandiLocks', id), {
      ownerId: uid,
      mandiId: clampString(lock.mandiId, 80),
      mandiName: clampString(lock.mandiName, 140),
      crop: sanitizeCrop(lock.crop),
      pricePerQuintal: Math.min(1000000, Math.max(1, Number(lock.pricePerQuintal))),
      priceLabel: clampString(lock.priceLabel, 60),
      paymentTerm: clampString(lock.paymentTerm, 80),
      status: 'Locked',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelMandiLockInDb(uid: string, lockId: string): Promise<void> {
  const path = `users/${uid}/mandiLocks/${lockId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'mandiLocks', lockId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Transport Bookings ---
export async function createTransportBookingInDb(
  uid: string,
  booking: {
    vehicleId: string;
    vehicleName: string;
    distanceKm: number;
    ratePerKm: number;
    estimatedCost: number;
  }
): Promise<void> {
  const id = makeDocId('trbk');
  const path = `users/${uid}/transportBookings/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'transportBookings', id), {
      ownerId: uid,
      vehicleId: clampString(booking.vehicleId, 60),
      vehicleName: clampString(booking.vehicleName, 100),
      distanceKm: Math.min(2000, Math.max(1, Number(booking.distanceKm))),
      ratePerKm: Math.min(10000, Math.max(1, Number(booking.ratePerKm))),
      estimatedCost: Math.min(10000000, Math.max(1, Number(booking.estimatedCost))),
      status: 'Requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelTransportBookingInDb(
  uid: string,
  bookingId: string
): Promise<void> {
  const path = `users/${uid}/transportBookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'transportBookings', bookingId), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Real-Time Subscriptions (Scoped to Verified Owner, Bounded with limit) ---
export interface FarmerSubscriptionsCallbacks {
  onProfile: (profile: CloudFarmerProfile) => void;
  onSales: (sales: CloudSaleRecord[]) => void;
  onTransactions: (transactions: OnlineTransaction[]) => void;
  onNotes: (notes: ProfileNote[]) => void;
  onStorageBookings: (bookings: StorageBookingRecord[]) => void;
  onMandiLocks: (locks: MandiLockRecord[]) => void;
  onTransportBookings: (bookings: TransportBookingRecord[]) => void;
}

export function subscribeToFarmerDatabase(
  uid: string,
  callbacks: FarmerSubscriptionsCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  // 1. Profile doc
  const userPath = `users/${uid}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        callbacks.onProfile({
          uid,
          name: String(d.name ?? 'Farmer'),
          phone: String(d.phone ?? ''),
          village: String(d.village ?? ''),
          farmAcres: String(d.farmAcres ?? ''),
          primaryCrop: sanitizeCrop(String(d.primaryCrop ?? 'wheat')),
          photoUrl: String(d.photoUrl ?? ''),
          paymentId: String(d.paymentId ?? ''),
          bankLabel: String(d.bankLabel ?? ''),
          checkedProtectionSteps: Array.isArray(d.checkedProtectionSteps)
            ? d.checkedProtectionSteps.filter((x): x is string => typeof x === 'string')
            : [],
        });
      },
      (error) => handleFirestoreError(error, OperationType.GET, userPath)
    )
  );

  // 2. Sales subcollection
  const salesPath = `users/${uid}/sales`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'sales'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: CloudSaleRecord[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              crop: String(d.crop ?? ''),
              buyer: String(d.buyer ?? ''),
              amount: Number(d.amount ?? 0),
              status: (d.status === 'Paid' ? 'Paid' : 'Pending') as 'Paid' | 'Pending',
              createdAt: d.createdAt?.toDate?.()?.toISOString?.() ?? '',
            };
          })
          .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
        callbacks.onSales(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, salesPath)
    )
  );

  // 3. Online Transactions subcollection
  const txnsPath = `users/${uid}/transactions`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'users', uid, 'transactions'),
        where('ownerId', '==', uid),
        limit(50)
      ),
      (snap) => {
        const list: OnlineTransaction[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title ?? ''),
              counterparty: String(d.counterparty ?? ''),
              amount: Number(d.amount ?? 0),
              direction: (d.direction === 'paid' ? 'paid' : 'received') as 'received' | 'paid',
              method: (d.method === 'Bank Transfer' ? 'Bank Transfer' : 'UPI') as
                | 'UPI'
                | 'Bank Transfer',
              referenceId: String(d.referenceId ?? ''),
              date: String(d.date ?? ''),
              source: 'manual' as const,
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date));
        callbacks.onTransactions(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, txnsPath)
    )
  );

  // 4. Notes subcollection
  const notesPath = `users/${uid}/notes`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'notes'), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        const list: ProfileNote[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            const amt = Number(d.amount ?? 0);
            return {
              id: docSnap.id,
              category: (d.category === 'desired_thing'
                ? 'desired_thing'
                : 'pending_billing') as ProfileNoteCategory,
              text: String(d.text ?? ''),
              amount: amt > 0 ? amt : undefined,
              dueOrTarget: String(d.dueOrTarget ?? '') || undefined,
              done: Boolean(d.done),
              createdAt: d.createdAt?.toDate?.()?.toISOString?.()?.slice(0, 10) ?? '',
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callbacks.onNotes(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, notesPath)
    )
  );

  // 5. Storage Bookings subcollection
  const storagePath = `users/${uid}/storageBookings`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'users', uid, 'storageBookings'),
        where('ownerId', '==', uid),
        limit(30)
      ),
      (snap) => {
        const list: StorageBookingRecord[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            facilityId: String(d.facilityId ?? ''),
            facilityName: String(d.facilityName ?? ''),
            bagCount: Number(d.bagCount ?? 0),
            weightKg: Number(d.weightKg ?? 0),
            monthlyCost: Number(d.monthlyCost ?? 0),
            status: (d.status === 'Cancelled' ? 'Cancelled' : 'Requested') as
              | 'Requested'
              | 'Cancelled',
          };
        });
        callbacks.onStorageBookings(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, storagePath)
    )
  );

  // 6. Mandi Locks subcollection
  const mandiPath = `users/${uid}/mandiLocks`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'mandiLocks'), where('ownerId', '==', uid), limit(30)),
      (snap) => {
        const list: MandiLockRecord[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            mandiId: String(d.mandiId ?? ''),
            mandiName: String(d.mandiName ?? ''),
            crop: sanitizeCrop(String(d.crop ?? 'wheat')),
            pricePerQuintal: Number(d.pricePerQuintal ?? 0),
            priceLabel: String(d.priceLabel ?? ''),
            paymentTerm: String(d.paymentTerm ?? ''),
            status: (d.status === 'Cancelled' ? 'Cancelled' : 'Locked') as
              | 'Locked'
              | 'Cancelled',
          };
        });
        callbacks.onMandiLocks(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, mandiPath)
    )
  );

  // 7. Transport Bookings subcollection
  const transportPath = `users/${uid}/transportBookings`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, 'users', uid, 'transportBookings'),
        where('ownerId', '==', uid),
        limit(30)
      ),
      (snap) => {
        const list: TransportBookingRecord[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            vehicleId: String(d.vehicleId ?? ''),
            vehicleName: String(d.vehicleName ?? ''),
            distanceKm: Number(d.distanceKm ?? 0),
            ratePerKm: Number(d.ratePerKm ?? 0),
            estimatedCost: Number(d.estimatedCost ?? 0),
            status: (d.status === 'Cancelled' ? 'Cancelled' : 'Requested') as
              | 'Requested'
              | 'Cancelled',
          };
        });
        callbacks.onTransportBookings(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, transportPath)
    )
  );

  return () => {
    unsubs.forEach((unsub) => unsub());
  };
}
