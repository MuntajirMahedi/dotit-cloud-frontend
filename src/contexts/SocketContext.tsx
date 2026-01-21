/**
 * SocketContext - Manages Socket.IO connection for real-time features
 *
 * Provides:
 * - Socket.IO connection lifecycle management
 * - Automatic reconnection handling
 * - Connection state tracking
 * - Error handling
 *
 * @validates Requirements 11.1
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { io, Socket } from 'socket.io-client';
import { tokenService } from '@/services/token.service';
import { storageService } from '@/services/storage.service';

// ============ Types ============

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface SocketState {
  socket: Socket | null;
  isConnected: boolean;
  connectionStatus: ConnectionStatus;
  error: string | null;
}

export interface SocketContextValue extends SocketState {
  connect: () => void;
  disconnect: () => void;
  emit: <T>(event: string, data?: T) => void;
  on: <T>(event: string, callback: (data: T) => void) => void;
  off: (event: string, callback?: (...args: unknown[]) => void) => void;
  joinRoom: (roomId: string) => void;
  leaveRoom: (roomId: string) => void;
}

// ============ Constants ============

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const SOCKET_OPTIONS = {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000,
};

// ============ Context ============

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

// ============ Provider ============

interface SocketProviderProps {
  children: React.ReactNode;
}

export function SocketProvider({ children }: SocketProviderProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('disconnected');
  const [error, setError] = useState<string | null>(null);

  // Use ref to track if we've initialized the socket
  const socketRef = useRef<Socket | null>(null);

  /**
   * Initialize socket connection
   * @validates Requirements 11.1
   */
  const initializeSocket = useCallback((): Socket => {
    const accessToken = tokenService.getAccessToken();
    const workspaceId = storageService.getActiveWorkspaceId();

    const newSocket = io(SOCKET_URL, {
      ...SOCKET_OPTIONS,
      auth: {
        token: accessToken,
      },
      query: {
        workspaceId,
      },
    });

    return newSocket;
  }, []);

  /**
   * Set up socket event listeners
   */
  const setupSocketListeners = useCallback((socketInstance: Socket) => {
    socketInstance.on('connect', () => {
      setIsConnected(true);
      setConnectionStatus('connected');
      setError(null);
    });

    socketInstance.on('disconnect', (reason) => {
      setIsConnected(false);
      setConnectionStatus('disconnected');

      // Handle specific disconnect reasons
      if (reason === 'io server disconnect') {
        // Server disconnected, may need to reconnect manually
        setError('Disconnected by server');
      }
    });

    socketInstance.on('connect_error', (err) => {
      setConnectionStatus('error');
      setError(err.message || 'Connection failed');
    });

    socketInstance.on('reconnect', (_attemptNumber) => {
      setIsConnected(true);
      setConnectionStatus('connected');
      setError(null);
    });

    socketInstance.on('reconnect_attempt', () => {
      setConnectionStatus('connecting');
    });

    socketInstance.on('reconnect_error', (err) => {
      setError(`Reconnection failed: ${err.message}`);
    });

    socketInstance.on('reconnect_failed', () => {
      setConnectionStatus('error');
      setError('Failed to reconnect after maximum attempts');
    });
  }, []);

  /**
   * Connect to socket server
   */
  const connect = useCallback(() => {
    if (socketRef.current?.connected) {
      return;
    }

    setConnectionStatus('connecting');
    setError(null);

    const newSocket = initializeSocket();
    setupSocketListeners(newSocket);

    newSocket.connect();

    socketRef.current = newSocket;
    setSocket(newSocket);
  }, [initializeSocket, setupSocketListeners]);

  /**
   * Disconnect from socket server
   */
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
      setConnectionStatus('disconnected');
    }
  }, []);

  /**
   * Emit an event to the server
   */
  const emit = useCallback(<T,>(event: string, data?: T) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    } else {
      console.warn('Socket not connected. Cannot emit event:', event);
    }
  }, []);

  /**
   * Subscribe to an event
   */
  const on = useCallback(<T,>(event: string, callback: (data: T) => void) => {
    if (socketRef.current) {
      socketRef.current.on(event, callback as (...args: unknown[]) => void);
    }
  }, []);

  /**
   * Unsubscribe from an event
   */
  const off = useCallback(
    (event: string, callback?: (...args: unknown[]) => void) => {
      if (socketRef.current) {
        if (callback) {
          socketRef.current.off(event, callback);
        } else {
          socketRef.current.off(event);
        }
      }
    },
    []
  );

  /**
   * Join a room (e.g., chat room)
   */
  const joinRoom = useCallback((roomId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('join_room', { roomId });
    }
  }, []);

  /**
   * Leave a room
   */
  const leaveRoom = useCallback((roomId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('leave_room', { roomId });
    }
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  // Memoize context value
  const contextValue = useMemo<SocketContextValue>(
    () => ({
      socket,
      isConnected,
      connectionStatus,
      error,
      connect,
      disconnect,
      emit,
      on,
      off,
      joinRoom,
      leaveRoom,
    }),
    [
      socket,
      isConnected,
      connectionStatus,
      error,
      connect,
      disconnect,
      emit,
      on,
      off,
      joinRoom,
      leaveRoom,
    ]
  );

  return (
    <SocketContext.Provider value={contextValue}>
      {children}
    </SocketContext.Provider>
  );
}

// ============ Hook ============

/**
 * useSocket hook for accessing socket context
 * @throws Error if used outside of SocketProvider
 */
export function useSocket(): SocketContextValue {
  const context = useContext(SocketContext);

  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }

  return context;
}

export default SocketContext;
