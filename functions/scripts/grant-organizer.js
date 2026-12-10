/**
 * Uso: GOOGLE_APPLICATION_CREDENTIALS=./service-account.json node scripts/grant-organizer.js UID_DO_USUARIO
 * Mantenha a chave de serviço fora do Git. Após executar, o usuário deve sair e entrar novamente.
 */
const admin = require('firebase-admin');

admin.initializeApp({ credential: admin.credential.applicationDefault() });
const uid = process.argv[2];
if (!uid) {
  console.error('Informe o UID: node scripts/grant-organizer.js UID');
  process.exit(1);
}

(async () => {
  try {
    const user = await admin.auth().getUser(uid);
    await admin.auth().setCustomUserClaims(uid, { ...(user.customClaims || {}), organizer: true });
    console.log(`Acesso de organizador concedido para ${uid}.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await admin.app().delete();
  }
})();
