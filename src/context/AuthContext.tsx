import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserProfile } from '@/types';
import { registerPushTokenIfPermissionGranted } from '@/services/notifications';

type AuthContextValue = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isOrganizer: boolean;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  isOrganizer: false,
});

export function AuthProvider({ children }: React.PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOrganizer, setIsOrganizer] = useState(false);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined;
    const unsubscribeAuth = onAuthStateChanged(auth, async (nextUser) => {
      unsubscribeProfile?.();
      setUser(nextUser);
      setProfile(null);
      setIsOrganizer(false);
      if (!nextUser) {
        setLoading(false);
        return;
      }

      try {
        const token = await nextUser.getIdTokenResult();
        setIsOrganizer(token.claims.organizer === true);
      } catch {
        setIsOrganizer(false);
      }

      unsubscribeProfile = onSnapshot(
        doc(db, 'users', nextUser.uid),
        (snapshot) => {
          if (snapshot.exists()) {
            const nextProfile = { uid: nextUser.uid, ...snapshot.data() } as UserProfile;
            setProfile(nextProfile);
            if (nextProfile.notificationPreferences?.eventReminders) {
              registerPushTokenIfPermissionGranted(nextUser.uid).catch(() => undefined);
            }
          }
          setLoading(false);
        },
        () => setLoading(false),
      );
    });

    return () => {
      unsubscribeProfile?.();
      unsubscribeAuth();
    };
  }, []);

  const value = useMemo(
    () => ({ user, profile, loading, isOrganizer }),
    [user, profile, loading, isOrganizer],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
