import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { connectSocket, disconnectSocket, getSocket } from '../services/socket';
import { useAuth } from './AuthContext';
import { useToast } from '../components/common/toast/ToastContext';
import { notificationKeys } from '../hooks/useNotifications';

interface RealtimeNotification {
  title: string;
  message: string;
  type?: string;
}

interface SocketContextValue {
  joinProject: (projectId: string) => void;
  leaveProject: (projectId: string) => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

/**
 * Owns the Socket.IO lifecycle. Connects when a user is authenticated and wires
 * server push events into React Query cache invalidation + toasts:
 *  - `notification:new`  → refresh notifications + toast the recipient
 *  - `task:changed`      → refresh that project's task queries (live board)
 *  - `bug:changed`       → refresh that project's bug queries
 */
export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  // Keep latest toast without re-subscribing socket listeners on every render.
  const toastRef = useRef(toast);
  toastRef.current = toast;

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      return;
    }

    const socket = connectSocket();

    const onNotification = (n: RealtimeNotification) => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      toastRef.current.info(n?.title ? `${n.title}: ${n.message}` : n.message);
    };

    const onTaskChanged = (payload: { projectId?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      if (payload?.projectId) {
        queryClient.invalidateQueries({
          queryKey: ['dashboard'],
        });
      }
    };

    const onBugChanged = () => {
      queryClient.invalidateQueries({ queryKey: ['bugs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    };

    socket.on('notification:new', onNotification);
    socket.on('task:changed', onTaskChanged);
    socket.on('bug:changed', onBugChanged);

    return () => {
      socket.off('notification:new', onNotification);
      socket.off('task:changed', onTaskChanged);
      socket.off('bug:changed', onBugChanged);
    };
  }, [user, queryClient]);

  const joinProject = useCallback((projectId: string) => {
    getSocket()?.emit('join:project', projectId);
  }, []);

  const leaveProject = useCallback((projectId: string) => {
    getSocket()?.emit('leave:project', projectId);
  }, []);

  return (
    <SocketContext.Provider value={{ joinProject, leaveProject }}>
      {children}
    </SocketContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket(): SocketContextValue {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within a SocketProvider');
  return ctx;
}
