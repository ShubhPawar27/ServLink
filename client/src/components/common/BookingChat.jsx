import { useState, useEffect, useRef } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { FiSend, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';

const BookingChat = ({ booking, onClose }) => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchMessages();

    // Listen for new incoming messages
    if (socket) {
      socket.on('chat:receiveMessage', handleReceiveMessage);
    }

    return () => {
      if (socket) {
        socket.off('chat:receiveMessage', handleReceiveMessage);
      }
    };
  }, [booking._id, socket]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const { data } = await api.get(`/messages/${booking._id}`);
      setMessages(data.data.messages);
    } catch (err) {
      toast.error('Failed to load chat');
    } finally {
      setLoading(false);
    }
  };

  const handleReceiveMessage = (data) => {
    if (data.message.bookingId === booking._id) {
      setMessages((prev) => [...prev, data.message]);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const tempMessage = {
      _id: `temp-${Date.now()}`,
      content: newMessage,
      sender: { _id: user._id, name: user.name },
      createdAt: new Date().toISOString(),
      bookingId: booking._id,
    };

    setMessages((prev) => [...prev, tempMessage]);
    setNewMessage('');

    try {
      await api.post(`/messages/${booking._id}`, { content: tempMessage.content });
      // We don't necessarily need to update the temp message id because the next fetch will sync it,
      // but a more robust way is to replace the temp message with the real one received from the API response
    } catch (err) {
      toast.error('Failed to send message');
      setMessages((prev) => prev.filter((m) => m._id !== tempMessage._id));
    }
  };

  return (
    <div className="chat-container glass-card" style={{ display: 'flex', flexDirection: 'column', height: '400px', borderRadius: 'var(--radius-xl)', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
      {/* Header */}
      <div style={{ padding: 'var(--space-md)', background: 'var(--bg-tertiary)', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-primary)' }}>Chat</h4>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>ID: {booking._id.slice(-6)}</span>
        </div>
        <button className="btn btn-ghost" onClick={onClose} style={{ padding: 'var(--space-sm)' }}>
          <FiX size={18} />
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, padding: 'var(--space-md)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', paddingTop: 'var(--space-lg)' }}>Loading messages...</div>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', paddingTop: 'var(--space-lg)' }}>Send a message to start the conversation.</div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender._id === user._id;
            return (
              <div key={msg._id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '2px', padding: '0 4px' }}>
                  {msg.sender.name}
                </span>
                <div style={{
                  background: isMe ? 'var(--primary-600)' : 'var(--bg-secondary)',
                  color: 'white',
                  padding: '8px 12px',
                  borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  maxWidth: '85%',
                  fontSize: '0.9rem',
                  lineHeight: '1.4',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  {msg.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSendMessage} style={{ padding: 'var(--space-sm)', background: 'var(--bg-tertiary)', borderTop: '1px solid var(--border-color)', display: 'flex', gap: 'var(--space-sm)' }}>
        <input
          type="text"
          className="form-input"
          placeholder="Type your message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          style={{ flex: 1, borderRadius: 'var(--radius-full)' }}
        />
        <button type="submit" className="btn btn-primary" style={{ borderRadius: 'var(--radius-full)', padding: '0 1rem' }} disabled={!newMessage.trim()}>
          <FiSend />
        </button>
      </form>
    </div>
  );
};

export default BookingChat;
