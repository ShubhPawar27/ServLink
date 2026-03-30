import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const { token, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    // In dev, Vite proxies /socket.io → backend:5000; in prod set VITE_API_URL
    const backendUrl = import.meta.env.VITE_BACKEND_URL || window.location.origin;
    const newSocket = io(backendUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      path: '/socket.io',
    });

    newSocket.on('connect', () => {
      console.log('Socket connected');
    });

    newSocket.on('connect_error', (err) => {
      console.log('Socket connection error:', err.message);
    });

    // Handle booking events
    newSocket.on('booking:new', (data) => {
      toast.success(data.message, { duration: 5000, icon: '📋' });
      setNotifications((prev) => [{ type: 'booking:new', ...data, timestamp: Date.now() }, ...prev]);
    });

    newSocket.on('booking:statusChanged', (data) => {
      toast(data.message, { duration: 4000, icon: '🔄' });
      setNotifications((prev) => [{ type: 'booking:statusChanged', ...data, timestamp: Date.now() }, ...prev]);
    });

    newSocket.on('review:new', (data) => {
      toast.success(data.message, { duration: 5000, icon: '⭐' });
      setNotifications((prev) => [{ type: 'review:new', ...data, timestamp: Date.now() }, ...prev]);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, token]);

  const clearNotifications = () => setNotifications([]);

  return (
    <SocketContext.Provider value={{ socket, notifications, clearNotifications }}>
      {children}
    </SocketContext.Provider>
  );
};

export default SocketContext;
