import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { collection, onSnapshot, orderBy, query, updateDoc, doc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { colors } from '@/theme/colors';
import type { AppNotification } from '@/types';

export default function AlertsScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'notifications'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as AppNotification));
      setLoading(false);
    }, () => setLoading(false));
  }, [user]);

  async function open(item: AppNotification) {
    if (!user) return;
    if (!item.isRead) await updateDoc(doc(db, 'users', user.uid, 'notifications', item.id), { isRead: true });
    if (item.eventId) router.push({ pathname: '/evento/[id]', params: { id: item.eventId } });
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>FIQUE POR DENTRO</Text>
      <Text style={styles.title}>Avisos</Text>
      <Text style={styles.subtitle}>Confirmações, lembretes e atualizações importantes dos seus eventos.</Text>
      {loading ? <ActivityIndicator color={colors.forest} size="large" style={{ marginTop: 30 }} /> : null}
      {!loading && !items.length ? <View style={styles.empty}><Ionicons name="notifications-off-outline" size={32} color={colors.forest} /><Text style={styles.emptyTitle}>Nenhum aviso por enquanto</Text><Text style={styles.emptySub}>Quando houver novidades sobre suas inscrições, elas aparecerão aqui.</Text></View> : null}
      {items.map((item) => (
        <Pressable key={item.id} onPress={() => open(item)} style={({ pressed }) => [styles.card, !item.isRead && styles.unread, pressed && { opacity: 0.85 }]}>
          <View style={styles.icon}><Ionicons name={item.type === 'reminder' ? 'alarm-outline' : item.type === 'event_change' ? 'calendar-outline' : 'checkmark-circle-outline'} size={22} color={colors.forest} /></View>
          <View style={styles.textWrap}>
            <View style={styles.titleRow}><Text style={styles.cardTitle}>{item.title}</Text>{!item.isRead ? <View style={styles.dot} /> : null}</View>
            <Text style={styles.body}>{item.body}</Text>
            <Text style={styles.date}>{item.createdAt ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(item.createdAt.toDate()) : 'Agora'}</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 21, paddingTop: 59, paddingBottom: 30 },
  kicker: { color: colors.green, fontSize: 10, fontWeight: '900', letterSpacing: 1.7 },
  title: { color: colors.ink, fontSize: 29, fontWeight: '900', letterSpacing: -0.7, marginTop: 5 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 23 },
  empty: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 28, alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.line, marginTop: 18 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  emptySub: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, padding: 15, borderRadius: 19, flexDirection: 'row', gap: 12, marginBottom: 11 },
  unread: { borderColor: colors.mintStrong, backgroundColor: '#FCFFFC' },
  icon: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  textWrap: { flex: 1, gap: 5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { color: colors.ink, fontSize: 13, fontWeight: '800', flex: 1 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green },
  body: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  date: { color: '#9AA69D', fontSize: 10, marginTop: 2 },
});
