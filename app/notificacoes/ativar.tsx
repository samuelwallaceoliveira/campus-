import React, { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { doc, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { enablePushNotifications } from '@/services/notifications';
import { colors } from '@/theme/colors';

export default function EnableNotificationsScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  async function enable() {
    if (!user) return router.replace('/login');
    setLoading(true);
    try {
      await enablePushNotifications(user.uid);
      const permission = await Notifications.getPermissionsAsync();
      const allowed = permission.status === 'granted';
      await updateDoc(doc(db, 'users', user.uid), { 'notificationPreferences.eventReminders': allowed });
      if (!allowed) {
        Alert.alert(
          'Permissão não concedida',
          'Você ainda pode usar o Campus+. Ative os avisos nas configurações do aparelho ou depois pelo perfil.',
          [
            { text: 'Agora não', onPress: () => router.replace('/(tabs)') },
            { text: 'Abrir configurações', onPress: () => { Linking.openSettings(); router.replace('/(tabs)'); } },
          ],
        );
        return;
      }
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Não foi possível ativar', error instanceof Error ? error.message : 'Tente novamente nas configurações.', [
        { text: 'Continuar', onPress: () => router.replace('/(tabs)') },
        { text: 'Abrir configurações', onPress: () => { Linking.openSettings(); router.replace('/(tabs)'); } },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function skip() {
    if (user) {
      try { await updateDoc(doc(db, 'users', user.uid), { 'notificationPreferences.eventReminders': false }); } catch { /* perfil pode ainda estar sincronizando */ }
    }
    router.replace('/(tabs)');
  }

  return (
    <View style={styles.root}>
      <View style={styles.illustration}>
        <View style={styles.bell}><Ionicons name="notifications" size={48} color="#FFFFFF" /></View>
        <View style={styles.sparkOne}><Ionicons name="sparkles" size={20} color={colors.green} /></View>
        <View style={styles.sparkTwo}><Ionicons name="calendar" size={18} color={colors.forest} /></View>
      </View>
      <Text style={styles.kicker}>UM LEMBRETE NA HORA CERTA</Text>
      <Text style={styles.title}>Não perca a próxima oportunidade.</Text>
      <Text style={styles.subtitle}>Ative os avisos para receber confirmação de inscrição, lembretes antes do evento e alertas quando data ou local mudarem.</Text>
      <View style={styles.benefits}>
        <Benefit icon="checkmark-circle" text="Confirmação assim que sua vaga for garantida" />
        <Benefit icon="time" text="Lembretes com 24 horas e 1 hora de antecedência" />
        <Benefit icon="refresh-circle" text="Avisos importantes sobre alterações" />
      </View>
      <Button label="Ativar notificações" onPress={enable} loading={loading} />
      <Button label="Agora não" variant="ghost" onPress={skip} style={{ marginTop: 7 }} />
      <Text style={styles.note}>Você pode mudar essa escolha a qualquer momento.</Text>
    </View>
  );
}

function Benefit({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return <View style={styles.benefit}><Ionicons name={icon} size={19} color={colors.green} /><Text style={styles.benefitText}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 27, paddingTop: 55, paddingBottom: 26, justifyContent: 'center', backgroundColor: colors.background },
  illustration: { height: 176, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  bell: { width: 116, height: 116, borderRadius: 39, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-7deg' }] },
  sparkOne: { position: 'absolute', top: 18, right: '22%', width: 40, height: 40, borderRadius: 20, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center' },
  sparkTwo: { position: 'absolute', bottom: 18, left: '21%', width: 38, height: 38, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  kicker: { color: colors.green, fontWeight: '900', letterSpacing: 1.8, fontSize: 10, textAlign: 'center' },
  title: { fontSize: 29, lineHeight: 35, fontWeight: '900', letterSpacing: -0.8, textAlign: 'center', color: colors.ink, marginTop: 10 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  benefits: { gap: 15, marginVertical: 26 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  benefitText: { color: colors.ink, fontSize: 12, fontWeight: '600', flex: 1 },
  note: { textAlign: 'center', color: '#97A39A', fontSize: 10, marginTop: 12 },
});
