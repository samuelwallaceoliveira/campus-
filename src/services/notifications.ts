import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function enablePushNotifications(uid: string): Promise<string | null> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('eventos', {
      name: 'Eventos acadêmicos',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#176B45',
    });
  }

  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== 'granted') return null;
  return saveExpoToken(uid);
}

export async function registerPushTokenIfPermissionGranted(
  uid: string,
): Promise<string | null> {
  try {
    const permission = await Notifications.getPermissionsAsync();

    if (permission.status !== 'granted' || !Device.isDevice) {
      return null;
    }

    return await saveExpoToken(uid);
  } catch (error) {
    console.warn('Não foi possível registrar o Expo Push Token:', error);
    return null;
  }
}

async function saveExpoToken(uid: string): Promise<string | null> {
  // Em simuladores/emuladores algumas configurações não emitem um Expo Push Token.
  if (!Device.isDevice) return null;
  const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId || projectId === 'SUBSTITUA_PELO_PROJECT_ID_DO_EAS') {
    return null;
  }
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  const tokenId = encodeURIComponent(token).replaceAll('.', '%2E');
  await setDoc(
    doc(db, 'users', uid, 'devices', tokenId),
    { expoPushToken: token, platform: Platform.OS, updatedAt: serverTimestamp() },
    { merge: true },
  );
  return token;
}

export async function scheduleEventReminders(
  event: { id: string; title: string; startsAt: Date },
) {
  const permission = await Notifications.getPermissionsAsync();
  if (permission.status !== 'granted') return;

  const now = Date.now();
  const reminders = [
    { offset: 24 * 60 * 60 * 1000, label: 'amanhã' },
    { offset: 60 * 60 * 1000, label: 'em 1 hora' },
  ];

  for (const reminder of reminders) {
    const triggerDate = new Date(event.startsAt.getTime() - reminder.offset);
    if (triggerDate.getTime() <= now) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Lembrete: ${event.title}`,
        body: `Seu evento começa ${reminder.label}. Confira o local e a programação.`,
        data: { eventId: event.id, type: 'reminder' },
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: 'eventos',
      },
    });
  }
}

export async function cancelEventReminders(eventId: string) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const related = scheduled.filter(
    (item) => item.content.data?.eventId === eventId,
  );
  await Promise.all(
    related.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}


/** Cancela apenas os lembretes de eventos que ainda estão agendados neste aparelho. */
export async function cancelAllLocalEventReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const reminders = scheduled.filter((item) => item.content.data?.type === 'reminder');
  await Promise.all(
    reminders.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier)),
  );
}
