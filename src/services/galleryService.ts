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
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, isFirebaseConfigured, storage } from '../config/firebase';
import { DEFAULT_GALLERY_ITEMS } from '../config/businessConfig';
import type { GalleryItem } from '../types';
import { sanitizeString } from '../utils/bookingLogic';
import { handleFirestoreError, OperationType } from '../utils/firestoreError';

export function subscribeGallery(
  onData: (items: GalleryItem[], fromFirestore: boolean) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onData(DEFAULT_GALLERY_ITEMS, false);
    return () => {};
  }
  const path = 'gallery';
  const galleryQuery = query(collection(db, path), limit(200));
  return onSnapshot(
    galleryQuery,
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_GALLERY_ITEMS, false);
        return;
      }
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GalleryItem, 'id'>),
      }));
      onData(items, true);
    },
    () => {
      onData(DEFAULT_GALLERY_ITEMS, false);
    }
  );
}

export async function createGalleryItem(
  input: Omit<GalleryItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const id = `gal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `gallery/${id}`;
  const payload = {
    title: sanitizeString(input.title, 150),
    caption: sanitizeString(input.caption, 500),
    category: input.category,
    mediaType: input.mediaType,
    mediaUrl: sanitizeString(input.mediaUrl, 600),
    isIllustrativeDemo: Boolean(input.isIllustrativeDemo),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'gallery', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGalleryItem(
  itemId: string,
  updates: Pick<GalleryItem, 'title' | 'caption' | 'category' | 'mediaType' | 'mediaUrl' | 'isIllustrativeDemo'>
): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const path = `gallery/${itemId}`;
  try {
    await updateDoc(doc(db, 'gallery', itemId), {
      title: sanitizeString(updates.title, 150),
      caption: sanitizeString(updates.caption, 500),
      category: updates.category,
      mediaType: updates.mediaType,
      mediaUrl: sanitizeString(updates.mediaUrl, 600),
      isIllustrativeDemo: Boolean(updates.isIllustrativeDemo),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGalleryItem(itemId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const path = `gallery/${itemId}`;
  try {
    await deleteDoc(doc(db, 'gallery', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultGalleryToFirestore(): Promise<void> {
  if (!isFirebaseConfigured || !db) throw new Error('Firebase is not configured.');
  const batch = writeBatch(db);
  for (const item of DEFAULT_GALLERY_ITEMS) {
    batch.set(doc(db, 'gallery', item.id), {
      title: item.title,
      caption: item.caption,
      category: item.category,
      mediaType: item.mediaType,
      mediaUrl: item.mediaUrl,
      isIllustrativeDemo: item.isIllustrativeDemo,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'gallery');
  }
}

export async function uploadMediaToStorage(
  file: File,
  folder: 'gallery' | 'services' | 'branding' = 'gallery'
): Promise<string> {
  if (!storage) {
    throw new Error('Firebase Storage is not configured. Please paste an external media URL instead.');
  }
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `public/${folder}/${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}
