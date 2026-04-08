import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { formatCurrency, formatDate, getStatusText, getErrorMessage } from '../utils/helpers';
import toast from 'react-hot-toast';
import {
  FiDollarSign, FiStar, FiCheckCircle, FiClock, FiTrendingUp, FiUsers, FiCalendar, FiEdit,
} from 'react-icons/fi';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const DashboardPage = () => {
  const { user, providerProfile, setProviderProfile } = useAuth();
  const navigate = useNavigate();
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [services, setServices] = useState([]);
  const [editForm, setEditForm] = useState({
    description: '',
    experience: '',
    hourlyRate: '',
    'location.city': '',
    'location.state': '',
    services: [],
  });
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    fetchDashboard();
    fetchServices();
  }, []);

  const fetchDashboard = async () => {
    try {
      const { data } = await api.get('/providers/dashboard');
      setDashData(data.data);

      const provider = data.data.provider;
      setEditForm({
        description: provider.description || '',
        experience: provider.experience || '',
        hourlyRate: provider.hourlyRate || '',
        'location.city': provider.location?.city || '',
        'location.state': provider.location?.state || '',
        services: (provider.services || []).map((s) => s._id || s),
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const { data } = await api.get('/providers/services');
      setServices(data.data.services || []);
    } catch (err) {
      console.error('Failed to load services');
    }
  };

  const handleEditProfile = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      const payload = {
        description: editForm.description,
        experience: parseFloat(editForm.experience),
        hourlyRate: parseFloat(editForm.hourlyRate),
        location: {
          city: editForm['location.city'],
          state: editForm['location.state'],
        },
        services: editForm.services,
      };
      const { data } = await api.put('/providers/profile', payload);
      toast.success('Profile updated!');
      setShowEditProfile(false);
      setProviderProfile(data.data.provider);
      fetchDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setEditLoading(false);
    }
  };

  const toggleService = (serviceId) => {
    setEditForm((prev) => ({
      ...prev,
      services: prev.services.includes(serviceId)
        ? prev.services.filter((id) => id !== serviceId)
        : [...prev.services, serviceId],
    }));
  };

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;
  if (!dashData) return null;

  const { stats, recentBookings, provider } = dashData;

  const chartData = (recentBookings || [])
    .filter(b => b.status === 'completed' && b.totalCost > 0)
    .map(b => ({
      date: new Date(b.scheduledDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      earnings: b.totalCost
    }))
    .reverse();

  const finalChartData = chartData.length > 0 ? chartData : [
    { date: 'Mon', earnings: 120 },
    { date: 'Tue', earnings: 250 },
    { date: 'Wed', earnings: 180 },
    { date: 'Thu', earnings: 300 },
    { date: 'Fri', earnings: 450 },
    { date: 'Sat', earnings: 200 },
  ];

  return (
    <div className="page-wrapper animate-fade-in" id="dashboard-page">
      <div className="container">
        <div className="dashboard-header">
          <h1>Provider Dashboard</h1>
          <p>Welcome back, {user?.name}! Here's your performance overview.</p>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon success"><FiCheckCircle size={22} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats.completedBookings}</div>
              <div className="stat-label">Completed</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon warning"><FiClock size={22} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats.pendingBookings}</div>
              <div className="stat-label">Pending</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon accent"><FiTrendingUp size={22} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats.activeBookings}</div>
              <div className="stat-label">Active</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon primary"><FiStar size={22} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats.avgRating}</div>
              <div className="stat-label">Avg Rating ({stats.totalReviews} reviews)</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon success"><FiDollarSign size={22} /></div>
            <div className="stat-content">
              <div className="stat-value">{formatCurrency(stats.totalEarnings)}</div>
              <div className="stat-label">Total Earnings</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon info"><FiTrendingUp size={22} /></div>
            <div className="stat-content">
              <div className="stat-value">{stats.rankScore?.toFixed(3) || '0.000'}</div>
              <div className="stat-label">Rank Score</div>
            </div>
          </div>
        </div>

        {/* Earnings Chart */}
        <div className="card" style={{ marginBottom: 'var(--space-2xl)' }}>
          <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>Earnings Trend</h3>
          <div style={{ width: '100%', height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={finalChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${value}`} />
                <Tooltip 
                  contentStyle={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
                  itemStyle={{ color: 'var(--primary-400)', fontWeight: 'bold' }}
                  labelStyle={{ color: 'var(--text-muted)' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="earnings" 
                  stroke="var(--primary-500)" 
                  strokeWidth={3}
                  dot={{ r: 4, fill: 'var(--bg-primary)', stroke: 'var(--primary-500)', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: 'var(--primary-500)', stroke: 'white', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid-2" style={{ gap: 'var(--space-2xl)' }}>
          {/* Profile */}
          <div>
            <div className="dashboard-section">
              <div className="dashboard-section-title">
                <span>Profile</span>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowEditProfile(!showEditProfile)}
                >
                  <FiEdit size={14} /> Edit
                </button>
              </div>

              {showEditProfile ? (
                <div className="card">
                  <form onSubmit={handleEditProfile}>
                    <div className="form-group">
                      <label className="form-label">Description</label>
                      <textarea
                        className="form-textarea"
                        value={editForm.description}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                        maxLength={500}
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Experience (years)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={editForm.experience}
                          onChange={(e) => setEditForm({ ...editForm, experience: e.target.value })}
                          min="0"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Hourly Rate (₹)</label>
                        <input
                          type="number"
                          className="form-input"
                          value={editForm.hourlyRate}
                          onChange={(e) => setEditForm({ ...editForm, hourlyRate: e.target.value })}
                          min="0"
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">City</label>
                        <input
                          type="text"
                          className="form-input"
                          value={editForm['location.city']}
                          onChange={(e) => setEditForm({ ...editForm, 'location.city': e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">State</label>
                        <input
                          type="text"
                          className="form-input"
                          value={editForm['location.state']}
                          onChange={(e) => setEditForm({ ...editForm, 'location.state': e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Services</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
                        {services.map((svc) => (
                          <button
                            key={svc._id}
                            type="button"
                            className={`tag ${editForm.services.includes(svc._id) ? 'tag-primary' : ''}`}
                            style={{ cursor: 'pointer', padding: '6px 12px' }}
                            onClick={() => toggleService(svc._id)}
                          >
                            {svc.icon} {svc.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary btn-block" disabled={editLoading}>
                      {editLoading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="card">
                  <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
                    {provider.description || 'No description set'}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      📍 {provider.location?.city}, {provider.location?.state}
                    </span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      💼 {provider.experience} years
                    </span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--success-400)' }}>
                      💰 {formatCurrency(provider.hourlyRate)}/hr
                    </span>
                  </div>
                  <div className="provider-tags" style={{ marginTop: 'var(--space-md)' }}>
                    {(provider.services || []).map((s) => (
                      <span key={s._id || s} className="tag tag-primary">
                        {s.icon} {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Recent Bookings */}
          <div>
            <div className="dashboard-section">
              <div className="dashboard-section-title">
                <span>Recent Bookings</span>
                <button className="btn btn-outline btn-sm" onClick={() => navigate('/bookings')}>
                  View All
                </button>
              </div>

              {(recentBookings || []).length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
                  <div className="empty-state-icon">📋</div>
                  <h3>No bookings yet</h3>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
                  {recentBookings.slice(0, 5).map((booking) => (
                    <div key={booking._id} className="card" style={{ padding: 'var(--space-md)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                            {booking.service?.name || 'Service'}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {booking.user?.name} • {formatDate(booking.scheduledDate)}
                          </div>
                        </div>
                        <span className={`badge badge-${booking.status}`}>
                          {getStatusText(booking.status)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
