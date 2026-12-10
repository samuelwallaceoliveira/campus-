import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { auth, firebaseConfigured } from '@/lib/firebase';
import { friendlyError } from '@/lib/errors';
import { colors } from '@/theme/colors';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!firebaseConfigured) {
      Alert.alert('Configure o Firebase', 'Copie .env.example para .env e preencha as credenciais do projeto Firebase.');
      return;
    }
    if (!email.trim() || !password) return Alert.alert('Campos obrigatórios', 'Informe seu e-mail e sua senha.');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert('Não foi possível entrar', friendlyError(error));
    } finally {
      setLoading(false);
    }
  }

  async function recoverPassword() {
    if (!email.trim()) return Alert.alert('Informe seu e-mail', 'Digite seu e-mail para receber o link de recuperação.');
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      Alert.alert('E-mail enviado', 'Confira sua caixa de entrada e a pasta de spam.');
    } catch (error) {
      Alert.alert('Não foi possível recuperar a senha', friendlyError(error));
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.brandMark}><Ionicons name="leaf" size={29} color="#FFFFFF" /></View>
        <Text style={styles.brand}>Campus<Text style={styles.brandAccent}>+</Text></Text>
        <Text style={styles.eyebrow}>EVENTOS ACADÊMICOS</Text>
        <Text style={styles.title}>Boas oportunidades{ '\n' }começam aqui.</Text>
        <Text style={styles.subtitle}>Entre para acompanhar eventos, garantir sua vaga e não perder os prazos.</Text>
        <View style={styles.form}>
          <Field label="E-mail institucional ou pessoal" placeholder="voce@email.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={email} onChangeText={setEmail} />
          <Field label="Senha" placeholder="Sua senha" secureTextEntry value={password} onChangeText={setPassword} />
          <View style={styles.forgot}><Text onPress={recoverPassword} style={styles.forgotText}>Esqueci minha senha</Text></View>
          <Button label="Entrar" onPress={handleLogin} loading={loading} />
        </View>
        <View style={styles.signUpRow}>
          <Text style={styles.bottomText}>Ainda não tem cadastro?</Text>
          <Link href="/cadastro" style={styles.link}> Criar conta</Link>
        </View>
        <Text style={styles.footer}>Uma agenda acadêmica, muitas possibilidades.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingHorizontal: 27, paddingTop: 58, paddingBottom: 28, justifyContent: 'center' },
  brandMark: { width: 55, height: 55, borderRadius: 18, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  brand: { color: colors.ink, fontSize: 29, fontWeight: '900', letterSpacing: -1.2 },
  brandAccent: { color: colors.green },
  eyebrow: { color: colors.green, letterSpacing: 2, fontSize: 10, fontWeight: '900', marginTop: 5 },
  title: { fontSize: 31, lineHeight: 37, letterSpacing: -0.9, fontWeight: '900', color: colors.ink, marginTop: 34 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 9, maxWidth: 320 },
  form: { marginTop: 32 },
  forgot: { alignItems: 'flex-end', marginTop: -3, marginBottom: 17 },
  forgotText: { color: colors.forest, fontWeight: '700', fontSize: 12 },
  signUpRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 26 },
  bottomText: { color: colors.muted, fontSize: 13 },
  link: { color: colors.forest, fontWeight: '800', fontSize: 13 },
  footer: { textAlign: 'center', color: '#9AA69D', fontSize: 11, marginTop: 42 },
});
