# CommandHive — AI Agent Operations Center

Painel operacional visual para gerenciar agentes de IA como funcionários de uma empresa digital.
Compatível com **Paperclip** e **OpenClaw**.

## Stack

| Camada | Tecnologias |
|--------|-------------|
| Frontend | React 18 · TypeScript · Vite · TailwindCSS · Framer Motion · PixiJS · React Flow · Zustand · Socket.IO Client |
| Backend | Node.js · Express · TypeScript · Socket.IO · Prisma ORM · SQLite |
| Integrações | Paperclip · OpenClaw |

## Funcionalidades

- Visualização de agentes em tempo real com animações PixiJS
- Organograma interativo com React Flow
- Central de aprovações com ações imediatas
- Chat operacional com agentes e grupos
- Controle de tarefas (criar, pausar, cancelar, reatribuir, prioridade)
- Timeline global de eventos
- Dashboard executivo com KPIs
- WebSockets bidirecional em tempo real
- Dados mockados prontos para uso

## Instalação

```bash
# Instalar todas as dependências
npm run install:all

# Configurar banco de dados e popular dados
npm run db:setup

# Iniciar frontend e backend simultaneamente
npm run dev
```

O frontend estará em `http://localhost:5173`  
O backend estará em `http://localhost:3001`

## Estrutura

```
CommandHive/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma       # Schema SQLite
│   └── src/
│       ├── server.ts           # Express + Socket.IO
│       ├── routes/             # REST API endpoints
│       ├── socket/             # WebSocket handlers
│       └── integrations/
│           ├── paperclip.ts    # Integração Paperclip
│           └── openclaw.ts     # Integração OpenClaw
└── frontend/
    └── src/
        ├── components/
│       │   ├── Dashboard/      # KPIs e visão geral
│       │   ├── OrgChart/       # React Flow organograma
│       │   ├── AgentProfile/   # Perfil e chat com agente
│       │   ├── Timeline/       # Timeline global
│       │   ├── Approvals/      # Central de aprovações
│       │   ├── Chat/           # Chat operacional
│       │   ├── Tasks/          # Controle de tarefas
│       │   ├── PixiCanvas/     # Animações PixiJS
│       │   └── Sidebar/        # Navegação lateral
│       ├── hooks/
│       │   ├── useSocket.ts    # Socket.IO client
│       │   ├── useDataLoader.ts# Carregamento inicial
│       │   └── usePixiCanvas.ts# Lógica PixiJS
│       ├── store/              # Zustand global store
│       └── types/              # TypeScript types
```

## Integrações

### Paperclip

**1. Credenciais** — adicione ao `backend/.env`:

```env
PAPERCLIP_BASE_URL=https://api.paperclip.ai
PAPERCLIP_API_KEY=sua_chave_aqui
```

**2. Ative no `backend/src/server.ts`:**

```ts
import { createPaperclipIntegration } from './integrations/paperclip';

const paperclip = createPaperclipIntegration();

// Importar agentes do Paperclip no startup
const pcAgents = await paperclip.importAgents();
for (const agent of pcAgents) {
  await prisma.agent.upsert({
    where: { id: agent.id },
    update: { status: agent.status as any },
    create: {
      id: agent.id,
      name: agent.name,
      role: agent.role,
      department: agent.department,
      status: agent.status as any,
      origin: 'paperclip',
      costPerHour: 0,
      totalCost: 0,
      tasksTotal: 0,
      tasksDone: 0,
      productivity: 0,
    },
  });
}
```

**3. Rota de webhook** — configure no painel do Paperclip a URL `https://seu-dominio.com/webhooks/paperclip` e adicione ao servidor:

```ts
app.post('/webhooks/paperclip', (req, res) => {
  paperclip.receiveWebhook(req.body);
  io.emit('agent:update', req.body);
  res.json({ ok: true });
});
```

| Método | O que faz |
|--------|-----------|
| `importAgents()` | Busca lista de agentes do Paperclip |
| `syncDepartments()` | Sincroniza estrutura de departamentos |
| `receiveWebhook(payload)` | Processa eventos em tempo real |
| `sendCommand(agentId, cmd, params)` | Envia comando para agente |
| `getAgentStatus(agentId)` | Consulta status atual de agente |

---

### OpenClaw

**1. Credenciais** — adicione ao `backend/.env`:

```env
OPENCLAW_BASE_URL=https://api.openclaw.io
OPENCLAW_API_KEY=sua_chave_aqui
```

**2. Ative no `backend/src/server.ts`:**

```ts
import { createOpenClawIntegration } from './integrations/openclaw';

const openclaw = createOpenClawIntegration();

// Capturar logs do OpenClaw e persistir
const logs = await openclaw.captureLogs(new Date(Date.now() - 60_000));
for (const log of logs) {
  await prisma.eventLog.create({
    data: {
      agentId: log.agentId,
      type: log.level,
      payload: JSON.stringify(log.metadata ?? {}),
    },
  });
}

// Sincronizar tarefas concluídas
const doneTasks = await openclaw.getCompletedTasks();
for (const task of doneTasks) {
  await prisma.task.updateMany({
    where: { id: task.id },
    data: { status: 'done' },
  });
}

// Subscrever stream de eventos em tempo real
await openclaw.receiveEvents((event) => {
  io.emit(event.type, event.payload);
});
```

**3. Rota de webhook:**

```ts
app.post('/webhooks/openclaw', (req, res) => {
  openclaw.receiveEvents((event) => io.emit(event.type, event.payload));
  res.json({ ok: true });
});
```

| Método | O que faz |
|--------|-----------|
| `captureLogs(since?)` | Busca logs desde uma data (padrão: últimos 60s) |
| `getCompletedTasks(agentId?)` | Lista tarefas concluídas, opcionalmente por agente |
| `receiveEvents(handler)` | Subscreve stream de eventos (SSE/WebSocket) |
| `sendCommand(agentId, cmd, params)` | Envia comando para agente no OpenClaw |
| `monitorAutomations()` | Lista automações ativas e seus estados |

---

## WebSocket Events

### Recebidos
- `agent:update` — status do agente mudou
- `message:new` — nova mensagem
- `approval:requested` — aprovação solicitada
- `task:new` / `task:update` / `task:done`
- `error:new` — erro detectado
- `metric:update` — métrica atualizada

### Enviados
- `human:approve` / `human:reject` / `human:comment`
- `agent:message` — mensagem para agente
- `task:create` / `task:pause` / `task:cancel` / `task:reassign`

## REST API

```
GET  /agents          — listar agentes
GET  /agents/:id      — agente com tarefas, mensagens e logs
POST /agents/:id/message — enviar mensagem para agente
GET  /tasks           — listar tarefas
POST /task            — criar tarefa
PATCH /tasks/:id      — atualizar tarefa
GET  /approvals       — listar aprovações
POST /approvals/:id/approve
POST /approvals/:id/reject
GET  /messages        — mensagens (query: conversationId, agentId)
GET  /messages/conversations — listar conversas
GET  /stats           — KPIs globais
GET  /logs            — logs de eventos
POST /events          — registrar evento
```
