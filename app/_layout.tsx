import React, { useEffect, useRef } from 'react';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { AuthProvider } from '@/context/AuthContext';
import { colors } from '@/theme/colors';

function NotificationNavigation() {
  const router = useRouter();
  const handledResponses = useRef(new Set<string>());
  useEffect(() => {
    const openResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const responseKey = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (handledResponses.current.has(responseKey)) return;
      handledResponses.current.add(responseKey);
      Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
      const data = response.notification.request.content.data as { eventId?: string };
      if (typeof data?.eventId === 'string' && data.eventId.length > 0) {
        router.push({ pathname: '/evento/[id]', params: { id: data.eventId } });
      } else {
        router.push('/(tabs)/avisos');
      }
    };
    const subscription = Notifications.addNotificationResponseReceivedListener(openResponse);
    Notifications.getLastNotificationResponseAsync().then(openResponse).catch(() => undefined);
    return () => subscription.remove();
  }, [router]);
  return null;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <NotificationNavigation />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'fade' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="cadastro" />
        <Stack.Screen name="notificacoes/ativar" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="evento/[id]" options={{ presentation: 'card' }} />
      </Stack>
    </AuthProvider>
  );
}
