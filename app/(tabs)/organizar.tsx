import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { useAuth } from '@/context/AuthContext';
import { createEvent } from '@/services/events';
import { friendlyError } from '@/lib/errors';
import { colors } from '@/theme/colors';

export default function OrganizerScreen() {
  const { isOrganizer } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Palestra');
  const [location, setLocation] = useState('');
  const [speaker, setSpeaker] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [capacity, setCapacity] = useState('50');
  const [loading, setLoading] = useState(false);

  async function publish() {
    if (!isOrganizer) return Alert.alert('Acesso restrito', 'Apenas organizadores autorizados podem publicar eventos.');
    const startsAt = new Date(`${date}T${time}:00`);
    if (title.trim().length < 5 || description.trim().length < 20 || location.trim().length < 3) return Alert.alert('Revise os dados', 'Informe título, descrição (mínimo 20 caracteres) e local.');
    const dateParts = date.split('-').map(Number);
    const validCalendarDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && dateParts.length === 3 &&
      startsAt.getFullYear() === dateParts[0] && startsAt.getMonth() + 1 === dateParts[1] && startsAt.getDate() === dateParts[2];
    if (!validCalendarDate || Number.isNaN(startsAt.getTime())) return Alert.alert('Data inválida', 'Use uma data real no formato AAAA-MM-DD, por exemplo 2026-12-10.');
    if (!/^\d{2}:\d{2}$/.test(time)) return Alert.alert('Horário inválido', 'Use o formato HH:MM, por exemplo 14:30.');
    if (startsAt.getTime() <= Date.now()) return Alert.alert('Data no passado', 'Escolha um horário futuro.');
    const total = Number(capacity);
    if (!Number.isInteger(total) || total < 1 || total > 10000) return Alert.alert('Vagas inválidas', 'Informe um número de vagas entre 1 e 10.000.');

    setLoading(true);
    try {
      await createEvent({ title: title.trim(), description: description.trim(), category, location: location.trim(), speaker: speaker.trim(), startsAtISO: startsAt.toISOString(), capacity: total });
      Alert.alert('Evento publicado', 'A atividade já está disponível para os participantes.');
      setTitle(''); setDescription(''); setLocation(''); setSpeaker(''); setDate(''); setTime('');
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Não foi possível publicar', friendlyError(error));
    } finally {
      setLoading(false);
    }
  }

  if (!isOrganizer) return <View style={styles.restricted}><Ionicons name="lock-closed-outline" size={36} color={colors.forest} /><Text style={styles.restrictedTitle}>Área de organização</Text><Text style={styles.restrictedText}>O acesso é liberado pela equipe responsável da instituição.</Text></View>;

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.kicker}>PAINEL DO ORGANIZADOR</Text>
        <Text style={styles.title}>Publicar evento</Text>
        <Text style={styles.subtitle}>Preencha as informações essenciais. Os participantes verão os dados nesta ordem.</Text>
        <View style={styles.form}>
          <Field label="Nome do evento" placeholder="Ex.: Semana de Tecnologia" value={title} onChangeText={setTitle} />
          <Field label="Descrição" placeholder="Explique o que vai acontecer e para quem é indicado..." multiline value={description} onChangeText={setDescription} />
          <Text style={styles.label}>Categoria</Text>
          <View style={styles.categories}>{['Palestra', 'Oficina', 'Curso', 'Cultura', 'Tecnologia'].map((item) => <Text key={item} onPress={() => setCategory(item)} style={[styles.category, category === item && styles.categoryActive]}>{item}</Text>)}</View>
          <Field label="Local" placeholder="Bloco, sala ou auditório" value={location} onChangeText={setLocation} />
          <Field label="Palestrante (opcional)" placeholder="Nome do responsável" value={speaker} onChangeText={setSpeaker} />
          <View style={styles.twoCols}><View style={{ flex: 1 }}><Field label="Data" placeholder="AAAA-MM-DD" value={date} onChangeText={setDate} /></View><View style={{ flex: 1 }}><Field label="Horário" placeholder="HH:MM" value={time} onChangeText={setTime} /></View></View>
          <Field label="Quantidade de vagas" placeholder="50" keyboardType="number-pad" value={capacity} onChangeText={setCapacity} />
          <View style={styles.tip}><Ionicons name="information-circle-outline" size={17} color={colors.forest} /><Text style={styles.tipText}>Ao publicar, os estudantes poderão encontrar o evento e se inscrever. Alterações importantes geram avisos aos inscritos.</Text></View>
          <Button label="Publicar evento" onPress={publish} loading={loading} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 21, paddingTop: 59, paddingBottom: 35 },
  kicker: { color: colors.green, fontSize: 10, fontWeight: '900', letterSpacing: 1.6 },
  title: { color: colors.ink, fontSize: 29, fontWeight: '900', letterSpacing: -0.7, marginTop: 5 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5, marginBottom: 20 },
  form: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 17, borderWidth: 1, borderColor: colors.line },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 17 },
  category: { color: colors.muted, backgroundColor: colors.background, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 9, fontSize: 11, fontWeight: '700', overflow: 'hidden' },
  categoryActive: { backgroundColor: colors.mint, color: colors.forest, borderWidth: 1, borderColor: colors.mintStrong },
  twoCols: { flexDirection: 'row', gap: 10 },
  tip: { backgroundColor: colors.mint, borderRadius: 13, padding: 12, flexDirection: 'row', gap: 8, marginBottom: 16 },
  tipText: { color: colors.forestDark, fontSize: 10, lineHeight: 16, flex: 1 },
  restricted: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 12, backgroundColor: colors.background },
  restrictedTitle: { color: colors.ink, fontSize: 18, fontWeight: '900' },
  restrictedText: { color: colors.muted, textAlign: 'center', fontSize: 13, lineHeight: 20 },
});
