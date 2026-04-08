import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import LoadingSpinner from '../components/common/LoadingSpinner';
import AdminSurgeWidget from '../components/AdminSurgeWidget';
import AdminLiveTracking from '../components/AdminLiveTracking';
import { formatDate, formatCurrency, getErrorMessage } from '../utils/helpers';
import toast from 'react-hot-toast';
import {
  FiUsers, FiShield, FiBookOpen, FiStar, FiDollarSign,
  FiCheckCircle, FiXCircle, FiSearch, FiRefreshCw,
  FiTrendingUp, FiAlertCircle, FiList, FiPlus,
} from 'react-icons/fi';

// ─── Sub-components ─────────────────────────────────────────────────────────

const StatCard = ({ icon, label, value, color = 'primary', sub }) => (
  <div className="stat-card">
    <div className={`stat-icon ${color}`}>{icon}</div>
    <div className="stat-content">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  </div>
);

const TabButton = ({ active, onClick, children }) => (
  <button
    className={`tab ${active ? 'active' : ''}`}
    onClick={onClick}
    style={{ transition: 'all 0.2s' }}
  >
    {children}
  </button>
);

// ─── Main AdminPage ──────────────────────────────────────────────────────────

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Users state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userPagination, setUserPagination] = useState({});
  const [userPage, setUserPage] = useState(1);

  // Providers state
  const [providers, setProviders] = useState([]);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [providerVerifiedFilter, setProviderVerifiedFilter] = useState('');
  const [providerPagination, setProviderPagination] = useState({});
  const [providerPage, setProviderPage] = useState(1);

  // Bookings state
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingStatusFilter, setBookingStatusFilter] = useState('');
  const [bookingPagination, setBookingPagination] = useState({});
  const [bookingPage, setBookingPage] = useState(1);

  // Services state
  const [adminServices, setAdminServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [showAddService, setShowAddService] = useState(false);
  const [addServiceForm, setAddServiceForm] = useState({ name: '', category: '', description: '', icon: '🔧' });


  // ── Fetch Stats ──────────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data.data.stats);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // ── Fetch Users ──────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const params = new URLSearchParams({ page: userPage, limit: 15 });
      if (userSearch) params.set('search', userSearch);
      if (userRoleFilter) params.set('role', userRoleFilter);
      const { data } = await api.get(`/admin/users?${params}`);
      setUsers(data.data || []);
      setUserPagination(data.pagination || {});
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUsersLoading(false);
    }
  }, [userPage, userSearch, userRoleFilter]);

  // ── Fetch Providers ──────────────────────────────────────────────────────
  const fetchProviders = useCallback(async () => {
    setProvidersLoading(true);
    try {
      const params = new URLSearchParams({ page: providerPage, limit: 15 });
      if (providerVerifiedFilter !== '') params.set('verified', providerVerifiedFilter);
      const { data } = await api.get(`/admin/providers?${params}`);
      setProviders(data.data || []);
      setProviderPagination(data.pagination || {});
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProvidersLoading(false);
    }
  }, [providerPage, providerVerifiedFilter]);

  // ── Fetch Bookings ───────────────────────────────────────────────────────
  const fetchBookings = useCallback(async () => {
    setBookingsLoading(true);
    try {
      const params = new URLSearchParams({ page: bookingPage, limit: 15 });
      if (bookingStatusFilter) params.set('status', bookingStatusFilter);
      const { data } = await api.get(`/admin/bookings?${params}`);
      setBookings(data.data || []);
      setBookingPagination(data.pagination || {});
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBookingsLoading(false);
    }
  }, [bookingPage, bookingStatusFilter]);

  // ── Fetch Services ───────────────────────────────────────────────────────
  const fetchAdminServices = useCallback(async () => {
    setServicesLoading(true);
    try {
      const { data } = await api.get('/providers/services');
      setAdminServices(data.data?.services || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setServicesLoading(false);
    }
  }, []);

  // ── Actions ──────────────────────────────────────────────────────────────
  const handleToggleUserStatus = async (userId, currentStatus) => {
    try {
      await api.patch(`/admin/users/${userId}/status`);
      toast.success(`User ${currentStatus ? 'deactivated' : 'activated'} successfully`);
      fetchUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleVerifyProvider = async (providerId, currentVerified) => {
    try {
      await api.patch(`/admin/providers/${providerId}/verify`);
      toast.success(`Provider ${currentVerified ? 'unverified' : 'verified'} successfully`);
      fetchProviders();
      fetchStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/services', addServiceForm);
      toast.success('Service added successfully');
      setShowAddService(false);
      setAddServiceForm({ name: '', category: '', description: '', icon: '🔧' });
      fetchAdminServices();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // ── Effects ──────────────────────────────────────────────────────────────
  useEffect(() => { fetchStats(); }, [fetchStats]);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers();
  }, [activeTab, fetchUsers]);

  useEffect(() => {
    if (activeTab === 'providers') fetchProviders();
  }, [activeTab, fetchProviders]);

  useEffect(() => {
    if (activeTab === 'bookings') fetchBookings();
  }, [activeTab, fetchBookings]);

  useEffect(() => {
    if (activeTab === 'services') fetchAdminServices();
  }, [activeTab, fetchAdminServices]);

  const handleUserSearch = (e) => {
    e.preventDefault();
    setUserPage(1);
    fetchUsers();
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="page-wrapper animate-fade-in" id="admin-page">
      <div className="container">
        {/* Header */}
        <div className="dashboard-header">
          <h1>🛡️ Admin Control Panel</h1>
          <p>Manage users, providers, and monitor platform performance.</p>
        </div>

        {/* Tabs */}
        <div className="tabs" style={{ marginBottom: 'var(--space-2xl)' }}>
          {['overview', 'users', 'providers', 'bookings', 'services'].map((tab) => (
            <TabButton key={tab} active={activeTab === tab} onClick={() => setActiveTab(tab)}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </TabButton>
          ))}
        </div>

        {/* ── Overview Tab ── */}
        {activeTab === 'overview' && (
          <div>
            {statsLoading ? (
              <LoadingSpinner text="Loading platform stats..." />
            ) : stats ? (
              <>
                {/* Stats Grid */}
                <div className="stats-grid" style={{ marginBottom: 'var(--space-2xl)' }}>
                  <StatCard
                    icon={<FiUsers size={22} />}
                    label="Total Users"
                    value={stats.totalUsers}
                    color="primary"
                  />
                  <StatCard
                    icon={<FiShield size={22} />}
                    label="Total Providers"
                    value={stats.totalProviders}
                    color="accent"
                    sub={`${stats.verifiedProviders} verified`}
                  />
                  <StatCard
                    icon={<FiBookOpen size={22} />}
                    label="Total Bookings"
                    value={stats.totalBookings}
                    color="warning"
                    sub={`${stats.recentBookingsCount} last 30 days`}
                  />
                  <StatCard
                    icon={<FiStar size={22} />}
                    label="Total Reviews"
                    value={stats.totalReviews}
                    color="info"
                  />
                  <StatCard
                    icon={<FiDollarSign size={22} />}
                    label="Total Revenue"
                    value={formatCurrency(stats.totalRevenue)}
                    color="success"
                  />
                  <StatCard
                    icon={<FiTrendingUp size={22} />}
                    label="Active Providers"
                    value={stats.activeProviders}
                    color="primary"
                  />
                </div>

                {/* Booking Status Breakdown */}
                {stats.bookingsByStatus && Object.keys(stats.bookingsByStatus).length > 0 && (
                  <div className="dashboard-section">
                    <div className="dashboard-section-title">
                      <span>Bookings by Status</span>
                    </div>
                    <div className="grid-3">
                      {Object.entries(stats.bookingsByStatus).map(([status, count]) => (
                        <div key={status} className="card" style={{ padding: 'var(--space-lg)', textAlign: 'center' }}>
                          <div style={{ marginBottom: 'var(--space-sm)' }}>
                            <span className={`badge badge-${status}`}>{status.replace('_', ' ').toUpperCase()}</span>
                          </div>
                          <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {count}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
                            {((count / stats.totalBookings) * 100).toFixed(1)}% of total
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Dynamic Surge Pricing */}
                <div className="dashboard-section">
                  <AdminSurgeWidget />
                </div>

                {/* Live GPS Tracking */}
                <div className="dashboard-section">
                  <AdminLiveTracking />
                </div>

                {/* Quick Actions */}
                <div className="dashboard-section">
                  <div className="dashboard-section-title">
                    <span>Quick Actions</span>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" onClick={() => { setActiveTab('providers'); }}>
                      <FiShield /> Manage Providers
                    </button>
                    <button className="btn btn-outline" onClick={() => { setActiveTab('users'); }}>
                      <FiUsers /> Manage Users
                    </button>
                    <button className="btn btn-outline" onClick={() => { setActiveTab('services'); }}>
                      <FiList /> Manage Services
                    </button>
                    <button className="btn btn-outline" onClick={fetchStats}>
                      <FiRefreshCw /> Refresh Stats
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* ── Users Tab ── */}
        {activeTab === 'users' && (
          <div>
            {/* Filters */}
            <div className="card" style={{ marginBottom: 'var(--space-lg)', padding: 'var(--space-md)' }}>
              <form
                onSubmit={handleUserSearch}
                style={{ display: 'flex', gap: 'var(--space-md)', flexWrap: 'wrap', alignItems: 'flex-end' }}
              >
                <div className="form-group" style={{ flex: '1', minWidth: '200px', marginBottom: 0 }}>
                  <label className="form-label">Search</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search by name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ minWidth: '140px', marginBottom: 0 }}>
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={userRoleFilter}
                    onChange={(e) => { setUserRoleFilter(e.target.value); setUserPage(1); }}
                  >
                    <option value="">All Roles</option>
                    <option value="user">User</option>
                    <option value="provider">Provider</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-primary" style={{ marginBottom: 0 }}>
                  <FiSearch /> Search
                </button>
              </form>
            </div>

            {/* Users Table */}
            {usersLoading ? (
              <LoadingSpinner text="Loading users..." />
            ) : (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        {['Name', 'Email', 'Role', 'Phone', 'Status', 'Joined', 'Actions'].map((h) => (
                          <th key={h} style={{
                            padding: 'var(--space-md)',
                            textAlign: 'left',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--text-muted)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            background: 'rgba(255,255,255,0.02)',
                          }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: 'var(--space-2xl)', color: 'var(--text-muted)' }}>
                            No users found
                          </td>
                        </tr>
                      ) : users.map((u) => (
                        <tr
                          key={u._id}
                          style={{
                            borderBottom: '1px solid var(--border-subtle)',
                            transition: 'background 0.15s',
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: 'var(--space-md)' }}>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{u.name}</div>
                          </td>
                          <td style={{ padding: 'var(--space-md)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                            {u.email}
                          </td>
                          <td style={{ padding: 'var(--space-md)' }}>
                            <span className={`badge badge-${u.role === 'admin' ? 'completed' : u.role === 'provider' ? 'accepted' : 'pending'}`}
                              style={{ fontSize: '0.72rem' }}>
                              {u.role}
                            </span>
                          </td>
                          <td style={{ padding: 'var(--space-md)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            {u.phone || '—'}
                          </td>
                          <td style={{ padding: 'var(--space-md)' }}>
                            {u.isActive ? (
                              <span style={{ color: 'var(--success-400)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <FiCheckCircle size={13} /> Active
                              </span>
                            ) : (
                              <span style={{ color: 'var(--error)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <FiXCircle size={13} /> Inactive
                              </span>
                            )}
                          </td>
                          <td style={{ padding: 'var(--space-md)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            {formatDate(u.createdAt)}
                          </td>
                          <td style={{ padding: 'var(--space-md)' }}>
                            {u.role !== 'admin' && (
                              <button
                                className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-success'}`}
                                onClick={() => handleToggleUserStatus(u._id, u.isActive)}
                                style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                              >
                                {u.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {userPagination.pages > 1 && (
                  <div className="pagination" style={{ padding: 'var(--space-md)', borderTop: '1px solid var(--border-subtle)' }}>
                    <button disabled={userPage <= 1} onClick={() => setUserPage(p => p - 1)}>← Prev</button>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '0 var(--space-sm)' }}>
                      Page {userPage} of {userPagination.pages}
                    </span>
                    <button disabled={userPage >= userPagination.pages} onClick={() => setUserPage(p => p + 1)}>Next →</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Providers Tab ── */}
        {activeTab === 'providers' && (
          <div>
            {/* Filters */}
            <div className="card" style={{ marginBottom: 'var(--space-lg)', padding: 'var(--space-md)' }}>
              <div style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="form-group" style={{ minWidth: '180px', marginBottom: 0 }}>
                  <label className="form-label">Verification Status</label>
                  <select
                    className="form-select"
                    value={providerVerifiedFilter}
                    onChange={(e) => { setProviderVerifiedFilter(e.target.value); setProviderPage(1); }}
                  >
                    <option value="">All Providers</option>
                    <option value="true">Verified Only</option>
                    <option value="false">Unverified Only</option>
                  </select>
                </div>
                <button className="btn btn-outline btn-sm" style={{ marginTop: 20 }} onClick={fetchProviders}>
                  <FiRefreshCw size={13} /> Refresh
                </button>
              </div>
            </div>

            {/* Providers Table */}
            {providersLoading ? (
              <LoadingSpinner text="Loading providers..." />
            ) : (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        {['Provider', 'Services', 'Location', 'Rating', 'Rank Score', 'Bookings', 'Status', 'Actions'].map((h) => (
                          <th key={h} style={{
                            padding: 'var(--space-md)',
                            textAlign: 'left',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--text-muted)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            background: 'rgba(255,255,255,0.02)',
                          }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {providers.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: 'var(--space-2xl)', color: 'var(--text-muted)' }}>
                            No providers found
                          </td>
                        </tr>
                      ) : providers.map((p) => (
                        <tr
                          key={p._id}
                          style={{ borderBottom: '1px solid var(--border-subtle)' }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: 'var(--space-md)' }}>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{p.user?.name || '—'}</div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.user?.email}</div>
                          </td>
                          <td style={{ padding: 'var(--space-md)' }}>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                              {(p.services || []).slice(0, 2).map(s => s.name).join(', ')}
                              {(p.services || []).length > 2 && ` +${p.services.length - 2}`}
                            </div>
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {p.location?.city}, {p.location?.state}
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.85rem' }}>
                            <span style={{ color: 'var(--warning)', fontWeight: 600 }}>★ {p.avgRating}</span>
                            <span style={{ color: 'var(--text-muted)', marginLeft: 4 }}>({p.totalReviews})</span>
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.85rem', fontWeight: 600 }}>
                            {p.rankScore?.toFixed(4) || '0.0000'}
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {p.completedBookings}/{p.totalBookings}
                          </td>
                          <td style={{ padding: 'var(--space-md)' }}>
                            {p.isVerified ? (
                              <span style={{ color: 'var(--success-400)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <FiShield size={13} /> Verified
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                                <FiAlertCircle size={13} /> Unverified
                              </span>
                            )}
                          </td>
                          <td style={{ padding: 'var(--space-md)' }}>
                            <button
                              className={`btn btn-sm ${p.isVerified ? 'btn-danger' : 'btn-success'}`}
                              onClick={() => handleVerifyProvider(p._id, p.isVerified)}
                              style={{ fontSize: '0.75rem', padding: '4px 10px', whiteSpace: 'nowrap' }}
                            >
                              {p.isVerified ? 'Unverify' : '✓ Verify'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {providerPagination.pages > 1 && (
                  <div className="pagination" style={{ padding: 'var(--space-md)', borderTop: '1px solid var(--border-subtle)' }}>
                    <button disabled={providerPage <= 1} onClick={() => setProviderPage(p => p - 1)}>← Prev</button>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '0 var(--space-sm)' }}>
                      Page {providerPage} of {providerPagination.pages}
                    </span>
                    <button disabled={providerPage >= providerPagination.pages} onClick={() => setProviderPage(p => p + 1)}>Next →</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Bookings Tab ── */}
        {activeTab === 'bookings' && (
          <div>
            {/* Filters */}
            <div className="card" style={{ marginBottom: 'var(--space-lg)', padding: 'var(--space-md)' }}>
              <div style={{ display: 'flex', gap: 'var(--space-md)', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="form-group" style={{ minWidth: '180px', marginBottom: 0 }}>
                  <label className="form-label">Filter by Status</label>
                  <select
                    className="form-select"
                    value={bookingStatusFilter}
                    onChange={(e) => { setBookingStatusFilter(e.target.value); setBookingPage(1); }}
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="accepted">Accepted</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <button className="btn btn-outline btn-sm" style={{ marginTop: 20 }} onClick={fetchBookings}>
                  <FiRefreshCw size={13} /> Refresh
                </button>
              </div>
            </div>

            {/* Bookings Table */}
            {bookingsLoading ? (
              <LoadingSpinner text="Loading bookings..." />
            ) : (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        {['ID', 'Customer', 'Provider', 'Service', 'Scheduled', 'Status', 'Cost'].map((h) => (
                          <th key={h} style={{
                            padding: 'var(--space-md)',
                            textAlign: 'left',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: 'var(--text-muted)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            background: 'rgba(255,255,255,0.02)',
                          }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: 'var(--space-2xl)', color: 'var(--text-muted)' }}>
                            No bookings found
                          </td>
                        </tr>
                      ) : bookings.map((b) => (
                        <tr
                          key={b._id}
                          style={{ borderBottom: '1px solid var(--border-subtle)' }}
                          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: 'var(--space-md)', fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            #{b._id.slice(-6).toUpperCase()}
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.85rem' }}>
                            <div style={{ fontWeight: 600 }}>{b.user?.name || '—'}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{b.user?.email}</div>
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.85rem' }}>
                            {b.provider?.user?.name || '—'}
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                            {b.service?.name || '—'}
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {formatDate(b.scheduledDate)}
                            <div style={{ fontSize: '0.75rem' }}>{b.scheduledTime}</div>
                          </td>
                          <td style={{ padding: 'var(--space-md)' }}>
                            <span className={`badge badge-${b.status}`} style={{ fontSize: '0.72rem' }}>
                              {b.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td style={{ padding: 'var(--space-md)', fontSize: '0.85rem', color: 'var(--success-400)', fontWeight: 600 }}>
                            {b.totalCost ? formatCurrency(b.totalCost) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {bookingPagination.pages > 1 && (
                  <div className="pagination" style={{ padding: 'var(--space-md)', borderTop: '1px solid var(--border-subtle)' }}>
                    <button disabled={bookingPage <= 1} onClick={() => setBookingPage(p => p - 1)}>← Prev</button>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '0 var(--space-sm)' }}>
                      Page {bookingPage} of {bookingPagination.pages}
                    </span>
                    <button disabled={bookingPage >= bookingPagination.pages} onClick={() => setBookingPage(p => p + 1)}>Next →</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Services Tab ── */}
        {activeTab === 'services' && (
          <div>
            <div className="card" style={{ marginBottom: 'var(--space-lg)', padding: 'var(--space-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Platform Services</h3>
                <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                  <button className="btn btn-outline btn-sm" onClick={fetchAdminServices}>
                    <FiRefreshCw /> Refresh
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={() => setShowAddService(!showAddService)}>
                    <FiPlus /> Add Service
                  </button>
                </div>
              </div>
            </div>

            {showAddService && (
              <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
                <h4 style={{ marginTop: 0, marginBottom: 'var(--space-md)' }}>Add New Service</h4>
                <form onSubmit={handleAddService}>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Service Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={addServiceForm.name}
                        onChange={(e) => setAddServiceForm({ ...addServiceForm, name: e.target.value })}
                        required
                        placeholder="e.g. Roof Repair"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <input
                        type="text"
                        className="form-input"
                        value={addServiceForm.category}
                        onChange={(e) => setAddServiceForm({ ...addServiceForm, category: e.target.value })}
                        required
                        placeholder="e.g. Roofing"
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Icon (Emoji)</label>
                      <input
                        type="text"
                        className="form-input"
                        value={addServiceForm.icon}
                        onChange={(e) => setAddServiceForm({ ...addServiceForm, icon: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={addServiceForm.description}
                      onChange={(e) => setAddServiceForm({ ...addServiceForm, description: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-sm)', justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-outline" onClick={() => setShowAddService(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      Save Service
                    </button>
                  </div>
                </form>
              </div>
            )}

            {servicesLoading ? (
              <LoadingSpinner text="Loading services..." />
            ) : (
              <div className="grid-3" style={{ gap: 'var(--space-md)' }}>
                {adminServices.length === 0 ? (
                  <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 'var(--space-xl)' }}>
                    No services found. Add one above!
                  </div>
                ) : (
                  adminServices.map((svc) => (
                    <div key={svc._id} className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-sm)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                          <span style={{ fontSize: '2rem' }}>{svc.icon}</span>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>{svc.name}</div>
                            <span className="badge badge-accepted" style={{ fontSize: '0.7rem' }}>{svc.category}</span>
                          </div>
                        </div>
                      </div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', flex: 1 }}>
                        {svc.description || 'No description provided.'}
                      </p>
                      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--space-sm)', marginTop: 'var(--space-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID: {svc._id.slice(-6)}</span>
                        <span style={{ fontSize: '0.75rem', color: svc.isActive ? 'var(--success-400)' : 'var(--error)' }}>
                          {svc.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;
