import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../api/axios';
import { useSocket } from '../context/SocketContext';
import { FiShare2, FiNavigation, FiClock, FiMapPin } from 'react-icons/fi';
import toast from 'react-hot-toast';

// ── Icons Setup ──
const createProviderIcon = (heading) => {
  // Using an SVG wrenth/tool inside a custom div marker, rotated by heading
  return L.divIcon({
    className: 'custom-provider-marker',
    html: `<div style="transform: rotate(${heading || 0}deg); width: 36px; height: 36px; background-color: #4f46e5; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1); transition: transform 1s ease;">
             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
               <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
             </svg>
           </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
};

const consumerIcon = L.divIcon({
  className: 'custom-consumer-marker',
  html: `<div style="width: 20px; height: 20px; background-color: #3b82f6; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.5);"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

// Helper component to auto-pan the map to fit bounds of positions
const MapAutoPanner = ({ providerPos, consumerPos }) => {
  const map = useMap();
  useEffect(() => {
    if (providerPos && consumerPos) {
      const bounds = L.latLngBounds([providerPos, consumerPos]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    } else if (providerPos) {
      map.setView(providerPos, 15);
    }
  }, [map, providerPos, consumerPos]);
  return null;
};

const LiveTrackingMap = ({ bookingId, consumerLat, consumerLng, providerName }) => {
  const { socket, connected } = useSocket();
  const [position, setPosition] = useState(null);
  const [heading, setHeading] = useState(0);
  const [eta, setEta] = useState(null);
  const [distance, setDistance] = useState(null);
  const [statusMsg, setStatusMsg] = useState('Waiting for provider location...');
  const [historyLine, setHistoryLine] = useState([]);
  
  // Polling fallback ref
  const pollIntervalRef = useRef(null);
  
  const consumerPos = consumerLat && consumerLng ? [consumerLat, consumerLng] : null;

  useEffect(() => {
    if (!bookingId) return;

    // We join tracking room primarily when socket connects/reconnects
    if (socket && connected) {
      socket.emit('tracking:join_room', { bookingId });
      
      socket.on('tracking:position', (data) => {
        const newPos = [data.lat, data.lng];
        setPosition(newPos);
        setHeading(data.heading);
        setEta(data.etaMinutes);
        setDistance(data.distanceToConsumer);
        
        setStatusMsg(`${providerName || 'Provider'} is on the way.`);
        
        // Update history (last 10)
        setHistoryLine(prev => {
          const updated = [...prev, newPos];
          if (updated.length > 10) updated.shift();
          return updated;
        });

        // Clear polling interval if socket is successful
        if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      });

      socket.on('tracking:provider_nearby', (data) => {
        setStatusMsg(`${providerName || 'Provider'} is nearby!`);
      });

      socket.on('tracking:arrived', (data) => {
        setStatusMsg(`${providerName || 'Provider'} has arrived.`);
        setEta(0);
        setDistance(0);
      });

      socket.on('tracking:ended', (data) => {
        setStatusMsg('Tracking session ended.');
        stopPolling();
      });

      return () => {
        socket.emit('tracking:leave_room', { bookingId });
        socket.off('tracking:position');
        socket.off('tracking:provider_nearby');
        socket.off('tracking:arrived');
        socket.off('tracking:ended');
      };
    } else {
      // Fallback: socket is disconnected or not available -> Long polling every 10s
      startPolling();
    }
  }, [bookingId, socket, connected, providerName]);

  const startPolling = () => {
    if (pollIntervalRef.current) return;
    
    const fetchLatest = async () => {
      try {
        const { data } = await api.get(`/tracking/${bookingId}/latest`);
        if (data.success && data.data) {
           const newPos = [data.data.lat, data.data.lng];
           setPosition(newPos);
           setHeading(data.data.heading);
           // ETA/Distance usually aren't fetched cleanly in fallback to save compute,
           // but we populate what we have
        }
      } catch (err) {
        if (err.response?.status === 400 && err.response?.data?.isScrubbed) {
          setStatusMsg('Provider preparing, location hidden.');
          stopPolling();
        } else {
          console.warn('Fallback tracking poll failed');
        }
      }
    };
    
    fetchLatest(); // initial
    pollIntervalRef.current = setInterval(fetchLatest, 10000);
  };

  const stopPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  const handleShare = async () => {
    try {
      const { data } = await api.post(`/tracking/${bookingId}/share`);
      if (data.success) {
        await navigator.clipboard.writeText(data.data.shareUrl);
        toast.success('Live tracking link copied to clipboard!');
      }
    } catch (err) {
      toast.error('Failed to generate sharing link. You must be the booking owner.');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden flex flex-col h-[500px]">
      {/* Header / Status Bar */}
      <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center sm:flex-row flex-col gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <FiNavigation className={connected ? "text-indigo-600" : "text-amber-500"} />
            {statusMsg}
          </h3>
          {!connected && <p className="text-xs text-amber-600 font-medium">Using fallback connection (10s updates)</p>}
        </div>
        
        <div className="flex items-center gap-3">
          {eta !== null && eta >= 0 && (
             <div className="bg-indigo-100 text-indigo-800 px-3 py-1.5 rounded-full text-sm font-semibold flex items-center gap-1.5">
               <FiClock className="w-4 h-4" />
               ~{eta} min
             </div>
          )}
          {distance !== null && distance > 0 && (
            <div className="bg-emerald-100 text-emerald-800 px-3 py-1.5 rounded-full text-sm font-semibold flex items-center gap-1.5">
               <FiMapPin className="w-4 h-4" />
               {distance} km away
            </div>
          )}
          <button 
             onClick={handleShare}
             className="p-2 ml-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition"
             title="Share Live Tracking"
          >
            <FiShare2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Map Area */}
      <div className="flex-grow w-full relative z-0">
        {!position && !consumerPos ? (
           <div className="absolute inset-0 flex items-center justify-center bg-slate-100">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
           </div>
        ) : (
          <MapContainer 
            center={position || consumerPos || [20.5937, 78.9629]} 
            zoom={14} 
            className="w-full h-full"
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {position && (
              <Marker position={position} icon={createProviderIcon(heading)} />
            )}
            {consumerPos && (
              <Marker position={consumerPos} icon={consumerIcon} />
            )}
            {historyLine.length > 1 && (
              <Polyline positions={historyLine} color="#4f46e5" weight={4} dashArray="8, 8" opacity={0.6} />
            )}
            <MapAutoPanner providerPos={position} consumerPos={consumerPos} />
          </MapContainer>
        )}
      </div>
    </div>
  );
};

export default LiveTrackingMap;
