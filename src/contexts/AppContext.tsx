import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  isFirebaseConfigured,
  subscribeFirestoreConnection,
} from '../config/firebase';
import {
  DEFAULT_BUSINESS_SETTINGS,
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_SERVICES,
} from '../config/businessConfig';
import {
  checkIsAdmin,
  completeGoogleRedirectIfPending,
  reloadCurrentUserSession,
} from '../services/authService';
import { ensureUserProfile, getUserProfile } from '../services/userService';
import { subscribeServices, seedDefaultServicesToFirestore } from '../services/serviceService';
import { subscribeGallery, seedDefaultGalleryToFirestore } from '../services/galleryService';
import { subscribeBusinessSettings, saveBusinessSettings } from '../services/settingsService';
import type { BusinessSettings, DiagnosticService, GalleryItem, UserProfile } from '../types';

interface AppContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  firebaseConfigured: boolean;
  firestoreOffline: boolean;
  services: DiagnosticService[];
  servicesFromFirestore: boolean;
  gallery: GalleryItem[];
  galleryFromFirestore: boolean;
  settings: BusinessSettings;
  settingsFromFirestore: boolean;
  refreshUserProfile: () => Promise<void>;
  refreshAuthSession: () => Promise<boolean>;
  initializeDemoDataInFirestore: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [firestoreOffline, setFirestoreOffline] = useState(false);

  const [services, setServices] = useState<DiagnosticService[]>(DEFAULT_SERVICES);
  const [servicesFromFirestore, setServicesFromFirestore] = useState(false);

  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY_ITEMS);
  const [galleryFromFirestore, setGalleryFromFirestore] = useState(false);

  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [settingsFromFirestore, setSettingsFromFirestore] = useState(false);

  useEffect(() => {
    return subscribeFirestoreConnection((state) => {
      setFirestoreOffline(state === 'offline');
    });
  }, []);

  const refreshUserProfile = useCallback(async () => {
    if (!auth?.currentUser) {
      setUserProfile(null);
      return;
    }
    try {
      const profile = await getUserProfile(auth.currentUser.uid);
      setUserProfile(profile);
    } catch {
      // Keep current state if offline or rules reject unverified email
    }
  }, []);

  const refreshAuthSession = useCallback(async (): Promise<boolean> => {
    const refreshed = await reloadCurrentUserSession();
    setUser(refreshed);
    if (!refreshed) {
      setIsAdmin(false);
      return false;
    }
    const adminStatus = await checkIsAdmin(refreshed);
    setIsAdmin(adminStatus);
    if (adminStatus) {
      void ensureUserProfile(refreshed)
        .then((profile) => setUserProfile(profile))
        .catch(() => {});
    }
    return adminStatus;
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }
    void completeGoogleRedirectIfPending();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const adminStatus = await checkIsAdmin(firebaseUser);
        setIsAdmin(adminStatus);
        setAuthReady(true);
        const onAdminRoute =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
        if (!onAdminRoute || adminStatus) {
          void ensureUserProfile(firebaseUser)
            .then((profile) => setUserProfile(profile))
            .catch(() => setUserProfile(null));
        } else {
          setUserProfile(null);
        }
      } else {
        setIsAdmin(false);
        setUserProfile(null);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsubServices = subscribeServices((data, fromFs) => {
      setServices(data);
      setServicesFromFirestore(fromFs);
    }, isAdmin);
    return () => {
      unsubServices();
    };
  }, [isAdmin]);

  useEffect(() => {
    const unsubGallery = subscribeGallery((data, fromFs) => {
      setGallery(data);
      setGalleryFromFirestore(fromFs);
    });
    const unsubSettings = subscribeBusinessSettings((data, fromFs) => {
      setSettings(data);
      setSettingsFromFirestore(fromFs);
    });
    return () => {
      unsubGallery();
      unsubSettings();
    };
  }, []);

  const initializeDemoDataInFirestore = useCallback(async () => {
    if (!isAdmin) {
      throw new Error('Only authorized administrators can initialize Firestore data.');
    }
    if (!servicesFromFirestore) {
      await seedDefaultServicesToFirestore();
    }
    if (!galleryFromFirestore) {
      await seedDefaultGalleryToFirestore();
    }
    if (!settingsFromFirestore) {
      await saveBusinessSettings(DEFAULT_BUSINESS_SETTINGS);
    }
  }, [isAdmin, servicesFromFirestore, galleryFromFirestore, settingsFromFirestore]);

  return (
    <AppContext.Provider
      value={{
        user,
        userProfile,
        isAdmin,
        authReady,
        firebaseConfigured: isFirebaseConfigured,
        firestoreOffline,
        services,
        servicesFromFirestore,
        gallery,
        galleryFromFirestore,
        settings,
        settingsFromFirestore,
        refreshUserProfile,
        refreshAuthSession,
        initializeDemoDataInFirestore,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
