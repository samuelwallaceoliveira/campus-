import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { auth, db, firebaseConfigured } from '@/lib/firebase';
import { friendlyError } from '@/lib/errors';
import { colors } from '@/theme/colors';

export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');
  const [campus, setCampus] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSignup() {
    if (!firebaseConfigured) return Alert.alert('Configure o Firebase', 'Preencha as variáveis EXPO_PUBLIC_FIREBASE no arquivo .env.');
    if (name.trim().length < 3) return Alert.alert('Nome incompleto', 'Informe seu nome completo.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return Alert.alert('E-mail inválido', 'Confira o endereço informado.');
    if (course.trim().length < 2) return Alert.alert('Informe seu curso', 'O curso ajuda a recomendar eventos relevantes.');
    if (password.length < 8) return Alert.alert('Senha muito curta', 'Use pelo menos 8 caracteres.');
    if (password !== confirmPassword) return Alert.alert('Senhas diferentes', 'Confirme a mesma senha nos dois campos.');

    setLoading(true);
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      try {
        await updateProfile(credential.user, { displayName: name.trim() });
        await setDoc(doc(db, 'users', credential.user.uid), {
          displayName: name.trim(),
          email: email.trim().toLowerCase(),
          course: course.trim(),
          campus: campus.trim(),
          requestedRole: role,
          emailVerified: false,
          notificationPreferences: { eventReminders: false, eventChanges: true, registrationUpdates: true },
          createdAt: serverTimestamp(),
        });
      } catch (profileError) {
        try { await credential.user.delete(); } catch { /* conta pode exigir reautenticação */ }
        throw profileError;
      }
      try { await sendEmailVerification(credential.user); } catch { /* o perfil permite reenviar a verificação */ }
      router.replace('/notificacoes/ativar');
    } catch (error) {
      Alert.alert('Não foi possível concluir o cadastro', friendlyError(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.icon}><Ionicons name="person-add-outline" size={23} color={colors.forest} /></View>
          <Text style={styles.kicker}>SEU CAMPUS, MAIS PERTO</Text>
          <Text style={styles.title}>Crie sua conta</Text>
          <Text style={styles.subtitle}>Um cadastro rápido para receber avisos relevantes e fazer suas inscrições em poucos toques.</Text>
        </View>
        <View style={styles.form}>
          <Field label="Nome completo" placeholder="Como podemos chamar você?" autoCapitalize="words" value={name} onChangeText={setName} />
          <Field label="E-mail" placeholder="voce@email.com" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
          <Field label="Curso" placeholder="Ex.: Desenvolvimento de Sistemas" autoCapitalize="words" value={course} onChangeText={setCourse} />
          <Field label="Campus" placeholder="Ex.: Campus Jaboatão" autoCapitalize="words" value={campus} onChangeText={setCampus} />
          <Text style={styles.label}>Como você participa?</Text>
          <View style={styles.roleRow}>
            <Text onPress={() => setRole('student')} style={[styles.role, role === 'student' && styles.roleActive]}>Sou estudante</Text>
            <Text onPress={() => setRole('teacher')} style={[styles.role, role === 'teacher' && styles.roleActive]}>Sou docente</Text>
          </View>
          <Field label="Senha" placeholder="Mínimo de 8 caracteres" secureTextEntry value={password} onChangeText={setPassword} />
          <Field label="Confirme sua senha" placeholder="Digite novamente" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />
          <Text style={styles.privacy}>Ao criar sua conta, você concorda em usar seus dados para gerenciar sua participação e enviar os avisos que escolher.</Text>
          <Button label="Criar minha conta" onPress={handleSignup} loading={loading} />
        </View>
        <View style={styles.footerRow}><Text style={styles.footerText}>Já tem uma conta?</Text><Link href="/login" style={styles.link}> Entrar</Link></View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingTop: 56, paddingBottom: 35 },
  header: { marginBottom: 26 },
  icon: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  kicker: { color: colors.green, fontSize: 10, fontWeight: '900', letterSpacing: 1.7 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', marginTop: 7, letterSpacing: -0.8 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7 },
  form: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18, borderColor: colors.line, borderWidth: 1 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 17 },
  role: { flex: 1, paddingVertical: 12, textAlign: 'center', borderRadius: 12, color: colors.muted, backgroundColor: colors.background, overflow: 'hidden', fontWeight: '700', fontSize: 12 },
  roleActive: { color: colors.forest, backgroundColor: colors.mint, borderWidth: 1, borderColor: colors.mintStrong },
  privacy: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 1, marginBottom: 16 },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 },
  footerText: { color: colors.muted, fontSize: 13 },
  link: { color: colors.forest, fontWeight: '800', fontSize: 13 },
});
