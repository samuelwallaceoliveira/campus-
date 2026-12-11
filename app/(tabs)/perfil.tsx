import React, { useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { sendEmailVerification, signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/Button';
import { useAuth } from '@/context/AuthContext';
import { auth, db } from '@/lib/firebase';
import { cancelAllLocalEventReminders, enablePushNotifications } from '@/services/notifications';
import { grantTestOrganizer } from '@/services/events';
import { colors } from '@/theme/colors';

export default function ProfileScreen() {
  const { user, profile, isOrganizer } = useAuth();
  const [saving, setSaving] = useState(false);
  const [organizerLoading, setOrganizerLoading] = useState(false);

const showOrganizerTest =
  __DEV__ &&
  process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATORS === 'true';
  const preferences = profile?.notificationPreferences ?? { eventReminders: true, eventChanges: true, registrationUpdates: true };

  async function togglePreference(key: 'eventReminders' | 'eventChanges' | 'registrationUpdates', value: boolean) {
    if (!user) return;
    setSaving(true);
    try {
      if (value && key === 'eventReminders') {
        await enablePushNotifications(user.uid);
        const permission = await Notifications.getPermissionsAsync();
        if (permission.status !== 'granted') {
          Alert.alert('Notificações desativadas', 'Permita os avisos nas configurações do aparelho para receber lembretes.', [
            { text: 'Agora não', style: 'cancel' },
            { text: 'Abrir configurações', onPress: () => Linking.openSettings() },
          ]);
          return;
        }
      }
      await updateDoc(doc(db, 'users', user.uid), { [`notificationPreferences.${key}`]: value });
      if (!value && key === 'eventReminders') {
        await cancelAllLocalEventReminders();
      }
    } catch (error) {
      Alert.alert('Não foi possível salvar', error instanceof Error ? error.message : 'Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  async function resendVerification() {
    try {
      if (auth.currentUser) await sendEmailVerification(auth.currentUser);
      Alert.alert('Verificação enviada', 'Confira sua caixa de entrada e a pasta de spam.');
    } catch {
      Alert.alert('Não foi possível enviar', 'Entre novamente e tente reenviar o e-mail.');
    }
  }

  async function refreshVerification() {
    try {
      await auth.currentUser?.reload();
      const verified = auth.currentUser?.emailVerified ?? false;
      Alert.alert(verified ? 'E-mail confirmado' : 'Ainda não confirmado', verified ? 'Tudo certo com seu endereço de e-mail.' : 'Abra o link enviado para seu e-mail e tente novamente.');
    } catch {
      Alert.alert('Não foi possível verificar', 'Tente novamente em instantes.');
    }
  }

  async function activateTestOrganizer() {
  if (!user || organizerLoading) return;

  setOrganizerLoading(true);

  try {
    await grantTestOrganizer();

    // Atualiza o token para receber a nova Custom Claim.
    await auth.currentUser?.getIdToken(true);

    Alert.alert(
      'Modo organizador ativado!',
      'Sua conta agora pode publicar eventos no ambiente de testes.',
    );
  } catch (error: any) {
  console.error('Erro ao ativar organizador:', {
    code: error?.code,
    message: error?.message,
    details: error?.details,
    stack: error?.stack,
  });

  Alert.alert(
    'Não foi possível ativar',
    `${error?.code ?? 'Erro'}: ${error?.message ?? String(error)}`
  );
} finally {
    setOrganizerLoading(false);
  }
}

  async function logout() {
    await signOut(auth);
    router.replace('/login');
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>SUA CONTA</Text>
      <Text style={styles.heading}>Perfil e preferências</Text>
      <View style={styles.profileCard}>
        <View style={styles.avatar}><Text style={styles.initial}>{profile?.displayName?.charAt(0)?.toUpperCase() || 'U'}</Text></View>
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{profile?.displayName || 'Participante'}</Text>
          <Text style={styles.email}>{profile?.email || user?.email}</Text>
          <Text style={styles.course}>{profile?.course || 'Curso não informado'} · {profile?.campus || 'Campus não informado'}</Text>
        </View>
      </View>

      {user && !user.emailVerified ? (
        <View style={styles.verifyCard}>
          <View style={styles.verifyTitle}><Ionicons name="mail-unread-outline" size={19} color={colors.warning} /><Text style={styles.verifyHeading}>Confirme seu e-mail</Text></View>
          <Text style={styles.verifyText}>A confirmação ajuda a proteger sua conta e manter suas inscrições vinculadas a você.</Text>
          <View style={styles.verifyActions}><Text onPress={resendVerification} style={styles.actionText}>Reenviar link</Text><Text onPress={refreshVerification} style={styles.actionText}>Já confirmei</Text></View>
        </View>
      ) : null}

      <Text style={styles.section}>Notificações</Text>
      <View style={styles.settingsCard}>
        <Preference icon="alarm-outline" title="Lembretes de eventos" description="24 horas e 1 hora antes da atividade" value={preferences.eventReminders} onChange={(value) => togglePreference('eventReminders', value)} disabled={saving} />
        <View style={styles.separator} />
        <Preference icon="calendar-outline" title="Mudanças no evento" description="Alterações de data, horário ou local" value={preferences.eventChanges} onChange={(value) => togglePreference('eventChanges', value)} disabled={saving} />
        <View style={styles.separator} />
        <Preference icon="ticket-outline" title="Inscrições e confirmações" description="Confirmação e atualizações da sua vaga" value={preferences.registrationUpdates} onChange={(value) => togglePreference('registrationUpdates', value)} disabled={saving} />
      </View>

      <Text style={styles.notificationFootnote}>Os avisos já recebidos continuam disponíveis na aba Avisos. Desativar lembretes cancela os alertas locais futuros deste aparelho.</Text>

      <Text style={styles.section}>Aplicativo</Text>
      <View style={styles.linkCard}>
        <View style={styles.linkRow}><Ionicons name="school-outline" size={18} color={colors.forest} /><Text style={styles.linkText}>{isOrganizer ? 'Acesso de organização habilitado' : 'Conta de participante'}</Text></View>
        <View style={styles.linkDivider} />
        <View style={styles.linkRow}><Ionicons name="shield-checkmark-outline" size={18} color={colors.forest} /><Text style={styles.linkText}>Seus dados são usados para gerenciar sua participação</Text></View>
      </View>

      {showOrganizerTest && user && !isOrganizer ? (
  <View style={styles.testOrganizerCard}>
    <View style={styles.verifyTitle}>
      <Ionicons
        name="shield-checkmark-outline"
        size={20}
        color={colors.forest}
      />
      <Text style={styles.testOrganizerTitle}>
        Área de desenvolvimento
      </Text>
    </View>

    <Text style={styles.testOrganizerDescription}>
      Ative o perfil de organizador para testar a publicação
      de eventos no ambiente local.
    </Text>

    <Button
      label="Ativar modo organizador (teste)"
      onPress={activateTestOrganizer}
      loading={organizerLoading}
      disabled={organizerLoading}
      style={{ marginTop: 13 }}
    />
  </View>
) : null}

      <Button label="Sair da conta" variant="secondary" onPress={logout} style={{ marginTop: 22 }} />
      <Text style={styles.version}>Campus+ · versão 1.0.0</Text>
    </ScrollView>
  );
}

function Preference({ icon, title, description, value, onChange, disabled }: { icon: keyof typeof Ionicons.glyphMap; title: string; description: string; value: boolean; onChange: (next: boolean) => void; disabled?: boolean }) {
  return <View style={styles.preference}><View style={styles.prefIcon}><Ionicons name={icon} size={18} color={colors.forest} /></View><View style={styles.prefText}><Text style={styles.prefTitle}>{title}</Text><Text style={styles.prefDescription}>{description}</Text></View><Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ false: '#D8E0DA', true: colors.mintStrong }} thumbColor={value ? colors.forest : '#FFFFFF'} /></View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 21, paddingTop: 59, paddingBottom: 30 },
  kicker: { color: colors.green, fontSize: 10, fontWeight: '900', letterSpacing: 1.7 },
  heading: { color: colors.ink, fontSize: 27, fontWeight: '900', letterSpacing: -0.6, marginTop: 5, marginBottom: 20 },
  profileCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 13, borderWidth: 1, borderColor: colors.line },
  avatar: { width: 57, height: 57, borderRadius: 20, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  initial: { color: colors.forest, fontSize: 24, fontWeight: '900' },
  profileInfo: { flex: 1, gap: 4 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  email: { color: colors.muted, fontSize: 11 },
  course: { color: colors.muted, fontSize: 10, marginTop: 2 },
  verifyCard: { marginTop: 13, padding: 15, borderRadius: 18, backgroundColor: colors.warningBg, borderWidth: 1, borderColor: '#F4E2C5' },
  verifyTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verifyHeading: { color: colors.warning, fontSize: 13, fontWeight: '900' },
  verifyText: { color: '#876330', fontSize: 11, lineHeight: 17, marginTop: 7 },
  verifyActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  actionText: { color: colors.warning, fontWeight: '900', fontSize: 11 },
  section: { color: colors.ink, fontWeight: '900', fontSize: 16, marginTop: 24, marginBottom: 11 },
  notificationFootnote: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 9, paddingHorizontal: 3 },
  settingsCard: { backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 15, borderWidth: 1, borderColor: colors.line },
  preference: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, gap: 11 },
  prefIcon: { width: 37, height: 37, backgroundColor: colors.mint, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  prefText: { flex: 1, gap: 3 },
  prefTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  prefDescription: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  separator: { height: 1, backgroundColor: colors.line },
  linkCard: { backgroundColor: '#FFFFFF', borderRadius: 20, paddingHorizontal: 15, borderWidth: 1, borderColor: colors.line },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  linkText: { color: colors.muted, fontSize: 11, flex: 1 },
  linkDivider: { height: 1, backgroundColor: colors.line },
  version: { textAlign: 'center', color: '#9AA69D', fontSize: 10, marginTop: 21 },

  testOrganizerCard: {
  marginTop: 22,
  padding: 16,
  borderRadius: 20,
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: colors.line,
},

testOrganizerTitle: {
  color: colors.forest,
  fontSize: 13,
  fontWeight: '900',
},

testOrganizerDescription: {
  color: colors.muted,
  fontSize: 11,
  lineHeight: 17,
  marginTop: 9,
},
});
