import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import { DEFAULT_BUSINESS_SETTINGS } from '../config/businessConfig';
import type { ActivityLog, BusinessSettings } from '../types';
import { sanitizeString } from '../utils/bookingLogic';
import { handleFirestoreError, OperationType } from '../utils/firestoreError';

const SETTINGS_DOC_ID = 'main';

export function subscribeBusinessSettings(
  onData: (settings: BusinessSettings, fromFirestore: boolean) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onData(DEFAULT_BUSINESS_SETTINGS, false);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'businessSettings', SETTINGS_DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_BUSINESS_SETTINGS, false);
        return;
      }
      const data = snap.data() as Partial<BusinessSettings>;
      onData(
        {
          ...DEFAULT_BUSINESS_SETTINGS,
          ...data,
          socialLinks: {
            ...DEFAULT_BUSINESS_SETTINGS.socialLinks,
            ...(data.socialLinks || {}),
          },
        },
        true
      );
    },
    () => {
      onData(DEFAULT_BUSINESS_SETTINGS, false);
    }
  );
}

export async function saveBusinessSettings(settings: BusinessSettings): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const path = `businessSettings/${SETTINGS_DOC_ID}`;
  const cleanBusinessName = sanitizeString(settings.businessName, 120);
  const parsedLat = Number(settings.mapLat);
  const parsedLng = Number(settings.mapLng);
  const safeLat = Number.isFinite(parsedLat) ? Math.max(-90, Math.min(90, parsedLat)) : 12.9716;
  const safeLng = Number.isFinite(parsedLng) ? Math.max(-180, Math.min(180, parsedLng)) : 77.5946;

  const payload = {
    businessName: cleanBusinessName.length >= 2 ? cleanBusinessName : DEFAULT_BUSINESS_SETTINGS.businessName,
    tagline: sanitizeString(settings.tagline || '', 200),
    logoUrl: sanitizeString(settings.logoUrl || '', 500),
    phone: sanitizeString(settings.phone || '', 30),
    whatsappCountryCode: sanitizeString(settings.whatsappCountryCode || '91', 8),
    whatsappNumber: sanitizeString(settings.whatsappNumber || '', 20),
    whatsappBookingTemplate: sanitizeString(settings.whatsappBookingTemplate || '', 1500),
    whatsappConfirmationTemplate: sanitizeString(settings.whatsappConfirmationTemplate || '', 1500),
    email: sanitizeString(settings.email || '', 160),
    address: sanitizeString(settings.address || '', 350),
    openingHours: sanitizeString(settings.openingHours || '', 250),
    googleMapsUrl: sanitizeString(settings.googleMapsUrl || '', 500),
    googleBusinessProfileUrl: sanitizeString(settings.googleBusinessProfileUrl || '', 500),
    googleReviewUrl: sanitizeString(settings.googleReviewUrl || '', 500),
    mapLat: safeLat,
    mapLng: safeLng,
    primaryColor: sanitizeString(settings.primaryColor || '#102C54', 20),
    accentColor: sanitizeString(settings.accentColor || '#1677D2', 20),
    availableDays: (settings.availableDays || []).slice(0, 7).map((d) => sanitizeString(d, 20)),
    timeSlots: (settings.timeSlots || []).slice(0, 30).map((t) => sanitizeString(t, 30)),
    bookingLeadTimeHours: Math.max(0, Math.min(168, Number(settings.bookingLeadTimeHours) || 0)),
    branches: (settings.branches || []).slice(0, 20).map((b) => sanitizeString(b, 120)),
    socialLinks: {
      facebook: sanitizeString(settings.socialLinks?.facebook || '', 300),
      instagram: sanitizeString(settings.socialLinks?.instagram || '', 300),
      linkedin: sanitizeString(settings.socialLinks?.linkedin || '', 300),
      youtube: sanitizeString(settings.socialLinks?.youtube || '', 300),
    },
    trustStripItems: (settings.trustStripItems || []).slice(0, 8).map((item) => sanitizeString(item, 80)),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'businessSettings', SETTINGS_DOC_ID), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function logAdminActivity(entry: {
  action: string;
  targetType: ActivityLog['targetType'];
  targetId: string;
  details: string;
}): Promise<void> {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return;
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `activityLogs/${id}`;
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      actorUid: auth.currentUser.uid,
      actorEmail: sanitizeString(auth.currentUser.email || '', 160),
      action: sanitizeString(entry.action, 100),
      targetType: entry.targetType,
      targetId: sanitizeString(entry.targetId, 128),
      details: sanitizeString(entry.details, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Failed to write activity log:', error, path);
  }
}

export async function listActivityLogs(maxCount = 50): Promise<ActivityLog[]> {
  if (!isFirebaseConfigured || !db) return [];
  const path = 'activityLogs';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ActivityLog, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
