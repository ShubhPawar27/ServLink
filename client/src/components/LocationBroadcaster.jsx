import React, { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';

const LocationBroadcaster = ({ bookingId, consumerName, isActive }) => {
  const { socket, connected } = useSocket();
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState('');
  
  const watchIdRef = useRef(null);
  const lastEmitTimeRef = useRef(0);
  const stationaryCountRef = useRef(0); // For battery saver pattern

  // Toggle tracking automatically based on booking status
  useEffect(() => {
    if (isActive && !isTracking) {
      startTracking();
    } else if (!isActive && isTracking) {
      stopTracking();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive]);

  // Clean up on unmount
  useEffect(() => {
    return () => stopTracking();
  }, []);

  const startTracking = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    if (!socket) {
      setError('No active socket connection to server.');
      return;
    }

    setIsTracking(true);
    setError('');

    // Join room
    socket.emit('tracking:join_room', { bookingId });

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        handlePosition(position);
      },
      (err) => {
        setError(`Location error: ${err.message}`);
        setIsTracking(false);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 5000,
      }
    );
  };

  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (socket && isTracking) {
      socket.emit('location:tracking_end', { bookingId });
      socket.emit('tracking:leave_room', { bookingId });
    }
    setIsTracking(false);
  };

  const handlePosition = (position) => {
    if (!socket || !connected) return;

    const { latitude, longitude, accuracy, heading, speed } = position.coords;
    const now = Date.now();
    const timeSinceLastEmit = now - lastEmitTimeRef.current;

    // Convert raw speed (m/s) to km/h. Speed can be null.
    const speedKmh = speed ? (speed * 3.6) : 0;

    // Battery saver logic
    if (speedKmh < 2) {
      stationaryCountRef.current++;
    } else {
      stationaryCountRef.current = 0;
    }

    // Default target emit interval: 3 seconds. 
    // If stationary for > 3 consecutive checks, drop to 10 seconds.
    const targetInterval = stationaryCountRef.current > 3 ? 10000 : 3000;

    if (timeSinceLastEmit >= targetInterval) {
      socket.emit('location:update', {
        bookingId,
        lat: latitude,
        lng: longitude,
        accuracy,
        heading: heading || 0,
        speed: speedKmh,
        timestamp: new Date(position.timestamp).toISOString()
      });
      lastEmitTimeRef.current = now;
    }
  };

  if (!isActive) return null;

  return (
    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4 mb-4 mt-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {/* Status Indicator Pill */}
          <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-slate-50">
            {connected && isTracking ? (
              <span className="absolute w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.7)]" />
            ) : (
              <span className="absolute w-3 h-3 bg-red-400 rounded-full" />
            )}
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800 tracking-tight">
              {isTracking ? 'Live Tracking Active' : 'Tracking Paused'}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {isTracking 
                ? `Your location is being shared with ${consumerName || 'the customer'}` 
                : 'Awaiting activation...'}
            </p>
          </div>
        </div>

        <button
          onClick={isTracking ? stopTracking : startTracking}
          className={`px-3 py-1.5 text-xs font-semibold rounded transition shadow-sm ${
            isTracking 
              ? 'bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100' 
              : 'bg-indigo-600 text-white border border-indigo-700 hover:bg-indigo-700'
          }`}
        >
          {isTracking ? 'Stop Sharing' : 'Start Tracking'}
        </button>
      </div>

      {error && (
        <div className="mt-3 text-xs text-red-600 bg-red-50 p-2 rounded flex items-start gap-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p>{error}</p>
        </div>
      )}
    </div>
  );
};

export default LocationBroadcaster;
