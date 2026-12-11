
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { onIdTokenChanged, type User } from 'firebase/auth';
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
    let currentUid: string | null = null;

    const unsubscribeAuth = onIdTokenChanged(
      auth,
      async (nextUser) => {
        const uid = nextUser?.uid ?? null;
        const accountChanged = uid !== currentUid;

        if (accountChanged) {
          unsubscribeProfile?.();
          unsubscribeProfile = undefined;
          currentUid = uid;

          setUser(nextUser);
          setProfile(null);
          setIsOrganizer(false);
        }

        if (!nextUser) {
          setUser(null);
          setProfile(null);
          setIsOrganizer(false);
          setLoading(false);
          return;
        }

        setUser(nextUser);

        try {
          const token = await nextUser.getIdTokenResult();
          setIsOrganizer(token.claims.organizer === true);
        } catch (error) {
          console.error('Erro ao verificar organizador:', error);
          setIsOrganizer(false);
        }

        // Só cria a assinatura quando a conta muda.
        if (!accountChanged || unsubscribeProfile) {
          return;
        }

        setLoading(true);

        unsubscribeProfile = onSnapshot(
          doc(db, 'users', nextUser.uid),
          (snapshot) => {
            if (snapshot.exists()) {
              const nextProfile = {
                uid: nextUser.uid,
                ...snapshot.data(),
              } as UserProfile;

              setProfile(nextProfile);

              if (nextProfile.notificationPreferences?.eventReminders) {
                registerPushTokenIfPermissionGranted(
                  nextUser.uid,
                ).catch((error) => {
                  console.error('Erro ao registrar token:', error);
                });
              }
            } else {
              console.warn(
                'Perfil não encontrado para UID:',
                nextUser.uid,
              );
              setProfile(null);
            }

            setLoading(false);
          },
          (error) => {
            console.error(
              'ERRO AO CARREGAR PERFIL DO FIRESTORE:',
              error.code,
              error.message,
            );

            setProfile(null);
            setLoading(false);
          },
        );
      },
      (error) => {
        console.error('ERRO NA AUTENTICAÇÃO:', error);
        setLoading(false);
      },
    );

    return () => {
      unsubscribeProfile?.();
      unsubscribeAuth();
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      isOrganizer,
    }),
    [user, profile, loading, isOrganizer],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
