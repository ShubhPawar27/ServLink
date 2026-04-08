import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import api from '../api/axios';
import { useSocket } from '../context/SocketContext';
import { FiMap } from 'react-icons/fi';

const adminProviderIcon = L.divIcon({
  className: 'custom-admin-marker',
  html: `<div style="width: 24px; height: 24px; background-color: #ef4444; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
           <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
             <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle>
           </svg>
         </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const AdminLiveTracking = () => {
  const { socket, connected } = useSocket();
  const [activeSessions, setActiveSessions] = useState([]);
  const [totalActive, setTotalActive] = useState(0);
  
  // This would typically join a broad `admin:tracking` room and listen to global events,
  // Or fetch via REST periodically. To scale, fetching via REST every 15s is safer for Admin map
  // since tracking emits are noisy. Let's do a REST approach for the global view.

  useEffect(() => {
    fetchGlobalTracking();
    const interval = setInterval(fetchGlobalTracking, 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchGlobalTracking = async () => {
    try {
      const { data } = await api.get('/admin/tracking/active');
      if (data.success) {
        setActiveSessions(data.data);
        setTotalActive(data.data.length);
      }
    } catch (err) {
      // Endpoint may not exist yet, we'll gracefully handle it and assume empty
      console.warn('Failed to fetch admin tracking stats', err);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-slate-100">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <FiMap className="text-rose-500" />
            Live Provider Map
          </h2>
          <p className="text-sm text-slate-500 mt-1">Global oversight of all active booking journeys</p>
        </div>
        <div className="bg-rose-50 text-rose-700 px-4 py-2 rounded font-bold shadow-sm border border-rose-100">
          {totalActive} Active Trackers
        </div>
      </div>

      <div className="h-[400px] w-full bg-slate-100 rounded-lg overflow-hidden border border-slate-200 relative z-0">
        <MapContainer center={[20.5937, 78.9629]} zoom={5} className="w-full h-full">
          <TileLayer
             attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
             url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {activeSessions.map((session) => {
            const isStale = (Date.now() - new Date(session.timestamp).getTime()) > 120000; // > 2 mins
            
            return (
              <Marker 
                key={session.bookingId} 
                position={[session.lat, session.lng]} 
                icon={adminProviderIcon}
              >
                <Popup>
                  <div className="font-sans">
                    <h4 className="font-bold text-slate-800 text-sm">{session.providerName || 'Provider'}</h4>
                    <p className="text-xs text-slate-600 mb-1">Booking: #{session.bookingId.slice(-6).toUpperCase()}</p>
                    {isStale && (
                      <p className="text-xs font-bold text-red-600 mt-1">Warning: No update in &gt;2 minutes!</p>
                    )}
                    <p className="text-[10px] text-slate-400 mt-2">
                       Heading: {session.heading}° | Speed: {session.speed}km/h
                    </p>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};

export default AdminLiveTracking;
