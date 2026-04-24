import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useHiveStore } from '../store';
import type { Agent, Task, Message, Approval, EventLog } from '../types';

const SOCKET_URL = 'http://localhost:3001';

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socketInstance;
}

export function useSocket() {
  const {
    setConnected,
    updateAgent,
    addMessage,
    addTask,
    updateTask,
    addApproval,
    updateApproval,
    addEventLog,
    addNotification,
  } = useHiveStore();

  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const socket = getSocket();

    socket.on('connect', () => {
      setConnected(true);
      addNotification({
        id: `notif-${Date.now()}`,
        type: 'success',
        title: 'Conectado',
        message: 'CommandHive online — dados sincronizados.',
        timestamp: Date.now(),
      });
    });

    socket.on('disconnect', () => {
      setConnected(false);
      addNotification({
        id: `notif-${Date.now()}`,
        type: 'warning',
        title: 'Desconectado',
        message: 'Conexão perdida. Reconectando...',
        timestamp: Date.now(),
      });
    });

    socket.on('agent:update', (data: Partial<Agent> & { agentId: string }) => {
      updateAgent(data.agentId, data);
      addEventLog({
        id: `log-${Date.now()}`,
        agentId: data.agentId,
        type: 'agent:update',
        payload: JSON.stringify(data),
        createdAt: new Date().toISOString(),
      });
    });

    socket.on('message:new', (message: Message) => {
      addMessage(message);
      addEventLog({
        id: `log-${Date.now()}`,
        agentId: message.senderId,
        type: 'message:new',
        payload: JSON.stringify({ content: message.content }),
        createdAt: new Date().toISOString(),
      });
    });

    socket.on('approval:requested', (approval: Approval) => {
      addApproval(approval);
      addNotification({
        id: `notif-${Date.now()}`,
        type: 'warning',
        title: 'Aprovação Solicitada',
        message: approval.title,
        timestamp: Date.now(),
      });
    });

    socket.on('approval:resolved', (approval: Approval & { action: string }) => {
      updateApproval(approval.id, approval);
      addNotification({
        id: `notif-${Date.now()}`,
        type: approval.action === 'approved' ? 'success' : 'error',
        title: `Aprovação ${approval.action === 'approved' ? 'Confirmada' : 'Rejeitada'}`,
        message: approval.title,
        timestamp: Date.now(),
      });
    });

    socket.on('task:new', (task: Task) => {
      addTask(task);
      addEventLog({
        id: `log-${Date.now()}`,
        agentId: task.agentId,
        type: 'task:new',
        payload: JSON.stringify({ title: task.title }),
        createdAt: new Date().toISOString(),
      });
    });

    socket.on('task:update', (task: Task) => {
      updateTask(task.id, task);
      addEventLog({
        id: `log-${Date.now()}`,
        agentId: task.agentId,
        type: 'task:update',
        payload: JSON.stringify({ status: task.status }),
        createdAt: new Date().toISOString(),
      });
    });

    socket.on('task:done', (task: Task) => {
      updateTask(task.id, { ...task, status: 'done' });
      addNotification({
        id: `notif-${Date.now()}`,
        type: 'success',
        title: 'Tarefa Concluída',
        message: task.title,
        timestamp: Date.now(),
      });
      addEventLog({
        id: `log-${Date.now()}`,
        agentId: task.agentId,
        type: 'task:done',
        payload: JSON.stringify({ title: task.title }),
        createdAt: new Date().toISOString(),
      });
    });

    socket.on('error:new', (data: { agentId: string; code: number; message: string }) => {
      updateAgent(data.agentId, { status: 'error' });
      addNotification({
        id: `notif-${Date.now()}`,
        type: 'error',
        title: `Erro — Agente ${data.agentId}`,
        message: data.message,
        timestamp: Date.now(),
      });
      addEventLog({
        id: `log-${Date.now()}`,
        agentId: data.agentId,
        type: 'error:new',
        payload: JSON.stringify(data),
        createdAt: new Date().toISOString(),
      });
    });

    socket.on('metric:update', (data: EventLog) => {
      addEventLog({
        id: `log-${Date.now()}`,
        type: 'metric:update',
        payload: JSON.stringify(data),
        createdAt: new Date().toISOString(),
      });
    });

    return () => {
      // keep socket alive across views; don't disconnect on unmount
    };
  }, []);

  return getSocket();
}
