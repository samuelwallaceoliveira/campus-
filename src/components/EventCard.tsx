import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import type { CampusEvent } from '@/types';

export function formatEventDate(value: { toDate: () => Date } | Date) {
  const date = value instanceof Date ? value : value.toDate();
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
}

type Props = { event: CampusEvent; onPress: () => void };
export function EventCard({ event, onPress }: Props) {
  const remaining = Math.max(0, event.capacity - (event.registeredCount ?? 0));
  const date = event.startsAt ? formatEventDate(event.startsAt) : 'Data a definir';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.topLine}>
        <Text style={styles.category}>{event.category || 'Acadêmico'}</Text>
        <Text style={[styles.vacancy, remaining === 0 && styles.full]}>{remaining > 0 ? `${remaining} vagas` : 'Esgotado'}</Text>
      </View>
      <Text style={styles.title}>{event.title}</Text>
      <Text style={styles.description} numberOfLines={2}>{event.description}</Text>
      <View style={styles.metaRow}>
        <Ionicons name="calendar-outline" size={15} color={colors.forest} />
        <Text style={styles.meta}>{date}</Text>
      </View>
      <View style={styles.metaRow}>
        <Ionicons name="location-outline" size={15} color={colors.forest} />
        <Text style={styles.meta} numberOfLines={1}>{event.location}</Text>
      </View>
      <View style={styles.footer}>
        <Text style={styles.details}>Ver detalhes</Text>
        <Ionicons name="arrow-forward" size={17} color={colors.forest} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, padding: 17, borderRadius: 22, borderWidth: 1, borderColor: colors.line, marginBottom: 13, gap: 9 },
  pressed: { opacity: 0.88 },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  category: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6, color: colors.forest, backgroundColor: colors.mint, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, overflow: 'hidden' },
  vacancy: { fontSize: 11, color: colors.green, fontWeight: '700' },
  full: { color: colors.danger },
  title: { color: colors.ink, fontSize: 18, fontWeight: '800', lineHeight: 23 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  meta: { color: colors.muted, fontSize: 12, flexShrink: 1 },
  footer: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, marginTop: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  details: { color: colors.forest, fontWeight: '800', fontSize: 13 },
});
