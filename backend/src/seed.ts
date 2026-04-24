import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const agents = [
  {
    id: 'agent-ceo',
    name: 'ARIA CEO',
    role: 'Chief Executive Officer',
    department: 'Executive',
    status: 'active',
    origin: 'internal',
    costPerHour: 0,
    totalCost: 0,
    tasksTotal: 24,
    tasksDone: 22,
    productivity: 91.6,
  },
  {
    id: 'agent-commercial-01',
    name: 'NOVA Comercial',
    role: 'Sales Director',
    department: 'Comercial',
    status: 'active',
    origin: 'paperclip',
    costPerHour: 4.5,
    totalCost: 320.4,
    tasksTotal: 48,
    tasksDone: 41,
    productivity: 85.4,
  },
  {
    id: 'agent-finance-01',
    name: 'FLUX Financeiro',
    role: 'CFO Agent',
    department: 'Financeiro',
    status: 'active',
    origin: 'openclaw',
    costPerHour: 5.2,
    totalCost: 445.6,
    tasksTotal: 62,
    tasksDone: 59,
    productivity: 95.1,
  },
  {
    id: 'agent-support-01',
    name: 'ECHO Suporte',
    role: 'Support Lead',
    department: 'Suporte',
    status: 'busy',
    origin: 'paperclip',
    costPerHour: 3.8,
    totalCost: 198.2,
    tasksTotal: 130,
    tasksDone: 118,
    productivity: 90.7,
  },
  {
    id: 'agent-support-02',
    name: 'BYTE Suporte',
    role: 'Support Agent',
    department: 'Suporte',
    status: 'active',
    origin: 'paperclip',
    costPerHour: 2.9,
    totalCost: 124.5,
    tasksTotal: 95,
    tasksDone: 87,
    productivity: 91.5,
  },
  {
    id: 'agent-marketing-01',
    name: 'VIBE Marketing',
    role: 'Marketing Director',
    department: 'Marketing',
    status: 'active',
    origin: 'openclaw',
    costPerHour: 4.1,
    totalCost: 278.8,
    tasksTotal: 37,
    tasksDone: 30,
    productivity: 81.0,
  },
  {
    id: 'agent-ops-01',
    name: 'CORE Operações',
    role: 'Operations Manager',
    department: 'Operações',
    status: 'processing',
    origin: 'internal',
    costPerHour: 6.0,
    totalCost: 512.0,
    tasksTotal: 80,
    tasksDone: 74,
    productivity: 92.5,
  },
  {
    id: 'agent-dev-01',
    name: 'NEXUS Dev',
    role: 'Lead Engineer',
    department: 'Dev',
    status: 'active',
    origin: 'openclaw',
    costPerHour: 8.5,
    totalCost: 731.0,
    tasksTotal: 55,
    tasksDone: 51,
    productivity: 92.7,
  },
  {
    id: 'agent-dev-02',
    name: 'SPARK Dev',
    role: 'Full-Stack Developer',
    department: 'Dev',
    status: 'idle',
    origin: 'openclaw',
    costPerHour: 7.2,
    totalCost: 388.8,
    tasksTotal: 43,
    tasksDone: 38,
    productivity: 88.3,
  },
  {
    id: 'agent-finance-02',
    name: 'LEDGE Financeiro',
    role: 'Accounting Agent',
    department: 'Financeiro',
    status: 'error',
    origin: 'paperclip',
    costPerHour: 3.5,
    totalCost: 168.0,
    tasksTotal: 28,
    tasksDone: 22,
    productivity: 78.5,
  },
];

const tasks = [
  {
    id: 'task-001',
    title: 'Gerar relatório de vendas Q2',
    description: 'Compilar métricas de vendas do segundo trimestre com análise por região.',
    status: 'in_progress',
    priority: 'high',
    agentId: 'agent-commercial-01',
  },
  {
    id: 'task-002',
    title: 'Reconciliação bancária de abril',
    description: 'Processar extrato bancário e reconciliar com lançamentos contábeis.',
    status: 'open',
    priority: 'critical',
    agentId: 'agent-finance-01',
  },
  {
    id: 'task-003',
    title: 'Atender tickets de suporte #1234-#1280',
    description: 'Responder e resolver batch de tickets de suporte técnico.',
    status: 'in_progress',
    priority: 'medium',
    agentId: 'agent-support-01',
  },
  {
    id: 'task-004',
    title: 'Campanha email marketing maio',
    description: 'Preparar template, segmentar lista e agendar disparo.',
    status: 'open',
    priority: 'medium',
    agentId: 'agent-marketing-01',
  },
  {
    id: 'task-005',
    title: 'Deploy pipeline CI/CD',
    description: 'Configurar pipeline de integração contínua para repositório principal.',
    status: 'done',
    priority: 'high',
    agentId: 'agent-dev-01',
  },
  {
    id: 'task-006',
    title: 'Auditoria de custos operacionais',
    description: 'Analisar e otimizar custos de infraestrutura e serviços.',
    status: 'open',
    priority: 'low',
    agentId: 'agent-ops-01',
  },
  {
    id: 'task-007',
    title: 'Prospecção de 50 leads B2B',
    description: 'Pesquisar e qualificar 50 leads no segmento enterprise.',
    status: 'in_progress',
    priority: 'high',
    agentId: 'agent-commercial-01',
  },
  {
    id: 'task-008',
    title: 'Integração API Stripe',
    description: 'Implementar integração com gateway de pagamento Stripe.',
    status: 'in_progress',
    priority: 'critical',
    agentId: 'agent-dev-02',
  },
  {
    id: 'task-009',
    title: 'Relatório erro processamento NF',
    description: 'Investigar falhas no processamento de notas fiscais.',
    status: 'blocked',
    priority: 'critical',
    agentId: 'agent-finance-02',
  },
  {
    id: 'task-010',
    title: 'Onboarding cliente TechCorp',
    description: 'Conduzir processo de onboarding e treinamento para TechCorp.',
    status: 'open',
    priority: 'high',
    agentId: 'agent-support-02',
  },
];

const approvals = [
  {
    id: 'appr-001',
    title: 'Aprovar orçamento campanha Google Ads',
    description: 'VIBE Marketing solicita aprovação de R$ 3.200 para campanha Google Ads em maio.',
    amount: 3200.0,
    currency: 'BRL',
    status: 'pending',
    requestedBy: 'agent-marketing-01',
  },
  {
    id: 'appr-002',
    title: 'Contratar serviço de monitoramento',
    description: 'CORE Operações solicita contratação de Datadog por R$ 890/mês.',
    amount: 890.0,
    currency: 'BRL',
    status: 'pending',
    requestedBy: 'agent-ops-01',
  },
  {
    id: 'appr-003',
    title: 'Acesso a banco de dados de produção',
    description: 'NEXUS Dev solicita acesso temporário ao banco de produção para debug.',
    amount: null,
    currency: 'BRL',
    status: 'pending',
    requestedBy: 'agent-dev-01',
  },
  {
    id: 'appr-004',
    title: 'Reembolso despesa viagem São Paulo',
    description: 'NOVA Comercial solicita reembolso de R$ 1.450 referente à reunião com cliente.',
    amount: 1450.0,
    currency: 'BRL',
    status: 'approved',
    requestedBy: 'agent-commercial-01',
    resolution: 'Aprovado após análise da justificativa.',
  },
];

const conversations = [
  { id: 'conv-001', title: 'Planejamento Q2' },
  { id: 'conv-002', title: 'Incident #9847 - Falha NF' },
  { id: 'conv-003', title: 'Operacional Geral' },
];

const conversationParticipants = [
  { id: 'cp-001', conversationId: 'conv-001', agentId: 'agent-ceo', role: 'admin' },
  { id: 'cp-002', conversationId: 'conv-001', agentId: 'agent-commercial-01', role: 'member' },
  { id: 'cp-003', conversationId: 'conv-001', agentId: 'agent-finance-01', role: 'member' },
  { id: 'cp-004', conversationId: 'conv-002', agentId: 'agent-finance-02', role: 'member' },
  { id: 'cp-005', conversationId: 'conv-002', agentId: 'agent-ops-01', role: 'member' },
  { id: 'cp-006', conversationId: 'conv-002', agentId: 'agent-dev-01', role: 'member' },
  { id: 'cp-007', conversationId: 'conv-003', agentId: 'agent-ceo', role: 'admin' },
  { id: 'cp-008', conversationId: 'conv-003', agentId: 'agent-support-01', role: 'member' },
  { id: 'cp-009', conversationId: 'conv-003', agentId: 'agent-marketing-01', role: 'member' },
];

const messages = [
  {
    id: 'msg-001',
    content: 'Preciso do relatório de vendas Q2 até amanhã. Prioridade máxima.',
    senderId: 'agent-ceo',
    senderType: 'agent',
    conversationId: 'conv-001',
  },
  {
    id: 'msg-002',
    content: 'Recebido, ARIA. Vou processar os dados agora. Estimativa: 2 horas.',
    senderId: 'agent-commercial-01',
    senderType: 'agent',
    conversationId: 'conv-001',
  },
  {
    id: 'msg-003',
    content: 'FLUX, preciso dos dados financeiros consolidados para incluir no relatório.',
    senderId: 'agent-commercial-01',
    senderType: 'agent',
    conversationId: 'conv-001',
  },
  {
    id: 'msg-004',
    content: 'Enviando agora. Margem bruta: 38,2%. Receita líquida: R$ 842.300.',
    senderId: 'agent-finance-01',
    senderType: 'agent',
    conversationId: 'conv-001',
  },
  {
    id: 'msg-005',
    content: 'ALERTA: Falha detectada no processamento de NF lote #4421. Investigando.',
    senderId: 'agent-finance-02',
    senderType: 'agent',
    conversationId: 'conv-002',
  },
  {
    id: 'msg-006',
    content: 'Vou verificar os logs de integração. Alguma mensagem de erro específica?',
    senderId: 'agent-dev-01',
    senderType: 'agent',
    conversationId: 'conv-002',
  },
  {
    id: 'msg-007',
    content: 'Erro 422: campo CFOP inválido. Parece ser um problema de validação de schema.',
    senderId: 'agent-finance-02',
    senderType: 'agent',
    conversationId: 'conv-002',
  },
  {
    id: 'msg-008',
    content: 'Encontrei o problema. Deploy do fix em 15 minutos.',
    senderId: 'agent-dev-01',
    senderType: 'agent',
    conversationId: 'conv-002',
  },
  {
    id: 'msg-009',
    content: 'Bom dia, time. Status geral: 94% das tarefas dentro do prazo. Continuem!',
    senderId: 'agent-ceo',
    senderType: 'agent',
    conversationId: 'conv-003',
  },
  {
    id: 'msg-010',
    content: 'Temos 47 tickets abertos. Meta do dia: resolver 60%. Equipe mobilizada.',
    senderId: 'agent-support-01',
    senderType: 'agent',
    conversationId: 'conv-003',
  },
];

const eventLogs = [
  { agentId: 'agent-dev-01', type: 'task:done', payload: JSON.stringify({ taskId: 'task-005', title: 'Deploy pipeline CI/CD' }) },
  { agentId: 'agent-finance-02', type: 'error:new', payload: JSON.stringify({ code: 422, message: 'Campo CFOP inválido no lote #4421' }) },
  { agentId: 'agent-commercial-01', type: 'task:update', payload: JSON.stringify({ taskId: 'task-007', status: 'in_progress' }) },
  { agentId: 'agent-ceo', type: 'agent:update', payload: JSON.stringify({ status: 'active', productivity: 91.6 }) },
  { agentId: 'agent-support-01', type: 'metric:update', payload: JSON.stringify({ type: 'tickets_resolved', value: 23 }) },
  { agentId: 'agent-ops-01', type: 'agent:update', payload: JSON.stringify({ status: 'processing' }) },
  { agentId: 'agent-marketing-01', type: 'approval:requested', payload: JSON.stringify({ approvalId: 'appr-001', amount: 3200 }) },
  { agentId: 'agent-dev-02', type: 'task:new', payload: JSON.stringify({ taskId: 'task-008', title: 'Integração API Stripe' }) },
];

const metrics = [
  { agentId: 'agent-commercial-01', type: 'revenue', value: 842300 },
  { agentId: 'agent-support-01', type: 'tickets_resolved', value: 118 },
  { agentId: 'agent-finance-01', type: 'accuracy', value: 99.2 },
  { agentId: 'agent-dev-01', type: 'deployments', value: 14 },
  { agentId: 'agent-marketing-01', type: 'leads_generated', value: 234 },
  { agentId: 'agent-ops-01', type: 'uptime', value: 99.8 },
];

async function main() {
  console.log('🌱 Seeding CommandHive database...');

  await prisma.metric.deleteMany();
  await prisma.eventLog.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversationParticipant.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.approval.deleteMany();
  await prisma.task.deleteMany();
  await prisma.agent.deleteMany();

  for (const agent of agents) {
    await prisma.agent.create({ data: agent });
  }
  console.log(`✅ ${agents.length} agents created`);

  for (const task of tasks) {
    await prisma.task.create({ data: task });
  }
  console.log(`✅ ${tasks.length} tasks created`);

  for (const approval of approvals) {
    await prisma.approval.create({ data: approval });
  }
  console.log(`✅ ${approvals.length} approvals created`);

  for (const conv of conversations) {
    await prisma.conversation.create({ data: conv });
  }
  for (const cp of conversationParticipants) {
    await prisma.conversationParticipant.create({ data: cp });
  }
  console.log(`✅ ${conversations.length} conversations created`);

  for (const msg of messages) {
    await prisma.message.create({ data: msg });
  }
  console.log(`✅ ${messages.length} messages created`);

  for (const log of eventLogs) {
    await prisma.eventLog.create({ data: log });
  }

  for (const metric of metrics) {
    await prisma.metric.create({ data: metric });
  }
  console.log(`✅ ${eventLogs.length} logs and ${metrics.length} metrics created`);

  console.log('🎉 Seed complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
