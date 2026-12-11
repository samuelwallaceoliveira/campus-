const axios = require('axios');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { setGlobalOptions } = require('firebase-functions/v2');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentWritten, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const logger = require('firebase-functions/logger');
const { getAuth } = require('firebase-admin/auth');

initializeApp();
setGlobalOptions({ region: 'southamerica-east1', maxInstances: 10 });
const db = getFirestore();
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

function requireAuth(request) {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Entre para continuar.');
  return request.auth.uid;
}

function requireOrganizer(request) {
  const uid = requireAuth(request);
  if (request.auth.token.organizer !== true) {
    throw new HttpsError('permission-denied', 'Apenas organizadores autorizados podem publicar eventos.');
  }
  return uid;
}

function cleanString(value, field, min = 1, max = 1500) {
  if (typeof value !== 'string') throw new HttpsError('invalid-argument', `Campo inválido: ${field}.`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new HttpsError('invalid-argument', `O campo ${field} deve ter entre ${min} e ${max} caracteres.`);
  }
  return trimmed;
}

exports.registerForEvent = onCall(async (request) => {
  const uid = requireAuth(request);
  const eventId = cleanString(request.data?.eventId, 'eventId', 1, 128);
  const userRef = db.collection('users').doc(uid);
  const eventRef = db.collection('events').doc(eventId);
  const registrationRef = eventRef.collection('registrations').doc(uid);
  const mirrorRef = userRef.collection('registrations').doc(eventId);

  await db.runTransaction(async (transaction) => {
    const [eventSnap, userSnap, registrationSnap] = await Promise.all([
      transaction.get(eventRef), transaction.get(userRef), transaction.get(registrationRef),
    ]);
    if (!eventSnap.exists) throw new HttpsError('not-found', 'Evento não encontrado.');
    if (!userSnap.exists) throw new HttpsError('failed-precondition', 'Complete seu cadastro antes de se inscrever.');
    if (registrationSnap.exists && registrationSnap.data().status === 'confirmed') {
      throw new HttpsError('already-exists', 'Você já está inscrito neste evento.');
    }

    const event = eventSnap.data();
    const startsAt = event.startsAt?.toDate?.();
    if (event.status !== 'published' || !startsAt || startsAt.getTime() <= Date.now()) {
      throw new HttpsError('failed-precondition', 'Este evento não está aceitando inscrições.');
    }
    const capacity = Number(event.capacity || 0);
    const registeredCount = Number(event.registeredCount || 0);
    if (capacity > 0 && registeredCount >= capacity) {
      throw new HttpsError('resource-exhausted', 'As vagas deste evento acabaram.');
    }

    const profile = userSnap.data();
    const registration = {
      uid,
      displayName: profile.displayName || request.auth.token.name || 'Participante',
      email: profile.email || request.auth.token.email || '',
      eventId,
      eventTitle: event.title,
      location: event.location,
      startsAt: event.startsAt,
      status: 'confirmed',
      attended: false,
      createdAt: FieldValue.serverTimestamp(),
    };

    transaction.set(registrationRef, registration);
    transaction.set(mirrorRef, {
      eventId,
      eventTitle: event.title,
      location: event.location,
      startsAt: event.startsAt,
      status: 'confirmed',
      createdAt: FieldValue.serverTimestamp(),
    });
    transaction.update(eventRef, { registeredCount: FieldValue.increment(1) });
  });

  return { ok: true };
});


exports.grantTestOrganizer = onCall(async (request) => {
  // Bloqueia a execução fora do Firebase Emulator.
  if (process.env.FUNCTIONS_EMULATOR !== 'true') {
    throw new HttpsError(
      'permission-denied',
      'Função disponível somente no ambiente de testes.',
    );
  }

  if (!request.auth) {
    throw new HttpsError(
      'unauthenticated',
      'Você precisa estar autenticado.',
    );
  }

  const uid = request.auth.uid;
  const adminAuth = getAuth();

  const user = await adminAuth.getUser(uid);

  await adminAuth.setCustomUserClaims(uid, {
    ...user.customClaims,
    organizer: true,
  });

  return {
    success: true,
    message: 'Modo organizador ativado!',
  };
});


exports.cancelRegistration = onCall(async (request) => {
  const uid = requireAuth(request);
  const eventId = cleanString(request.data?.eventId, 'eventId', 1, 128);
  const eventRef = db.collection('events').doc(eventId);
  const registrationRef = eventRef.collection('registrations').doc(uid);
  const mirrorRef = db.collection('users').doc(uid).collection('registrations').doc(eventId);

  await db.runTransaction(async (transaction) => {
    const [eventSnap, registrationSnap] = await Promise.all([
      transaction.get(eventRef), transaction.get(registrationRef),
    ]);
    if (!eventSnap.exists || !registrationSnap.exists || registrationSnap.data().status !== 'confirmed') {
      throw new HttpsError('not-found', 'Inscrição ativa não encontrada.');
    }
    const startsAt = eventSnap.data().startsAt?.toDate?.();
    if (startsAt && startsAt.getTime() <= Date.now()) {
      throw new HttpsError('failed-precondition', 'Não é possível cancelar a inscrição após o início do evento.');
    }
    transaction.update(registrationRef, { status: 'cancelled', cancelledAt: FieldValue.serverTimestamp() });
    transaction.set(mirrorRef, { status: 'cancelled', cancelledAt: FieldValue.serverTimestamp() }, { merge: true });
    transaction.update(eventRef, { registeredCount: FieldValue.increment(-1) });
  });

  return { ok: true };
});

exports.createEvent = onCall(async (request) => {
  const uid = requireOrganizer(request);
  const data = request.data || {};
  const title = cleanString(data.title, 'title', 5, 120);
  const description = cleanString(data.description, 'description', 20, 3000);
  const category = cleanString(data.category, 'category', 2, 40);
  const location = cleanString(data.location, 'location', 3, 180);
  const speaker = typeof data.speaker === 'string' ? data.speaker.trim().slice(0, 120) : '';
  const startsAtDate = new Date(data.startsAtISO);
  const capacity = Number(data.capacity);

  if (Number.isNaN(startsAtDate.getTime()) || startsAtDate.getTime() <= Date.now()) {
    throw new HttpsError('invalid-argument', 'A data do evento deve estar no futuro.');
  }
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000) {
    throw new HttpsError('invalid-argument', 'Informe uma quantidade de vagas válida.');
  }

  const eventRef = db.collection('events').doc();
  await eventRef.set({
    title,
    description,
    category,
    location,
    speaker,
    startsAt: Timestamp.fromDate(startsAtDate),
    capacity,
    registeredCount: 0,
    status: 'published',
    organizerUid: uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { ok: true, eventId: eventRef.id };
});

async function sendExpoMessages(messages) {
  for (let index = 0; index < messages.length; index += 100) {
    const batchWithRefs = messages.slice(index, index + 100);
    const batch = batchWithRefs.map((item) => item.payload);
    try {
      const response = await axios.post(EXPO_PUSH_URL, batch, {
        timeout: 12000,
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
      });
      const tickets = response.data?.data || [];
      await Promise.all(tickets.map(async (ticket, ticketIndex) => {
        if (ticket?.status === 'error' && ticket?.details?.error === 'DeviceNotRegistered') {
          const tokenDoc = batchWithRefs[ticketIndex]?.tokenDoc;
          if (tokenDoc) await tokenDoc.delete().catch(() => undefined);
        }
      }));
    } catch (error) {
      logger.error('Falha ao enviar lote de push pelo Expo', error);
    }
  }
}

async function createAndSendNotice(uid, notice) {
  const userRef = db.collection('users').doc(uid);
  const userSnap = await userRef.get();
  if (!userSnap.exists) return;

  await userRef.collection('notifications').add({
    title: notice.title,
    body: notice.body,
    eventId: notice.eventId || null,
    type: notice.type,
    isRead: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  const preferences = userSnap.data().notificationPreferences || {};
  const preferenceByType = {
    registration: 'registrationUpdates',
    event_change: 'eventChanges',
    reminder: 'eventReminders',
  };
  const preferenceKey = preferenceByType[notice.type];
  if (preferenceKey && preferences[preferenceKey] === false) return;

  const devicesSnap = await userRef.collection('devices').get();
  const messages = devicesSnap.docs
    .map((tokenDoc) => ({ tokenDoc, token: tokenDoc.data().expoPushToken }))
    .filter((item) => typeof item.token === 'string' && (item.token.startsWith('ExponentPushToken[') || item.token.startsWith('ExpoPushToken[')))
    .map((item) => ({
      tokenDoc: item.tokenDoc,
      payload: {
        to: item.token,
        title: notice.title,
        body: notice.body,
        sound: 'default',
        priority: 'high',
        channelId: 'eventos',
        data: { eventId: notice.eventId || '', type: notice.type },
      },
    }));

  if (messages.length) await sendExpoMessages(messages);
}

exports.onRegistrationConfirmed = onDocumentWritten('events/{eventId}/registrations/{uid}', async (event) => {
  const registration = event.data?.after?.data();
  const previous = event.data?.before?.data();
  if (!registration || registration.status !== 'confirmed' || previous?.status === 'confirmed') return;
  await createAndSendNotice(event.params.uid, {
    title: 'Inscrição confirmada!',
    body: `Sua vaga em ${registration.eventTitle} está garantida.`,
    eventId: event.params.eventId,
    type: 'registration',
  });
});

exports.onEventUpdated = onDocumentUpdated('events/{eventId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  const changed = before.title !== after.title ||
    before.location !== after.location ||
    before.status !== after.status ||
    before.startsAt?.seconds !== after.startsAt?.seconds ||
    before.startsAt?.nanoseconds !== after.startsAt?.nanoseconds;
  if (!changed) return; // Ex.: registeredCount não deve gerar um aviso para todos.

  const registrations = await db.collection('events').doc(event.params.eventId)
    .collection('registrations').where('status', '==', 'confirmed').get();
  const title = after.status === 'cancelled' ? 'Evento cancelado' : 'Atualização de evento';
  const body = after.status === 'cancelled'
    ? `${after.title} foi cancelado. Consulte a organização para mais informações.`
    : `${after.title} teve informações atualizadas. Confira data, horário e local no aplicativo.`;

  await Promise.all(registrations.docs.map((registration) =>
    createAndSendNotice(registration.id, {
      title, body, eventId: event.params.eventId, type: 'event_change',
    }).catch((error) => logger.error('Falha ao notificar participante', { uid: registration.id, error })),
  ));
});

exports.sendEventReminders = onSchedule({ schedule: 'every 30 minutes', timeZone: 'America/Recife' }, async () => {
  const now = Date.now();
  const start = Timestamp.fromMillis(now + 23.5 * 60 * 60 * 1000);
  const end = Timestamp.fromMillis(now + 24.5 * 60 * 60 * 1000);
  const events = await db.collection('events')
    .where('status', '==', 'published')
    .where('startsAt', '>=', start)
    .where('startsAt', '<', end)
    .get();

  for (const eventDoc of events.docs) {
    const event = eventDoc.data();
    const registrations = await eventDoc.ref.collection('registrations')
      .where('status', '==', 'confirmed').get();

    for (const registration of registrations.docs) {
      const reminderRef = eventDoc.ref.collection('reminders').doc(`${registration.id}_24h`);
      let shouldSend = false;
      await db.runTransaction(async (transaction) => {
        shouldSend = false;
        const existing = await transaction.get(reminderRef);
        if (existing.exists) return;
        transaction.create(reminderRef, { uid: registration.id, sentAt: FieldValue.serverTimestamp() });
        shouldSend = true;
      });
      if (!shouldSend) continue;
      await createAndSendNotice(registration.id, {
        title: 'Seu evento é amanhã!',
        body: `${event.title} começa em aproximadamente 24 horas. Não esqueça!`,
        eventId: eventDoc.id,
        type: 'reminder',
      }).catch((error) => logger.error('Falha no lembrete', { uid: registration.id, error }));
    }
  }
});




