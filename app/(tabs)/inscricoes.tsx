import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { collection, onSnapshot } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { formatEventDate } from '@/components/EventCard';
import { colors } from '@/theme/colors';
import type { UserRegistration } from '@/types';

export default function RegistrationsScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState<UserRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user) return;
    return onSnapshot(collection(db, 'users', user.uid, 'registrations'), (snapshot) => {
      const records = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as UserRegistration);
      records.sort((a, b) => (b.startsAt?.toMillis() ?? 0) - (a.startsAt?.toMillis() ?? 0));
      setItems(records);
      setLoading(false);
    }, () => setLoading(false));
  }, [user]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>SUA PARTICIPAÇÃO</Text>
      <Text style={styles.title}>Minhas vagas</Text>
      <Text style={styles.subtitle}>Tudo o que você reservou, com data e local em um só lugar.</Text>
      {loading ? <ActivityIndicator color={colors.forest} size="large" style={{ marginTop: 30 }} /> : null}
      {!loading && items.length === 0 ? <View style={styles.empty}><Ionicons name="ticket-outline" size={33} color={colors.forest} /><Text style={styles.emptyTitle}>Sua agenda está livre</Text><Text style={styles.emptySub}>Quando você se inscrever em um evento, a confirmação aparecerá aqui.</Text><Text onPress={() => router.replace('/(tabs)')} style={styles.explore}>Explorar eventos</Text></View> : null}
      {items.map((item) => {
        const date = item.startsAt ? formatEventDate(item.startsAt) : 'Data a definir';
        const past = item.startsAt ? item.startsAt.toDate().getTime() < Date.now() : false;
        return (
          <View key={item.id} style={styles.ticket}>
            <View style={styles.ticketTop}><Text style={styles.badge}>{item.status === 'confirmed' ? 'INSCRIÇÃO CONFIRMADA' : 'CANCELADA'}</Text><Ionicons name="ticket-outline" size={20} color={colors.forest} /></View>
            <Text style={styles.eventTitle}>{item.eventTitle}</Text>
            <View style={styles.meta}><Ionicons name="calendar-outline" size={15} color={colors.green} /><Text style={styles.metaText}>{date}</Text></View>
            <View style={styles.meta}><Ionicons name="location-outline" size={15} color={colors.green} /><Text style={styles.metaText}>{item.location}</Text></View>
            <View style={styles.footer}><Text style={[styles.status, past && styles.past]}>{past ? 'Evento realizado' : 'Apresente-se no local'}</Text><Text onPress={() => router.push({ pathname: '/evento/[id]', params: { id: item.eventId } })} style={styles.details}>Ver evento</Text></View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 21, paddingTop: 59, paddingBottom: 30 },
  kicker: { color: colors.green, fontSize: 10, fontWeight: '900', letterSpacing: 1.7 },
  title: { color: colors.ink, fontSize: 29, fontWeight: '900', letterSpacing: -0.7, marginTop: 5 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 23 },
  empty: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 22, padding: 28, alignItems: 'center', gap: 12, marginTop: 18 },
  emptyTitle: { color: colors.ink, fontWeight: '900', fontSize: 17 },
  emptySub: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: 'center' },
  explore: { color: colors.forest, fontSize: 13, fontWeight: '800', marginTop: 3 },
  ticket: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 17, borderWidth: 1, borderColor: colors.line, marginBottom: 13, gap: 11 },
  ticketTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { color: colors.forest, fontSize: 9, fontWeight: '900', letterSpacing: 0.8, backgroundColor: colors.mint, overflow: 'hidden', borderRadius: 99, paddingHorizontal: 9, paddingVertical: 6 },
  eventTitle: { fontSize: 17, color: colors.ink, fontWeight: '900' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { color: colors.muted, fontSize: 12 },
  footer: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  status: { color: colors.green, fontSize: 11, fontWeight: '700' },
  past: { color: colors.muted },
  details: { color: colors.forest, fontSize: 12, fontWeight: '900' },
});
