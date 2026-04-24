import { create } from 'zustand';
import type {
  Agent, Task, Message, Approval, EventLog, Stats, Conversation, View,
} from '../types';

interface HiveState {
  // Navigation
  currentView: View;
  selectedAgentId: string | null;
  selectedConversationId: string | null;

  // Data
  agents: Agent[];
  tasks: Task[];
  approvals: Approval[];
  messages: Message[];
  conversations: Conversation[];
  eventLogs: EventLog[];
  stats: Stats | null;

  // UI state
  isConnected: boolean;
  notifications: Notification[];

  // Actions — navigation
  setView: (view: View) => void;
  selectAgent: (id: string | null) => void;
  selectConversation: (id: string | null) => void;

  // Actions — data setters
  setAgents: (agents: Agent[]) => void;
  setTasks: (tasks: Task[]) => void;
  setApprovals: (approvals: Approval[]) => void;
  setMessages: (messages: Message[]) => void;
  setConversations: (conversations: Conversation[]) => void;
  setEventLogs: (logs: EventLog[]) => void;
  setStats: (stats: Stats) => void;
  setConnected: (connected: boolean) => void;

  // Actions — real-time updates
  updateAgent: (agentId: string, data: Partial<Agent>) => void;
  addMessage: (message: Message) => void;
  addTask: (task: Task) => void;
  updateTask: (taskId: string, data: Partial<Task>) => void;
  addApproval: (approval: Approval) => void;
  updateApproval: (approvalId: string, data: Partial<Approval>) => void;
  addEventLog: (log: EventLog) => void;
  addNotification: (notification: Notification) => void;
  removeNotification: (id: string) => void;
}

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message: string;
  timestamp: number;
}

export const useHiveStore = create<HiveState>((set) => ({
  currentView: 'dashboard',
  selectedAgentId: null,
  selectedConversationId: null,

  agents: [],
  tasks: [],
  approvals: [],
  messages: [],
  conversations: [],
  eventLogs: [],
  stats: null,

  isConnected: false,
  notifications: [],

  setView: (view) => set({ currentView: view }),
  selectAgent: (id) => set({ selectedAgentId: id }),
  selectConversation: (id) => set({ selectedConversationId: id }),

  setAgents: (agents) => set({ agents }),
  setTasks: (tasks) => set({ tasks }),
  setApprovals: (approvals) => set({ approvals }),
  setMessages: (messages) => set({ messages }),
  setConversations: (conversations) => set({ conversations }),
  setEventLogs: (logs) => set({ eventLogs: logs }),
  setStats: (stats) => set({ stats }),
  setConnected: (connected) => set({ isConnected: connected }),

  updateAgent: (agentId, data) =>
    set((state) => ({
      agents: state.agents.map((a) => (a.id === agentId ? { ...a, ...data } : a)),
    })),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages.slice(-200), message],
    })),

  addTask: (task) =>
    set((state) => ({
      tasks: [task, ...state.tasks],
    })),

  updateTask: (taskId, data) =>
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, ...data } : t)),
    })),

  addApproval: (approval) =>
    set((state) => ({
      approvals: [approval, ...state.approvals],
    })),

  updateApproval: (approvalId, data) =>
    set((state) => ({
      approvals: state.approvals.map((a) => (a.id === approvalId ? { ...a, ...data } : a)),
    })),

  addEventLog: (log) =>
    set((state) => ({
      eventLogs: [log, ...state.eventLogs.slice(0, 199)],
    })),

  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications.slice(0, 9)],
    })),

  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),
}));
