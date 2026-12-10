import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { EventCard } from '@/components/EventCard';
import { useAuth } from '@/context/AuthContext';
import { subscribeToEvents } from '@/services/events';
import { colors } from '@/theme/colors';
import type { CampusEvent } from '@/types';

const categories = ['Todos', 'Palestra', 'Oficina', 'Curso', 'Cultura', 'Tecnologia'];

export default function ExploreScreen() {
  const { profile } = useAuth();
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');

  useEffect(() => subscribeToEvents(
    (items) => { setEvents(items); setLoading(false); setLoadError(''); },
    () => { setLoadError('Não foi possível carregar os eventos. Confira sua conexão e as regras do Firestore.'); setLoading(false); },
  ), []);

  const filtered = useMemo(() => events.filter((event) => {
    const term = search.trim().toLocaleLowerCase('pt-BR');
    const matchesSearch = !term || `${event.title} ${event.description} ${event.location} ${event.category}`.toLocaleLowerCase('pt-BR').includes(term);
    const matchesCategory = category === 'Todos' || event.category?.toLocaleLowerCase('pt-BR') === category.toLocaleLowerCase('pt-BR');
    return matchesSearch && matchesCategory;
  }), [events, search, category]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Olá, {profile?.displayName?.split(' ')[0] || 'estudante'} 👋</Text>
          <Text style={styles.headline}>O que vai movimentar{ '\n' }seu campus?</Text>
        </View>
        <View style={styles.logo}><Ionicons name="leaf" size={24} color="#FFFFFF" /></View>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={20} color={colors.muted} />
        <TextInput value={search} onChangeText={setSearch} placeholder="Buscar eventos, temas ou locais" placeholderTextColor="#9AA69D" style={styles.searchInput} returnKeyType="search" />
        {search.length > 0 ? <Text onPress={() => setSearch('')} style={styles.clear}>Limpar</Text> : null}
      </View>

      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.heroKicker}>SUA PRÓXIMA EXPERIÊNCIA</Text>
          <Text style={styles.heroTitle}>Aprenda. Conecte-se. Participe.</Text>
          <Text style={styles.heroSub}>Descubra atividades acadêmicas em um só lugar.</Text>
        </View>
        <Ionicons name="calendar-clear" size={55} color="#D8EFD9" />
      </View>

      <View style={styles.sectionHead}>
        <View><Text style={styles.sectionTitle}>Eventos para você</Text><Text style={styles.sectionSub}>Explore o que está acontecendo</Text></View>
        <View style={styles.counter}><Text style={styles.counterText}>{filtered.length}</Text></View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
        {categories.map((item) => (
          <Text key={item} onPress={() => setCategory(item)} style={[styles.categoryPill, category === item && styles.categoryActive]}>{item}</Text>
        ))}
      </ScrollView>

      {loading ? <View style={styles.center}><ActivityIndicator color={colors.forest} size="large" /><Text style={styles.muted}>Carregando eventos...</Text></View> : null}
      {!loading && loadError ? <View style={styles.empty}><Ionicons name="cloud-offline-outline" size={28} color={colors.muted} /><Text style={styles.emptyTitle}>Ops, algo não carregou</Text><Text style={styles.muted}>{loadError}</Text></View> : null}
      {!loading && !loadError && filtered.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}><Ionicons name="calendar-outline" size={25} color={colors.forest} /></View>
          <Text style={styles.emptyTitle}>{events.length ? 'Nenhum resultado por aqui' : 'Novos eventos em breve'}</Text>
          <Text style={styles.muted}>{events.length ? 'Tente mudar a busca ou a categoria.' : 'Quando a instituição publicar uma atividade, ela aparecerá nesta área.'}</Text>
        </View>
      ) : null}
      {filtered.map((event) => <EventCard key={event.id} event={event} onPress={() => router.push({ pathname: '/evento/[id]', params: { id: event.id } })} />)}
      <Text style={styles.bottomNote}>Campus+ · oportunidades acadêmicas em um só lugar</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 58, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  greeting: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  headline: { color: colors.ink, fontSize: 26, lineHeight: 31, fontWeight: '900', letterSpacing: -0.8, marginTop: 5 },
  logo: { width: 47, height: 47, borderRadius: 16, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' },
  searchBox: { height: 52, backgroundColor: '#FFFFFF', borderRadius: 15, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: colors.line },
  searchInput: { flex: 1, color: colors.ink, fontSize: 13 },
  clear: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  hero: { marginTop: 18, backgroundColor: colors.forestDark, borderRadius: 22, padding: 18, minHeight: 142, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  heroText: { flex: 1, paddingRight: 8 },
  heroKicker: { color: colors.lime, fontSize: 9, letterSpacing: 1.1, fontWeight: '900' },
  heroTitle: { color: '#FFFFFF', fontWeight: '900', fontSize: 20, lineHeight: 24, marginTop: 8, maxWidth: 230 },
  heroSub: { color: '#D6E8DA', fontSize: 11, marginTop: 7, lineHeight: 16, maxWidth: 220 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 27, marginBottom: 13 },
  sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: '900' },
  sectionSub: { color: colors.muted, fontSize: 11, marginTop: 3 },
  counter: { backgroundColor: colors.mint, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 99 },
  counterText: { color: colors.forest, fontWeight: '800', fontSize: 11 },
  categories: { gap: 8, paddingBottom: 15 },
  categoryPill: { overflow: 'hidden', backgroundColor: '#FFFFFF', color: colors.muted, borderWidth: 1, borderColor: colors.line, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9, fontSize: 11, fontWeight: '700' },
  categoryActive: { backgroundColor: colors.forest, color: '#FFFFFF', borderColor: colors.forest },
  center: { alignItems: 'center', padding: 25, gap: 10 },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  empty: { alignItems: 'center', paddingHorizontal: 25, paddingVertical: 32, backgroundColor: '#FFFFFF', borderRadius: 21, borderWidth: 1, borderColor: colors.line, gap: 9, marginBottom: 12 },
  emptyIcon: { width: 51, height: 51, borderRadius: 18, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: colors.ink, fontWeight: '800', fontSize: 15, textAlign: 'center' },
  bottomNote: { textAlign: 'center', color: '#A0ABA3', fontSize: 10, marginTop: 16 },
});
