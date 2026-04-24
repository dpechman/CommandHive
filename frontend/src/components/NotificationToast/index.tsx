import { motion, AnimatePresence } from 'framer-motion';
import { useHiveStore } from '../../store';
import type { Notification } from '../../store';

const TYPE_COLORS: Record<Notification['type'], string> = {
  info: '#00d4ff',
  success: '#00ff88',
  warning: '#ffb300',
  error: '#ff3366',
};

const TYPE_ICONS: Record<Notification['type'], string> = {
  info: 'ℹ',
  success: '✓',
  warning: '⚠',
  error: '✗',
};

export function NotificationToast() {
  const { notifications, removeNotification } = useHiveStore();

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {notifications.slice(0, 5).map((notif) => {
          const color = TYPE_COLORS[notif.type];
          return (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              onAnimationComplete={() => {
                setTimeout(() => removeNotification(notif.id), 4000);
              }}
              className="pointer-events-auto rounded-xl p-3 flex items-start gap-3 min-w-[280px] max-w-xs"
              style={{
                background: 'linear-gradient(135deg, #0d1526 0%, #111c35 100%)',
                border: `1px solid ${color}44`,
                boxShadow: `0 4px 24px ${color}22`,
              }}
            >
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5"
                style={{ backgroundColor: `${color}22`, color }}
              >
                {TYPE_ICONS[notif.type]}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white">{notif.title}</p>
                <p className="text-[10px] text-slate-400 truncate">{notif.message}</p>
              </div>
              <button
                onClick={() => removeNotification(notif.id)}
                className="text-slate-600 hover:text-white text-xs flex-shrink-0 transition-colors"
              >
                ✕
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
