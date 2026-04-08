import React, { useState, useEffect } from 'react';
import api from '../api/axios';

const SurgeBanner = ({ category }) => {
  const [surgeData, setSurgeData] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    if (!category) {
      setSurgeData(null);
      return;
    }

    let isMounted = true;
    const fetchSurge = async () => {
      try {
        const { data } = await api.get(`/surge/${category}`);
        if (data.success && isMounted) {
          setSurgeData(data.data);
        }
      } catch (err) {
        console.error('Failed to fetch surge data', err);
      }
    };

    fetchSurge();
    const fetchInterval = setInterval(fetchSurge, 60000); // force refresh every minute

    return () => {
      isMounted = false;
      clearInterval(fetchInterval);
    };
  }, [category]);

  useEffect(() => {
    if (!surgeData || !surgeData.expiresAt) return;

    const updateTimer = () => {
      const msLeft = new Date(surgeData.expiresAt).getTime() - Date.now();
      if (msLeft <= 0) {
        setTimeLeft('0m 00s (Recalculating...)');
        return;
      }
      
      const mins = Math.floor(msLeft / 60000);
      const secs = Math.floor((msLeft % 60000) / 1000);
      setTimeLeft(`${mins}m ${secs.toString().padStart(2, '0')}s`);
    };

    updateTimer();
    const timerInterval = setInterval(updateTimer, 1000);
    return () => clearInterval(timerInterval);
  }, [surgeData]);

  if (!category || !surgeData || surgeData.multiplier <= 1.0) {
    return null; // Don't show if there's no active surge
  }

  return (
    <div className="bg-amber-50 border-l-4 border-amber-500 text-amber-900 p-4 mb-6 rounded-md shadow-sm transition-all duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start space-x-3">
          <div className="mt-1">
            <svg className="w-6 h-6 text-amber-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
          </div>
          <div>
            <p className="font-bold text-amber-800 tracking-tight">
              High Demand: {surgeData.reason}
            </p>
            <p className="text-sm mt-1">
              Prices are currently
              <span className="inline-block bg-amber-500 text-white text-xs font-bold px-2 py-0.5 mx-1.5 rounded animate-pulse">
                {surgeData.multiplier.toFixed(2)}x
              </span>
              higher than usual due to demand.
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right bg-amber-100/50 p-2 rounded min-w-[120px]">
          <p className="text-[10px] uppercase font-bold text-amber-700 tracking-wider">Next Update In</p>
          <p className="font-mono text-lg font-bold text-amber-900 mt-0.5">{timeLeft}</p>
        </div>
      </div>
    </div>
  );
};

export default SurgeBanner;
