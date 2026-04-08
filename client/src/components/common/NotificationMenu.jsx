import { useState, useEffect, useRef } from 'react';
import { FiBell, FiCheck } from 'react-icons/fi';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import { formatDate } from '../../utils/helpers';
import { Link } from 'react-router-dom';

const NotificationMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { socket } = useSocket();
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchNotifications();

    if (socket) {
      // Listen for socket events that should trigger a new notification dot or reload
      const reloadEvents = [
        'booking:new',
        'booking:statusChanged',
        'tracking:started',
        'tracking:arrived'
      ];
      reloadEvents.forEach(event => {
        socket.on(event, fetchNotifications);
      });

      return () => {
        reloadEvents.forEach(event => {
          socket.off(event, fetchNotifications);
        });
      };
    }
  }, [socket]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.data.notifications);
      setUnreadCount(data.data.unreadCount);
    } catch (err) {
      console.error('Failed to fetch notifications');
    }
  };

  const handeMarkAsRead = async (e, id) => {
    e.stopPropagation();
    try {
      await api.patch(`/notifications/${id}/read`);
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, isRead: true } : n)
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="notification-wrapper" ref={dropdownRef} style={{ position: 'relative' }}>
      <button 
        className="btn btn-ghost" 
        onClick={() => setIsOpen(!isOpen)}
        style={{ position: 'relative', padding: '0.5rem', borderRadius: '50%' }}
      >
        <FiBell size={20} />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '0px',
            right: '0px',
            background: 'var(--error-500)',
            color: 'white',
            fontSize: '10px',
            fontWeight: 'bold',
            borderRadius: '10px',
            padding: '2px 6px',
            boxShadow: '0 0 0 2px var(--bg-primary)'
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 10px)',
          right: 0,
          width: '350px',
          maxHeight: '400px',
          background: 'var(--bg-card)',
          backdropFilter: 'blur(16px)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-xl)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 1000,
          overflow: 'hidden' // for border radius
        }}>
          <div style={{ padding: 'var(--space-md)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-tertiary)' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} className="btn-ghost" style={{ fontSize: '0.8rem', cursor: 'pointer', border: 'none', background: 'transparent', color: 'var(--primary-400)' }}>
                Mark all read
              </button>
            )}
          </div>
          
          <div style={{ overflowY: 'auto', flex: 1, maxHeight: '350px' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: 'var(--space-xl)', textAlign: 'center', color: 'var(--text-muted)' }}>
                No notifications yet
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {notifications.map(notif => (
                  <div key={notif._id} style={{
                    padding: 'var(--space-md)',
                    borderBottom: '1px solid var(--border-color)',
                    background: notif.isRead ? 'transparent' : 'rgba(99, 102, 241, 0.05)',
                    display: 'flex',
                    gap: 'var(--space-sm)',
                    alignItems: 'flex-start',
                    transition: 'background 0.2s',
                  }}>
                    <div style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: notif.isRead ? 'transparent' : 'var(--primary-500)',
                      marginTop: '6px',
                      flexShrink: 0
                    }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: notif.isRead ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
                        {notif.title}
                      </div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: '1.4' }}>
                        {notif.message}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--primary-400)', marginTop: '4px' }}>
                        {formatDate(notif.createdAt)}
                      </div>
                    </div>
                    {!notif.isRead && (
                      <button 
                        onClick={(e) => handeMarkAsRead(e, notif._id)}
                        title="Mark as read"
                        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', borderRadius: '50%' }}
                      >
                        <FiCheck size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationMenu;
