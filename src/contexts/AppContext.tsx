import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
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
import { logAuthEvent } from '../utils/authLogger';
import type { BusinessSettings, DiagnosticService, GalleryItem, UserProfile } from '../types';

interface AppContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  authReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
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
  syncAuthenticatedUser: (firebaseUser: User, knownAdmin?: boolean) => Promise<boolean>;
  initializeDemoDataInFirestore: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [firestoreOffline, setFirestoreOffline] = useState(false);

  const [services, setServices] = useState<DiagnosticService[]>(DEFAULT_SERVICES);
  const [servicesFromFirestore, setServicesFromFirestore] = useState(false);

  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY_ITEMS);
  const [galleryFromFirestore, setGalleryFromFirestore] = useState(false);

  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [settingsFromFirestore, setSettingsFromFirestore] = useState(false);

  const authSeqRef = useRef(0);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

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

  const syncAuthenticatedUser = useCallback(
    async (firebaseUser: User, knownAdmin?: boolean): Promise<boolean> => {
      const seq = ++authSeqRef.current;
      const adminStatus =
        typeof knownAdmin === 'boolean' ? knownAdmin : await checkIsAdmin(firebaseUser, true);
      if (seq !== authSeqRef.current) {
        return adminStatus;
      }

      setUser(firebaseUser);
      setIsAdmin(adminStatus);
      setAuthError(null);
      setAuthReady(true);

      logAuthEvent('auth_state_updated', {
        uid: firebaseUser.uid,
        isAdmin: adminStatus,
        authReady: true,
        source: 'sync',
      });

      const onAdminRoute =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
      if (!onAdminRoute || adminStatus) {
        void ensureUserProfile(firebaseUser)
          .then((profile) => {
            if (seq === authSeqRef.current) {
              setUserProfile(profile);
            }
          })
          .catch(() => {
            if (seq === authSeqRef.current) {
              setUserProfile(null);
            }
          });
      }

      return adminStatus;
    },
    []
  );

  const refreshAuthSession = useCallback(async (): Promise<boolean> => {
    const refreshed = await reloadCurrentUserSession();
    setUser(refreshed);
    if (!refreshed) {
      setIsAdmin(false);
      return false;
    }
    const adminStatus = await checkIsAdmin(refreshed, true);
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

    let cancelled = false;
    let redirectResolved = false;
    let firstAuthStateResolved = false;

    const markReadyIfSettled = () => {
      if (!cancelled && redirectResolved && firstAuthStateResolved) {
        setAuthReady(true);
      }
    };

    void completeGoogleRedirectIfPending().then((redirectResult) => {
      if (cancelled) return;
      if (redirectResult.error) {
        setAuthError(redirectResult.error);
      } else if (redirectResult.user) {
        setAuthError(null);
      }
      redirectResolved = true;
      markReadyIfSettled();
    });

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      const seq = ++authSeqRef.current;

      if (firebaseUser) {
        const adminStatus = await checkIsAdmin(firebaseUser);
        if (cancelled || seq !== authSeqRef.current) return;

        setUser(firebaseUser);
        setIsAdmin(adminStatus);
        setAuthError(null);
        firstAuthStateResolved = true;
        markReadyIfSettled();

        logAuthEvent('auth_state_updated', {
          uid: firebaseUser.uid,
          isAdmin: adminStatus,
          authReady: redirectResolved,
          source: 'onAuthStateChanged',
        });

        const onAdminRoute =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
        if (!onAdminRoute || adminStatus) {
          void ensureUserProfile(firebaseUser)
            .then((profile) => {
              if (!cancelled && seq === authSeqRef.current) {
                setUserProfile(profile);
              }
            })
            .catch(() => {
              if (!cancelled && seq === authSeqRef.current) {
                setUserProfile(null);
              }
            });
        } else {
          setUserProfile(null);
        }
      } else {
        if (cancelled || seq !== authSeqRef.current) return;
        setUser(null);
        setIsAdmin(false);
        setUserProfile(null);
        firstAuthStateResolved = true;
        markReadyIfSettled();

        logAuthEvent('auth_state_updated', {
          uid: null,
          isAdmin: false,
          authReady: redirectResolved,
          source: 'onAuthStateChanged',
        });
      }
    });

    return () => {
      cancelled = true;
      unsub();
    };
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
        authError,
        clearAuthError,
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
        syncAuthenticatedUser,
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
