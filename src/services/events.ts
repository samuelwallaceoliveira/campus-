import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '@/lib/firebase';
import type { CampusEvent } from '@/types';

export function subscribeToEvents(
  callback: (events: CampusEvent[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const eventsQuery = query(
    collection(db, 'events'),
    where('status', '==', 'published'),
    orderBy('startsAt', 'asc'),
    limit(40),
  );
  return onSnapshot(
    eventsQuery,
    (snapshot) => callback(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as CampusEvent)),
    (error) => onError?.(error),
  );
}

export async function grantTestOrganizer() {
  if (
    !__DEV__ ||
    process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS !== 'true'
  ) {
    throw new Error('Disponível somente no ambiente de testes.');
  }

  const callable = httpsCallable<
    Record<string, never>,
    { success: boolean; message: string }
  >(functions, 'grantTestOrganizer');

  return callable({});
}



export async function registerForEvent(eventId: string) {
  const callable = httpsCallable<{ eventId: string }, { ok: boolean }>(functions, 'registerForEvent');
  return callable({ eventId });
}

export async function cancelRegistration(eventId: string) {
  const callable = httpsCallable<{ eventId: string }, { ok: boolean }>(functions, 'cancelRegistration');
  return callable({ eventId });
}

export async function createEvent(input: {
  title: string;
  description: string;
  category: string;
  location: string;
  startsAtISO: string;
  capacity: number;
  speaker?: string;
}) {
  const callable = httpsCallable(functions, 'createEvent');
  return callable(input);
}

export function eventDocument(eventId: string) {
  return doc(db, 'events', eventId);
}
