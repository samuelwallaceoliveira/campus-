
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getApp, getApps, initializeApp } from 'firebase/app';

import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
  connectAuthEmulator,
} from 'firebase/auth';

import {
  getFirestore,
  connectFirestoreEmulator,
} from 'firebase/firestore';

import {
  getFunctions,
  connectFunctionsEmulator,
} from 'firebase/functions';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || 'missing-api-key',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || 'missing.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'missing-project',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || 'missing-project.appspot.com',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '1:000000000000:web:missing',
};

const hasFirebaseConfig = Boolean(
  process.env.EXPO_PUBLIC_FIREBASE_API_KEY &&
  process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN &&
  process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID &&
  process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET &&
  process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID &&
  process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
);

export const firebaseConfigured = hasFirebaseConfig;

// 1. Inicializa o Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// 2. Inicializa Authentication com persistência
let authInstance: Auth;

try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  // Recupera a instância caso ela já tenha sido inicializada
  authInstance = getAuth(app);
}

// 3. Inicializa Firestore
export const db = getFirestore(app);

// 4. Inicializa Cloud Functions
export const functions = getFunctions(app, 'southamerica-east1');

// 5. Inicializa Authentication exportado
export const auth = authInstance;

// 6. Conecta aos emuladores somente quando solicitado
const useEmulators =
  __DEV__ &&
  process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === 'true';

if (useEmulators) {
  connectAuthEmulator(auth, 'http://192.168.3.16:9099');
  connectFirestoreEmulator(db, '192.168.3.16', 8080);
  connectFunctionsEmulator(functions, '192.168.3.16', 5001);

  console.log('Campus+ conectado aos emuladores Firebase.');
}
