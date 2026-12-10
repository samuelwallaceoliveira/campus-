export function friendlyError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : '';
  const messages: Record<string, string> = {
    'auth/email-already-in-use': 'Este e-mail já possui uma conta. Entre ou recupere sua senha.',
    'auth/invalid-email': 'Informe um e-mail válido.',
    'auth/weak-password': 'Use uma senha com pelo menos 8 caracteres.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'Não encontramos uma conta com esse e-mail.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente novamente.',
    'functions/already-exists': 'Você já está inscrito neste evento.',
    'functions/resource-exhausted': 'As vagas deste evento acabaram.',
    'functions/failed-precondition': 'Este evento não está aceitando inscrições.',
    'functions/permission-denied': 'Sua conta não tem permissão para esta ação.',
    'functions/unauthenticated': 'Entre novamente para continuar.',
  };
  return messages[code] ?? (error instanceof Error ? error.message : 'Ocorreu um erro inesperado. Tente novamente.');
}
