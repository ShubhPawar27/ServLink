import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import { FaPaperPlane, FaSpinner, FaExclamationTriangle } from 'react-icons/fa';
import './jobscoping.css'; // Assuming custom styles to match ServLink's vanilla CSS goals

const JobScopingChat = ({ category, onEstimateAccepted }) => {
  const [sessionId, setSessionId] = useState(localStorage.getItem(`scoping_session_${category}`) || null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isUrgent, setIsUrgent] = useState(false);
  const [estimate, setEstimate] = useState(null);
  
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const currentAssistantMessageRef = useRef('');

  const VITE_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    socketRef.current = io(VITE_API_URL, {
      withCredentials: true,
    });

    socketRef.current.on('job-scope:typing', ({ sessionId: incomingId, isTyping: typingState }) => {
      if (incomingId === sessionId) {
        setIsTyping(typingState);
        // Reset local stream buffer when typing ends
        if (!typingState) currentAssistantMessageRef.current = '';
      }
    });

    socketRef.current.on('job-scope:urgent', ({ sessionId: incomingId }) => {
      if (incomingId === sessionId) {
        setIsUrgent(true);
      }
    });

    socketRef.current.on('job-scope:estimate-ready', ({ sessionId: incomingId, estimate: parsedEstimate }) => {
       if (incomingId === sessionId) {
         setEstimate(parsedEstimate);
       }
    });

    return () => socketRef.current.disconnect();
  }, [sessionId, VITE_API_URL]);

  useEffect(() => {
    const fetchOrStartSession = async () => {
      try {
        if (sessionId) {
          // Rehydrate
          const res = await axios.get(`${VITE_API_URL}/api/job-scope/${sessionId}`, { withCredentials: true });
          setMessages(res.data.data.messages);
          if (res.data.data.finalEstimate) {
            setEstimate(res.data.data.finalEstimate);
          }
        } else {
          // Start new
          const res = await axios.post(`${VITE_API_URL}/api/job-scope/start`, { category }, { withCredentials: true });
          const newSessionId = res.data.data.sessionId;
          setSessionId(newSessionId);
          localStorage.setItem(`scoping_session_${category}`, newSessionId);
          setMessages([res.data.data.initialMessage]);
        }
      } catch (error) {
         console.error('Session error', error);
         if (error.response?.status === 404) {
             // old session invalid, clear it
             localStorage.removeItem(`scoping_session_${category}`);
             setSessionId(null);
         } else if (error.response?.status === 400 && error.response?.data?.message?.includes('daily limit')) {
             toast.error(error.response.data.message);
         } else {
             toast.error('Failed to initialize AI Scoping session.');
         }
      }
    };

    fetchOrStartSession();
  }, [category]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || !sessionId || estimate) return;

    const userMsg = inputValue.trim();
    setInputValue('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    
    // Create placeholder for assistant response
    const assistantIndex = messages.length + 1;
    setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

    setIsTyping(true);

    try {
      const response = await fetch(`${VITE_API_URL}/api/job-scope/${sessionId}/message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Assuming Auth Token is handled natively by browser or we inject it
          // You might need an Authorization header here if not relying purely on cookies
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        credentials: 'omit', // or 'include' depending on your JWT storage
        body: JSON.stringify({ content: userMsg })
      });

      if (!response.ok) throw new Error('Network response was not ok');

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunkStrings = decoder.decode(value, { stream: true }).split('\n\n');
        
        for (const chunkStr of chunkStrings) {
            if (chunkStr.startsWith('data: ')) {
                const dataStr = chunkStr.substring(6);
                if (dataStr === '[DONE]') {
                    setIsTyping(false);
                    break;
                }
                try {
                  const dataJSON = JSON.parse(dataStr);
                  if (dataJSON.text) {
                     currentAssistantMessageRef.current += dataJSON.text;
                     
                     // Update the specific message in state (hide raw XML if possible visually but keep text)
                     setMessages(prev => {
                         const newMsgs = [...prev];
                         // filter out <estimate> tags from visual render
                         const visualText = currentAssistantMessageRef.current.replace(/<estimate>[\s\S]*?<\/estimate>/, '');
                         newMsgs[assistantIndex].content = visualText;
                         return newMsgs;
                     });
                  }
                } catch(err) {
                  // JSON parse err in stream chunk
                }
            }
        }
      }
    } catch (error) {
      toast.error('Failed to send message.');
      setIsTyping(false);
    }
  };

  const handleConfirmEstimate = async () => {
    try {
      await axios.post(`${VITE_API_URL}/api/job-scope/${sessionId}/confirm`, {}, { 
         headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } 
      });
      localStorage.removeItem(`scoping_session_${category}`);
      if (onEstimateAccepted) {
        onEstimateAccepted(estimate);
      }
    } catch (error) {
      toast.error('Could not confirm booking.');
    }
  };

  return (
    <div className="scoping-chat-container">
      {isUrgent && (
        <div className="urgent-banner pulsing-red">
          <FaExclamationTriangle />
          <span>URGENT EMERGENCY DETECTED. Please turn off utilities and contact helpline immediately: 1800-444-SERV</span>
        </div>
      )}

      <div className="chat-messages">
        {messages.map((msg, i) => {
          if (!msg.content.trim()) return null;
          return (
            <div key={i} className={`chat-bubble ${msg.role}`}>
              <div className="chat-content">{msg.content}</div>
            </div>
          )
        })}
        {isTyping && (
           <div className="chat-bubble assistant typing-indicator">
              <span>.</span><span>.</span><span>.</span>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {estimate && (
        <div className="estimate-card fade-in">
          <h4>{estimate.jobType}</h4>
          <div className="estimate-metrics">
             <div className="metric">
                <span className="label">Estimated Duration</span>
                <span className="value">{estimate.estimatedDuration}</span>
             </div>
             <div className="metric">
                <span className="label">Price Range</span>
                <span className="value">₹{estimate.priceRange.min} - ₹{estimate.priceRange.max}</span>
             </div>
             <span className={`complexity-badge ${estimate.complexity}`}>
                {estimate.complexity.replace('_', ' ')}
             </span>
             <span className="tier-badge">Requires: {estimate.recommendedTier}</span>
          </div>

          {estimate.warningFlags?.length > 0 && (
             <div className="estimate-warnings">
                {estimate.warningFlags.map((w, index) => <div key={index}>⚠️ {w}</div>)}
             </div>
          )}

          <button className="btn btn-primary" onClick={handleConfirmEstimate}>
            Book with this Estimate
          </button>
        </div>
      )}

      {!estimate && (
        <form onSubmit={handleSendMessage} className="chat-input-form">
          <input 
            type="text" 
            placeholder="Describe your issue..." 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isTyping}
          />
          <button type="submit" disabled={isTyping || !inputValue.trim()} className="btn btn-icon">
            <FaPaperPlane />
          </button>
        </form>
      )}
    </div>
  );
};

export default JobScopingChat;
