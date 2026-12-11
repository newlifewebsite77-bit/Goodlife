import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { DEFAULT_SERVICES } from '../config/businessConfig';
import type { DiagnosticService } from '../types';
import { sanitizeString } from '../utils/bookingLogic';
import { handleFirestoreError, OperationType } from '../utils/firestoreError';

export function subscribeServices(
  onData: (services: DiagnosticService[], fromFirestore: boolean) => void,
  includeInactive = false
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onData(DEFAULT_SERVICES, false);
    return () => {};
  }
  const path = 'services';
  const servicesQuery = includeInactive
    ? query(collection(db, path), limit(200))
    : query(collection(db, path), where('active', '==', true), limit(200));

  return onSnapshot(
    servicesQuery,
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_SERVICES, false);
        return;
      }
      const rows = snapshot.docs.map((d) => ({
        ...(d.data() as DiagnosticService),
        id: d.id,
      }));
      onData(rows, true);
    },
    (error) => {
      console.warn('Unable to read services from Firestore, falling back to demo catalogue:', error);
      onData(DEFAULT_SERVICES, false);
    }
  );
}

export function slugifyServiceId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || `test-${Date.now()}`;
}

export async function createDiagnosticService(
  input: Omit<DiagnosticService, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const id = input.id ? sanitizeString(input.id, 128) : `${slugifyServiceId(input.name)}-${Date.now().toString(36).slice(-4)}`;
  const path = `services/${id}`;
  const payload = {
    id,
    name: sanitizeString(input.name, 150),
    category: input.category,
    description: sanitizeString(input.description, 1000),
    price: Math.max(0, Math.min(500000, Number(input.price) || 0)),
    imageUrl: sanitizeString(input.imageUrl, 500),
    estimatedDuration: sanitizeString(input.estimatedDuration, 80),
    preparationInfo: sanitizeString(input.preparationInfo, 600),
    homeCollectionEligible: Boolean(input.homeCollectionEligible),
    featured: Boolean(input.featured),
    active: Boolean(input.active),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'services', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDiagnosticService(
  service: DiagnosticService
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const path = `services/${service.id}`;
  try {
    await updateDoc(doc(db, 'services', service.id), {
      name: sanitizeString(service.name, 150),
      category: service.category,
      description: sanitizeString(service.description, 1000),
      price: Math.max(0, Math.min(500000, Number(service.price) || 0)),
      imageUrl: sanitizeString(service.imageUrl, 500),
      estimatedDuration: sanitizeString(service.estimatedDuration, 80),
      preparationInfo: sanitizeString(service.preparationInfo, 600),
      homeCollectionEligible: Boolean(service.homeCollectionEligible),
      featured: Boolean(service.featured),
      active: Boolean(service.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDiagnosticService(serviceId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultServicesToFirestore(): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const batch = writeBatch(db);
  for (const svc of DEFAULT_SERVICES) {
    batch.set(doc(db, 'services', svc.id), {
      id: svc.id,
      name: svc.name,
      category: svc.category,
      description: svc.description,
      price: svc.price,
      imageUrl: svc.imageUrl,
      estimatedDuration: svc.estimatedDuration,
      preparationInfo: svc.preparationInfo,
      homeCollectionEligible: svc.homeCollectionEligible,
      featured: svc.featured,
      active: svc.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'services');
  }
}
