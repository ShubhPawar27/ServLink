import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { toast } from 'react-hot-toast';

const AdminSurgeWidget = () => {
  const [surgeStatuses, setSurgeStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [formCategory, setFormCategory] = useState('');
  const [formMultiplier, setFormMultiplier] = useState(1.5);
  const [formReason, setFormReason] = useState('Monsoon');

  const fetchSurgeStatuses = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/surge/admin/status');
      if (data.success) {
        setSurgeStatuses(data.data);
      }
    } catch (err) {
      toast.error('Failed to load surge statuses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSurgeStatuses();
    const interval = setInterval(fetchSurgeStatuses, 30000); // 30s auto-refresh
    return () => clearInterval(interval);
  }, []);

  const handleApplyOverride = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/surge/override', {
        category: formCategory,
        multiplier: parseFloat(formMultiplier),
        reason: formReason
      });
      if (data.success) {
        toast.success(data.message);
        setShowOverrideModal(false);
        fetchSurgeStatuses();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to apply override');
    }
  };

  const handleClearOverride = async (category) => {
    if (!window.confirm(`Clear override for ${category}?`)) return;
    try {
      const { data } = await api.delete(`/surge/override/${category}`);
      if (data.success) {
        toast.success(data.message);
        fetchSurgeStatuses();
      }
    } catch (err) {
      toast.error('Failed to clear override');
    }
  };

  const openOverrideModal = (category) => {
    setFormCategory(category);
    setFormMultiplier(1.5);
    setFormReason('Festival');
    setShowOverrideModal(true);
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 overflow-hidden border border-slate-100">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Surge Pricing Engine</h2>
          <p className="text-sm text-slate-500">Real-time demand analytics & overrides</p>
        </div>
        <button
          onClick={fetchSurgeStatuses}
          className="text-indigo-600 hover:text-indigo-800 focus:outline-none bg-indigo-50 p-2 rounded-full transition"
          title="Refresh"
        >
          <svg className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm whitespace-nowrap">
          <thead className="uppercase tracking-wider border-b-2 border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th className="px-6 py-3 font-semibold">Category</th>
              <th className="px-6 py-3 font-semibold">Current Rate</th>
              <th className="px-6 py-3 font-semibold">Recent Requests</th>
              <th className="px-6 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {surgeStatuses.length === 0 ? (
              <tr>
                <td colSpan="4" className="px-6 py-4 text-center text-slate-500">
                  No categories found.
                </td>
              </tr>
            ) : (
              surgeStatuses.map((s) => (
                <tr key={s.category} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-900">{s.category}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      s.multiplier > 1.0 
                        ? 'bg-amber-100 text-amber-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {s.multiplier.toFixed(2)}x
                    </span>
                    {s.reason && s.reason !== 'Standard Pricing' && (
                      <span className="ml-2 text-xs text-slate-500 italic block mt-1">{s.reason}</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="w-full bg-slate-200 rounded-full h-2.5 max-w-[100px] mt-1 relative">
                       {/* Calculate percentage of capacity reached limited to 100% visual */}
                      <div 
                        className={`h-2.5 rounded-full ${s.requestCount >= s.capacity ? 'bg-amber-500 animate-pulse' : 'bg-indigo-500'}`} 
                        style={{ width: `${Math.min((s.requestCount / s.capacity) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{s.requestCount} / {s.capacity} (15m)</p>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    {s.reason?.includes('Admin Override') ? (
                      <button
                        onClick={() => handleClearOverride(s.category)}
                        className="text-xs font-semibold px-3 py-1 bg-slate-100 text-slate-600 rounded hover:bg-slate-200 transition"
                      >
                        Clear Override
                      </button>
                    ) : (
                      <button
                        onClick={() => openOverrideModal(s.category)}
                        className="text-xs font-semibold px-3 py-1 bg-white border border-indigo-200 text-indigo-600 rounded hover:bg-indigo-50 hover:border-indigo-300 transition shadow-sm"
                      >
                        Set Override
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showOverrideModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 border border-slate-100">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Manual Surge Override</h3>
            <p className="text-sm text-slate-500 mb-5">Force a fixed surge multiplier for <span className="font-semibold text-indigo-600">{formCategory}</span>. This ignores live demand.</p>
            
            <form onSubmit={handleApplyOverride} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Multiplier (1.0x - 10.0x)</label>
                <input
                  type="number"
                  step="0.1"
                  min="1.0"
                  max="10.0"
                  required
                  value={formMultiplier}
                  onChange={(e) => setFormMultiplier(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
                <select
                  required
                  value={formReason}
                  onChange={(e) => setFormReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Festival">Festival Demand</option>
                  <option value="Monsoon">Monsoon / Bad Weather</option>
                  <option value="Powercut">Area Powercut</option>
                  <option value="Holiday">Public Holiday</option>
                  <option value="Emergency">Emergency Requirement</option>
                  <option value="Custom Override">Other</option>
                </select>
              </div>
              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowOverrideModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded hover:bg-indigo-700 shadow-sm transition"
                >
                  Apply Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSurgeWidget;
