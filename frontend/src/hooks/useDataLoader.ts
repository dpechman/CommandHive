import { useEffect } from 'react';
import { useHiveStore } from '../store';
import type { Stats } from '../types';

const BASE = '';

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<T>;
}

export function useDataLoader() {
  const { setAgents, setTasks, setApprovals, setMessages, setConversations, setEventLogs, setStats } =
    useHiveStore();

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const [agents, tasks, approvals, messages, conversations, logs, stats] = await Promise.all([
          apiFetch('/agents'),
          apiFetch('/tasks'),
          apiFetch('/approvals'),
          apiFetch('/messages'),
          apiFetch('/messages/conversations'),
          apiFetch('/logs'),
          apiFetch<Stats>('/stats'),
        ]);
        if (!alive) return;
        setAgents(agents as never);
        setTasks(tasks as never);
        setApprovals(approvals as never);
        setMessages(messages as never);
        setConversations(conversations as never);
        setEventLogs(logs as never);
        setStats(stats);
      } catch (err) {
        console.error('[DataLoader] Failed to load initial data:', err);
      }
    }

    void load();

    // Refresh stats every 15s
    const statsInterval = setInterval(async () => {
      try {
        const stats = await apiFetch<Stats>('/stats');
        if (alive) setStats(stats);
      } catch (_) { /* ignore */ }
    }, 15000);

    return () => {
      alive = false;
      clearInterval(statsInterval);
    };
  }, []);
}
