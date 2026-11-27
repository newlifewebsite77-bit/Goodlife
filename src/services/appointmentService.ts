import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';
import type { Appointment, AppointmentStatus, ContactInquiry, DiagnosticService, GenderOption } from '../types';
import {
  generateBookingId,
  sanitizeString,
  type BookingFormValues,
} from '../utils/bookingLogic';
import { handleFirestoreError, OperationType } from '../utils/firestoreError';

export async function createAppointment(
  values: BookingFormValues,
  selectedService: DiagnosticService
): Promise<Appointment> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase Firestore is not configured. Please complete Firebase setup.');
  }

  const bookingId = generateBookingId();
  const docId = bookingId.toLowerCase();
  const currentUser = auth?.currentUser;
  const userId = currentUser && currentUser.emailVerified ? currentUser.uid : '';

  const payload = {
    bookingId,
    userId,
    customerName: sanitizeString(values.customerName, 100),
    phone: sanitizeString(values.phone, 25),
    email: sanitizeString(values.email, 160),
    serviceId: sanitizeString(selectedService.id, 128),
    serviceName: sanitizeString(selectedService.name, 150),
    serviceCategory: sanitizeString(selectedService.category, 80),
    // Snapshot price at booking time so later price edits never alter historical bookings
    priceAtBooking: Number(selectedService.price) || 0,
    appointmentDate: sanitizeString(values.appointmentDate, 20),
    appointmentTime: sanitizeString(values.appointmentTime, 30),
    age: sanitizeString(values.age, 10),
    gender: (values.gender || '') as GenderOption,
    branch: sanitizeString(values.branch, 120),
    homeCollection: Boolean(values.homeCollection),
    additionalMessage: sanitizeString(values.additionalMessage, 500),
    status: 'Pending' as AppointmentStatus,
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const path = `appointments/${docId}`;
  try {
    await setDoc(doc(db, 'appointments', docId), payload);
    return {
      ...payload,
      id: docId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeUserAppointments(
  uid: string,
  onData: (appointments: Appointment[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db || !uid) {
    onData([]);
    return () => {};
  }
  const path = 'appointments';
  const q = query(
    collection(db, path),
    where('userId', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Appointment, 'id'>),
      }));
      rows.sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export function subscribeAllAppointments(
  onData: (appointments: Appointment[]) => void,
  onError?: (err: Error) => void,
  maxCount = 500
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }
  const path = 'appointments';
  const q = query(
    collection(db, path),
    orderBy('createdAt', 'desc'),
    limit(maxCount)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Appointment, 'id'>),
      }));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    }
  );
}

export async function requestAppointmentCancellation(appointmentId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const path = `appointments/${appointmentId}`;
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), {
      status: 'Cancellation Requested',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppointmentByAdmin(
  appointmentId: string,
  updates: {
    status?: AppointmentStatus;
    appointmentDate?: string;
    appointmentTime?: string;
    adminNotes?: string;
    branch?: string;
  }
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const path = `appointments/${appointmentId}`;
  const cleanPayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status !== undefined) cleanPayload.status = updates.status;
  if (updates.appointmentDate !== undefined) {
    cleanPayload.appointmentDate = sanitizeString(updates.appointmentDate, 20);
  }
  if (updates.appointmentTime !== undefined) {
    cleanPayload.appointmentTime = sanitizeString(updates.appointmentTime, 30);
  }
  if (updates.adminNotes !== undefined) {
    cleanPayload.adminNotes = sanitizeString(updates.adminNotes, 1000);
  }
  if (updates.branch !== undefined) {
    cleanPayload.branch = sanitizeString(updates.branch, 120);
  }

  try {
    await updateDoc(doc(db, 'appointments', appointmentId), cleanPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAppointmentByAdmin(appointmentId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const path = `appointments/${appointmentId}`;
  try {
    await deleteDoc(doc(db, 'appointments', appointmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitContactInquiry(input: {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
}): Promise<ContactInquiry> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
  const id = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `contactInquiries/${id}`;
  const payload = {
    name: sanitizeString(input.name, 100),
    phone: sanitizeString(input.phone, 25),
    email: sanitizeString(input.email, 160),
    subject: sanitizeString(input.subject || 'General Diagnostic Enquiry', 120),
    message: sanitizeString(input.message, 1000),
    status: 'New' as const,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'contactInquiries', id), payload);
    return { ...payload, id, createdAt: new Date() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
