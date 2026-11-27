import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import type { GenderOption, UserProfile } from '../types';
import { sanitizeString } from '../utils/bookingLogic';
import { handleFirestoreError, OperationType } from '../utils/firestoreError';

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !db) return null;
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(
  user: User,
  overrides?: { fullName?: string; phone?: string }
): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !db || !user.emailVerified) return null;
  const ref = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return existing.data() as UserProfile;
    }
    const fullName = sanitizeString(
      overrides?.fullName || user.displayName || user.email?.split('@')[0] || 'Patient User',
      100
    );
    const payload = {
      uid: user.uid,
      fullName: fullName.length >= 2 ? fullName : 'Patient User',
      email: sanitizeString(user.email || '', 160),
      phone: sanitizeString(overrides?.phone || user.phoneNumber || '', 25),
      age: '',
      gender: '' as GenderOption,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return { ...payload, createdAt: new Date(), updatedAt: new Date() };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { fullName: string; phone: string; age?: string; gender?: GenderOption }
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const path = `users/${uid}`;
  const cleanName = sanitizeString(updates.fullName, 100);
  if (cleanName.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: cleanName,
      phone: sanitizeString(updates.phone, 25),
      age: sanitizeString(updates.age ?? '', 10),
      gender: updates.gender ?? '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAllUsers(maxCount = 200): Promise<UserProfile[]> {
  if (!isFirebaseConfigured || !db) return [];
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
