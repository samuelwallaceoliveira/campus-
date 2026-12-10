# Campus+ — Eventos acadêmicos

Aplicativo mobile desenvolvido em **React Native + Expo**, com Firebase como backend. O projeto deriva da proposta e do protótipo presentes no documento enviado, mas reorganiza a experiência para reduzir fricção no cadastro e deixar as inscrições e os avisos mais confiáveis.

## 1. O que está implementado

### Participante
- Cadastro com nome, e-mail, curso, campus, tipo de participante e senha.
- Login, recuperação de senha e envio de verificação de e-mail.
- Sessão persistida no dispositivo por AsyncStorage.
- Feed de eventos publicados, busca textual e filtro por categoria.
- Detalhes com data, local, palestrante, capacidade e vagas restantes.
- Inscrição e cancelamento com validação transacional no servidor: impede inscrição duplicada e evita ultrapassar a capacidade.
- Área “Minhas vagas”, separada da caixa de avisos.
- Caixa de notificações dentro do aplicativo.
- Preferências independentes para lembretes, mudanças no evento e confirmações.

### Notificações
- Pedido de permissão contextual, depois do cadastro, com explicação de valor para o usuário.
- Registro do Expo Push Token por usuário/dispositivo no Firestore.
- Notificação remota de confirmação de inscrição.
- Avisos remotos quando data, local, título ou situação do evento mudarem.
- Lembrete remoto aproximadamente 24 horas antes, executado por agendamento no Firebase.
- Lembretes locais de 24 horas e 1 hora antes, quando o aparelho já autorizou notificações.
- Abertura da tela do evento ao tocar em um aviso que contenha `eventId`.

### Organização
- Publicação de eventos com título, descrição, categoria, local, palestrante, data, horário e vagas.
- Painel visível somente para usuários com a custom claim `organizer: true`.

## 2. Análise do documento e decisões de UX

O documento de origem descreve a fragmentação dos canais institucionais, a perda de oportunidades, a persona Lucas e duas jornadas: participante e organizador. O protótipo apresenta login/cadastro, listagem semanal, detalhes do evento, ingressos e notificações. A revisão funcional preserva essa jornada, com estas melhorias:

1. **Cadastro focado:** nome, e-mail, curso e campus são solicitados uma vez; validações ocorrem antes de criar a conta. A senha tem mínimo de oito caracteres e é confirmada.
2. **Verificação de e-mail:** o usuário recebe um link e pode reenviá-lo no perfil. A verificação não é confundida com a permissão de notificações.
3. **Permissão no momento certo:** a tela de ativação explica confirmação, lembretes e alterações. “Agora não” continua disponível e não bloqueia a navegação.
4. **Inscrição inequívoca:** o protótipo usa “Comprar” em uma tela de evento; foi substituído por “Quero me inscrever”, pois o escopo é participação acadêmica, não venda de ingresso.
5. **Vagas confiáveis:** a contagem não depende apenas do botão no celular. Uma Cloud Function executa a inscrição em transação e verifica capacidade e duplicidade.
6. **Separação de informação:** “Minhas vagas” funciona como comprovante/agenda; “Avisos” mostra confirmações, lembretes e mudanças. Isso evita misturar o estado da inscrição com uma notificação passageira.
7. **Preferências granulares:** o participante pode desligar lembretes, mudanças ou atualizações de inscrição no perfil.
8. **Permissão de organizador segura:** escolher “sou docente” no cadastro não concede privilégios. Um administrador precisa atribuir a custom claim no Firebase.

### Leitura crítica dos indicadores

O documento informa que 40% de uma amostra de 102 estudantes do IFPB relataram perda de oportunidades devido a barreiras de comunicação. Já a projeção de participação de cerca de 60% para até 100% é apresentada no próprio material como cenário estimado, condicionado à hipótese de que a perda decorra de falhas de notificação. Essa projeção não deve ser divulgada como resultado comprovado do aplicativo. O mesmo cuidado vale para os indicadores de evasão: são dados contextuais, não prova de que a falta de avisos seja causa direta.

## 3. Jornada final

**Participante:** criar conta → verificar e-mail → decidir sobre notificações → explorar eventos → abrir detalhes → inscrever-se → receber confirmação → consultar “Minhas vagas” → receber lembretes/alterações → participar.

**Organizador:** solicitar perfil docente → receber autorização da instituição → publicar evento → acompanhar inscrições no Firebase → alterar informações quando necessário → participantes recebem os avisos configurados.

## 4. Estrutura do projeto

```text
campus-eventos/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx       # Navegação inferior
│   │   ├── index.tsx         # Explorar eventos
│   │   ├── inscricoes.tsx    # Minhas vagas
│   │   ├── avisos.tsx        # Caixa de notificações
│   │   ├── perfil.tsx        # Dados e preferências
│   │   └── organizar.tsx     # Publicação (organizador)
│   ├── evento/[id].tsx       # Detalhes e inscrição
│   ├── notificacoes/ativar.tsx
│   ├── _layout.tsx
│   ├── login.tsx
│   ├── cadastro.tsx
│   └── index.tsx
├── src/
│   ├── components/           # Botão, campos e cartão de evento
│   ├── context/              # Estado de autenticação e perfil
│   ├── lib/                  # Firebase, HTTP e mensagens de erro
│   ├── services/             # Eventos e notificações
│   ├── theme/                # Paleta e tokens visuais
│   └── types/
├── functions/
│   ├── index.js              # Callable functions e gatilhos de push
│   └── scripts/              # Concessão de papel de organizador
├── firestore.rules
├── firestore.indexes.json
├── firebase.json
├── app.json
├── eas.json
└── .env.example
```

## 5. Dependências

O `package.json` já declara as dependências do app. Para instalá-las:

```bash
npm install
npx expo install --fix
```

| Dependência | Uso |
|---|---|
| `expo` | Base do projeto Expo |
| `react` / `react-native` | Interface e runtime mobile |
| `expo-router` | Navegação baseada em arquivos |
| `firebase` | Authentication, Firestore e chamadas de Cloud Functions |
| `@react-native-async-storage/async-storage` | Persistência da sessão do Firebase Auth no dispositivo |
| `expo-notifications` | Permissão, token, notificações locais e recebimento de push |
| `expo-device` | Verificação de dispositivo físico para push |
| `expo-constants` | Leitura do `projectId` do EAS |
| `expo-dev-client` | Build de desenvolvimento para testar push remoto |
| `expo-linking` | Suporte a links e rotas do Expo Router |
| `expo-status-bar` | Barra de status |
| `@expo/vector-icons` | Ícones da interface |
| `react-native-safe-area-context` | Áreas seguras em telas com recortes |
| `react-native-screens` | Infraestrutura nativa de telas |
| `axios` | Cliente HTTP para integrações REST e comunicação com a API de push do Expo no backend |
| `typescript` | Tipagem estática |
| `expo-doctor` | Diagnóstico de configuração e compatibilidade |

O projeto usa Expo SDK 58, React Native 0.88 e React 19.3. Use Node.js **22.13 ou superior** para ficar alinhado ao SDK atual.

### Comandos de instalação explícitos

Em um projeto novo, ou para reinstalar cada grupo:

```bash
# Navegação, Expo e suporte nativo
npx expo install expo-router expo-linking expo-constants expo-status-bar
npx expo install react-native-safe-area-context react-native-screens @expo/vector-icons

# Notificações e build de desenvolvimento
npx expo install expo-notifications expo-device expo-dev-client

# Firebase, persistência e HTTP
npm install firebase @react-native-async-storage/async-storage axios

# Tipagem e diagnóstico
npm install --save-dev typescript expo-doctor @types/react
```

> Prefira `npx expo install` para pacotes Expo/React Native: o comando escolhe versões compatíveis com o SDK instalado. Depois execute `npx expo install --fix` e `npx expo-doctor`.

### Versões declaradas no projeto

O arquivo `package.json` contém as versões usadas pelo aplicativo:

| Pacote | Versão |
|---|---:|
| `expo` | `~58.1.0` |
| `react` | `19.3.0` |
| `react-native` | `0.88.1` |
| `expo-router` | `~58.0.33` |
| `expo-notifications` | `~58.1.10` |
| `expo-device` | `~58.0.5` |
| `expo-constants` | `~58.0.16` |
| `expo-dev-client` | `~58.0.21` |
| `expo-linking` | `~58.0.17` |
| `expo-status-bar` | `~58.0.5` |
| `firebase` | `^12.6.0` |
| `@react-native-async-storage/async-storage` | `^2.2.0` |
| `axios` | `^1.13.2` |
| `@expo/vector-icons` | `^15.0.3` |
| `react-native-safe-area-context` | `~5.11.1` |
| `react-native-screens` | `~4.30.1` |
| `typescript` | `~5.9.3` |
| `@types/react` | `~19.2.0` |
| `expo-doctor` | `^1.17.0` |

O backend em `functions/package.json` usa `firebase-admin` (`^13.6.0`), `firebase-functions` (`^7.1.0`) e `axios` (`^1.13.2`). Para instalar essas dependências, entre na pasta `functions` e execute `npm install`. O Firebase CLI é instalado separadamente com `npm install -g firebase-tools`; o EAS CLI pode ser executado com `npx eas-cli`.

## 6. Configurar Firebase

1. Acesse o Firebase Console e crie um projeto.
2. Em **Authentication → Sign-in method**, habilite **E-mail/senha**.
3. Em **Firestore Database**, crie o banco na região mais próxima dos usuários. A região de Functions configurada no código é `southamerica-east1` (São Paulo); em produção, mantenha os serviços próximos para reduzir latência.
4. Em **Configurações do projeto → Geral → Seus apps**, registre um app Web e copie o objeto de configuração.
5. Copie `.env.example` para `.env` e preencha as variáveis `EXPO_PUBLIC_FIREBASE_*`. No PowerShell, use `Copy-Item .env.example .env`; no CMD, `copy .env.example .env`; no macOS/Linux, `cp .env.example .env`.
6. No `app.json`, substitua `SUBSTITUA_PELO_PROJECT_ID_DO_EAS` pelo UUID do projeto EAS após executar `npx eas-cli init`.
7. Faça login e associe o projeto:

```bash
npm install -g firebase-tools
firebase login
firebase use --add
```

8. Instale as dependências do backend e publique regras, índices e funções:

```bash
cd functions
npm install
cd ..
firebase deploy --only firestore:rules,firestore:indexes,functions
```

As regras estão em `firestore.rules`. Não substitua essas regras por `allow read, write: if true`.

### Autorizar um organizador

Primeiro, crie a conta normalmente no aplicativo. Depois, use uma conta de serviço com acesso administrativo ao Firebase (mantenha o arquivo fora do Git):

**PowerShell:**

```powershell
cd functions
$env:GOOGLE_APPLICATION_CREDENTIALS = (Resolve-Path .\service-account.json).Path
node .\scripts\grant-organizer.js UID_DO_USUARIO
```

**macOS/Linux:**

```bash
cd functions
export GOOGLE_APPLICATION_CREDENTIALS="$(pwd)/service-account.json"
node scripts/grant-organizer.js UID_DO_USUARIO
```

O UID pode ser copiado no Firebase Console → Authentication → Users. O organizador deve sair e entrar novamente para atualizar a custom claim.

## 7. Configurar push remoto

1. Crie/vincule o projeto EAS: `npx eas-cli login` e `npx eas-cli init`.
2. Copie o `projectId` criado para `extra.eas.projectId` no `app.json`.
3. Configure as credenciais de push com `npx eas-cli credentials` (FCM V1 no Android; chave APNs no iOS).
4. Gere e instale um development build:

```bash
npx eas-cli build:configure
npx eas-cli build --profile development --platform android
npx expo start --dev-client
```

Para iOS, gere o build na plataforma macOS/EAS e configure a credencial APNs. O envio remoto precisa de credenciais válidas da plataforma.

**Atenção:** push remoto não funciona no Expo Go para Android nas versões atuais do SDK; use um development build. Notificações locais podem ser testadas no Expo Go, mas a validação ponta a ponta do push deve ser feita em um aparelho/build compatível. O agendamento de lembretes remotos usa Cloud Functions + Cloud Scheduler; a implantação dessas funções agendadas pode exigir o plano Blaze do Firebase/Google Cloud. Configure orçamento e alertas de cobrança antes de ativar em produção.

## 8. Executar

```bash
npm run start
```

Abra o QR code no Expo Go para validar telas e navegação (sem push remoto no Android). Para o development build com push:

```bash
npx expo start --dev-client
```

Verificações úteis:

```bash
npm run typecheck
npx expo-doctor
```

## 9. Modelo de dados no Firestore

```text
users/{uid}
  displayName, email, course, campus, requestedRole
  notificationPreferences: { eventReminders, eventChanges, registrationUpdates }
  devices/{deviceId}: expoPushToken, platform, updatedAt
  notifications/{notificationId}: title, body, eventId, type, isRead, createdAt
  registrations/{eventId}: eventTitle, location, startsAt, status, createdAt

events/{eventId}
  title, description, category, location, speaker
  startsAt, capacity, registeredCount, status, organizerUid
  registrations/{uid}: status, participant, attended, createdAt
  reminders/{uid}_24h: sentAt
```

## 10. Limites e próximos incrementos

O foco desta entrega é cadastro, inscrição, capacidade e notificações. Ainda não foram implementados no aplicativo: check-in por QR Code, registro de presença, geração/validação de certificados, painel de métricas e edição/cancelamento visual de eventos pelo organizador. Essas partes permanecem no escopo futuro descrito no documento original. A tela “Minhas vagas” já prepara o local onde o comprovante e o histórico podem evoluir.

Antes de colocar em produção, também recomendo ativar Firebase App Check, política de privacidade, consentimento LGPD, limites de envio e monitoramento de recibos/erros da API Expo Push. A chave de configuração do Firebase usada no app é pública por natureza; a proteção real depende das regras, da autenticação e dos privilégios mantidos somente no backend.
