export type AgentStatus = 'active' | 'busy' | 'idle' | 'processing' | 'error' | 'offline';
export type AgentOrigin = 'internal' | 'paperclip' | 'openclaw';
export type TaskStatus = 'open' | 'in_progress' | 'done' | 'blocked' | 'paused' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Agent {
  id: string;
  name: string;
  role: string;
  department: string;
  status: AgentStatus;
  origin: AgentOrigin;
  avatarUrl?: string;
  costPerHour: number;
  totalCost: number;
  tasksTotal: number;
  tasksDone: number;
  productivity: number;
  createdAt: string;
  updatedAt: string;
  tasks?: Task[];
  sentMessages?: Message[];
  logs?: EventLog[];
  metrics?: Metric[];
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  agentId?: string;
  agent?: Agent;
  createdAt: string;
  updatedAt: string;
  dueAt?: string;
}

export interface Message {
  id: string;
  content: string;
  senderId?: string;
  sender?: Agent;
  senderType: 'agent' | 'human';
  conversationId?: string;
  conversation?: Conversation;
  taskId?: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title?: string;
  createdAt: string;
  updatedAt: string;
  messages?: Message[];
  participants?: ConversationParticipant[];
}

export interface ConversationParticipant {
  id: string;
  conversationId: string;
  agentId: string;
  agent: Agent;
  role: string;
}

export interface Approval {
  id: string;
  title: string;
  description?: string;
  amount?: number;
  currency: string;
  status: ApprovalStatus;
  requestedBy?: string;
  createdAt: string;
  resolvedAt?: string;
  resolution?: string;
}

export interface EventLog {
  id: string;
  agentId?: string;
  agent?: Agent;
  type: string;
  payload: string;
  createdAt: string;
}

export interface Metric {
  id: string;
  agentId?: string;
  type: string;
  value: number;
  recordedAt: string;
}

export interface Stats {
  totalAgents: number;
  onlineAgents: number;
  openTasks: number;
  pendingApprovals: number;
  doneTasks: number;
  totalTasks: number;
  errorAgents: number;
  totalCost: number;
  avgProductivity: number;
  throughput: number;
}

export type View =
  | 'dashboard'
  | 'orgchart'
  | 'office'
  | 'agent'
  | 'timeline'
  | 'approvals'
  | 'chat'
  | 'tasks';
