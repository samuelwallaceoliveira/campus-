import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { doc, onSnapshot } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { formatEventDate } from '@/components/EventCard';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { friendlyError } from '@/lib/errors';
import { cancelRegistration, eventDocument, registerForEvent } from '@/services/events';
import { cancelEventReminders, scheduleEventReminders } from '@/services/notifications';
import { colors } from '@/theme/colors';
import type { CampusEvent } from '@/types';

export default function EventDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, profile } = useAuth();
  const [event, setEvent] = useState<CampusEvent | null>(null);
  const [registered, setRegistered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    const stopEvent = onSnapshot(eventDocument(id), (snapshot) => {
      if (snapshot.exists()) setEvent({ id: snapshot.id, ...snapshot.data() } as CampusEvent);
      else setError('Este evento não está mais disponível.');
      setLoading(false);
    }, () => { setError('Não foi possível carregar os dados do evento.'); setLoading(false); });
    const stopRegistration = user ? onSnapshot(doc(db, 'events', id, 'registrations', user.uid), (snapshot) => {
      setRegistered(snapshot.exists() && snapshot.data().status === 'confirmed');
    }) : undefined;
    return () => { stopEvent(); stopRegistration?.(); };
  }, [id, user]);

  async function handleRegister() {
    if (!user || !event) return router.replace('/login');
    setBusy(true);
    try {
      await registerForEvent(event.id);
      if (profile?.notificationPreferences?.eventReminders) {
        try { await scheduleEventReminders({ id: event.id, title: event.title, startsAt: event.startsAt.toDate() }); } catch { /* a inscrição continua válida mesmo se o lembrete local falhar */ }
      }
      Alert.alert('Inscrição confirmada!', 'Sua vaga foi reservada. Você também pode acompanhar a confirmação na aba Minhas vagas.');
    } catch (reason) {
      Alert.alert('Não foi possível se inscrever', friendlyError(reason));
    } finally {
      setBusy(false);
    }
  }

  function handleCancel() {
    if (!event) return;
    Alert.alert('Cancelar inscrição?', 'Sua vaga será liberada para outra pessoa.', [
      { text: 'Continuar inscrito', style: 'cancel' },
      { text: 'Cancelar inscrição', style: 'destructive', onPress: async () => {
        setBusy(true);
        try {
          await cancelRegistration(event.id);
          try { await cancelEventReminders(event.id); } catch { /* o cancelamento no servidor já foi concluído */ }
          Alert.alert('Inscrição cancelada', 'Sua vaga foi liberada.');
        } catch (reason) {
          Alert.alert('Não foi possível cancelar', friendlyError(reason));
        } finally { setBusy(false); }
      } },
    ]);
  }

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.forest} /></View>;
  if (error || !event) return <View style={styles.center}><Ionicons name="alert-circle-outline" size={36} color={colors.danger} /><Text style={styles.error}>{error || 'Evento não encontrado.'}</Text><Text onPress={() => router.back()} style={styles.backLink}>Voltar</Text></View>;

  const remaining = Math.max(0, event.capacity - (event.registeredCount ?? 0));
  const started = event.startsAt.toDate().getTime() <= Date.now();
  const startDate = formatEventDate(event.startsAt);
  const canRegister = !started && event.status === 'published' && remaining > 0;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text onPress={() => router.back()} style={styles.back}><Ionicons name="arrow-back" size={16} color={colors.forest} />  Voltar aos eventos</Text>
        <View style={styles.cover}>
          <View style={styles.coverIcon}><Ionicons name="leaf" size={32} color="#FFFFFF" /></View>
          <Text style={styles.coverCategory}>{event.category || 'Evento acadêmico'}</Text>
          <Text style={styles.coverTitle}>{event.title}</Text>
          <Text style={styles.coverSub}>Uma oportunidade para aprender e compartilhar.</Text>
        </View>
        {registered ? <View style={styles.confirmed}><Ionicons name="checkmark-circle" size={19} color={colors.forest} /><Text style={styles.confirmedText}>Você está inscrito neste evento.</Text></View> : null}
        <Text style={styles.sectionTitle}>Sobre o evento</Text>
        <Text style={styles.description}>{event.description}</Text>
        <View style={styles.detailsCard}>
          <Detail icon="calendar-outline" title="Data e horário" value={startDate} />
          <Detail icon="location-outline" title="Local" value={event.location} />
          {event.speaker ? <Detail icon="mic-outline" title="Palestrante" value={event.speaker} /> : null}
          <Detail icon="people-outline" title="Vagas disponíveis" value={`${remaining} de ${event.capacity}`} />
          {event.targetCourse ? <Detail icon="school-outline" title="Público-alvo" value={event.targetCourse} /> : null}
        </View>
        <View style={styles.infoBox}><Ionicons name="notifications-outline" size={18} color={colors.forest} /><Text style={styles.infoText}>Sua confirmação fica registrada em Minhas vagas. Com os avisos ativos, você também recebe lembretes e alertas sobre mudanças.</Text></View>
        <Text style={styles.footerInfo}>A inscrição é pessoal e vinculada à sua conta Campus+.</Text>
      </ScrollView>
      <View style={styles.bottomBar}>
        {registered ? <Button label="Cancelar inscrição" variant="secondary" onPress={handleCancel} loading={busy} /> : <Button label={started ? 'Inscrições encerradas' : remaining > 0 ? 'Quero me inscrever' : 'Vagas esgotadas'} onPress={handleRegister} loading={busy} disabled={!canRegister} />}
      </View>
    </View>
  );
}

function Detail({ icon, title, value }: { icon: keyof typeof Ionicons.glyphMap; title: string; value: string }) {
  return <View style={styles.detail}><View style={styles.detailIcon}><Ionicons name={icon} size={19} color={colors.forest} /></View><View style={{ flex: 1, gap: 3 }}><Text style={styles.detailTitle}>{title}</Text><Text style={styles.detailValue}>{value}</Text></View></View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 58, paddingBottom: 26 },
  back: { color: colors.forest, fontSize: 12, fontWeight: '800', marginBottom: 17 },
  cover: { backgroundColor: colors.forestDark, borderRadius: 25, padding: 21, minHeight: 220, justifyContent: 'flex-end', overflow: 'hidden' },
  coverIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: '#FFFFFF22', alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  coverCategory: { color: colors.lime, fontSize: 10, textTransform: 'uppercase', fontWeight: '900', letterSpacing: 1 },
  coverTitle: { color: '#FFFFFF', fontSize: 25, lineHeight: 30, fontWeight: '900', marginTop: 6 },
  coverSub: { color: '#D5E9DB', fontSize: 11, marginTop: 7 },
  confirmed: { backgroundColor: colors.mint, borderRadius: 13, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 },
  confirmedText: { color: colors.forest, fontSize: 12, fontWeight: '800' },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '900', marginTop: 24, marginBottom: 8 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 21 },
  detailsCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 4, marginTop: 20 },
  detail: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
  detailIcon: { width: 39, height: 39, backgroundColor: colors.mint, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  detailTitle: { color: colors.muted, fontSize: 10 },
  detailValue: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  infoBox: { flexDirection: 'row', gap: 9, backgroundColor: colors.mint, borderRadius: 15, padding: 13, marginTop: 16 },
  infoText: { color: colors.forestDark, fontSize: 11, lineHeight: 17, flex: 1 },
  footerInfo: { color: '#9AA69D', fontSize: 10, marginTop: 19, textAlign: 'center' },
  bottomBar: { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24, borderTopWidth: 1, borderTopColor: colors.line },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 12, backgroundColor: colors.background },
  error: { color: colors.muted, textAlign: 'center', fontSize: 13 },
  backLink: { color: colors.forest, fontWeight: '800' },
});
