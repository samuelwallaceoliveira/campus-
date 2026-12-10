# Revisão do projeto — Campus+

## Diagnóstico do material fornecido

- **Páginas 1–3 — problema e indicadores:** o documento descreve a dispersão entre SUAP, portal, e-mail, Instagram, WhatsApp e murais, além da sobrecarga de mensagens. A pesquisa citada relata que 40% dos 102 estudantes consultados no IFPB já perderam oportunidades. A projeção de 60% para 100% de alcance é hipotética, não uma medição de impacto do produto.
- **Página 4 — persona:** Lucas é um estudante com rotina ocupada, interesse em tecnologia, cursos e atividades acadêmicas. O texto destaca a necessidade de informações objetivas e de um fluxo de inscrição simples, sobretudo pelo celular.
- **Página 5 — solução e MVP:** a proposta centraliza publicação, filtros, inscrições, notificações, presença, certificados e estatísticas.
- **Página 6 — jornada:** o participante percorre descoberta, detalhes, inscrição, notificações, participação e certificado. O organizador cria e publica, gerencia inscritos, registra presença, acompanha estatísticas e emite certificados.
- **Páginas 7–11 — protótipo:** mostram telas de acesso/cadastro, eventos da semana, detalhes, ingressos do usuário e notificações. A identidade usa verde como cor dominante.

## Riscos encontrados e correções propostas

| Risco no fluxo | Consequência | Decisão desta implementação |
|---|---|---|
| Cadastro com muitos campos ou pouco contexto | Desistência antes da primeira inscrição | Campos essenciais, validação e feedback no próprio formulário |
| Permissão de notificação pedida sem explicação | Recusa do usuário | Tela dedicada após o cadastro, com benefícios e opção “Agora não” |
| Botão de inscrição sem validação central | Duplicidade ou excesso de vagas | Callable Function com transação no Firestore |
| Avisos misturados aos comprovantes | Usuário não sabe se está inscrito | Abas distintas “Minhas vagas” e “Avisos” |
| Campo “docente” tratado como autorização | Elevação indevida de privilégio | Solicitação de perfil separada de custom claim administrativa |
| Alterações de data/local não comunicadas | Deslocamento perdido ou ausência | Gatilho de alteração do evento envia aviso aos inscritos |
| Push só no dispositivo ativo | Não funciona se app for reinstalado ou usuário usar outro aparelho | Token remoto associado a cada usuário/dispositivo; lembretes locais como complemento |

## Escopo concluído nesta versão

**Implementado:** autenticação e perfil; verificação de e-mail e recuperação de senha; listagem, busca e categoria; detalhe do evento; inscrição/cancelamento com limite de vagas; agenda de inscrições; caixa de notificações; preferências; token Expo; lembrete local de 24h/1h; lembrete remoto de 24h; aviso remoto de inscrição e alteração; criação de evento para organizador autorizado.

**Futuro:** check-in QR, presença, certificados, dashboard/indicadores, filtros combinados por curso/público/data, gestão de participantes pelo organizador e atualização/cancelamento visual de eventos.

## Métricas recomendadas para validar o impacto

1. Conversão do cadastro: cadastros concluídos / cadastros iniciados.
2. Ativação de notificações: usuários que autorizam push / usuários cadastrados.
3. Conversão por evento: inscrições confirmadas / visualizações de detalhes.
4. Comparecimento: check-ins / inscrições confirmadas.
5. Taxa de cancelamento e não comparecimento por categoria, curso e antecedência do aviso.
6. Entrega de push: tickets aceitos, recibos Expo, tokens inválidos e falhas por plataforma.

Essas métricas devem ser coletadas no produto; não devem ser inferidas a partir das estimativas do documento.
