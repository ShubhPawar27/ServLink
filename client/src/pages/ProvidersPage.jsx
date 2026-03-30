import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import StarRating from '../components/common/StarRating';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { getInitials, formatCurrency } from '../utils/helpers';
import { FiMapPin, FiShield, FiSearch } from 'react-icons/fi';

const ProvidersPage = () => {
  const [providers, setProviders] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    service: searchParams.get('service') || '',
    city: searchParams.get('city') || '',
    minRating: searchParams.get('minRating') || '',
    sortBy: searchParams.get('sortBy') || 'rankScore',
    page: parseInt(searchParams.get('page')) || 1,
  });

  useEffect(() => {
    api.get('/providers/services').then((res) => {
      setServices(res.data.data.services || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    fetchProviders();
  }, [filters.page, filters.sortBy]);

  const fetchProviders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.service) params.set('service', filters.service);
      if (filters.city) params.set('city', filters.city);
      if (filters.minRating) params.set('minRating', filters.minRating);
      params.set('sortBy', filters.sortBy);
      params.set('order', 'desc');
      params.set('page', filters.page);
      params.set('limit', '9');

      const { data } = await api.get(`/providers?${params.toString()}`);
      setProviders(data.data || []);
      setPagination(data.pagination || {});
    } catch (err) {
      console.error('Failed to load providers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters({ ...filters, page: 1 });
    fetchProviders();
  };

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value, page: 1 }));
  };

  return (
    <div className="page-wrapper animate-fade-in" id="providers-page">
      <div className="container">
        <div className="dashboard-header">
          <h1>Find Service Providers</h1>
          <p>Browse verified professionals ranked by reliability and performance</p>
        </div>

        {/* Filters */}
        <form className="filters-bar" onSubmit={handleSearch} id="provider-filters">
          <div className="filter-group">
            <label>Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by name..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label>Service</label>
            <select
              className="form-select"
              value={filters.service}
              onChange={(e) => handleFilterChange('service', e.target.value)}
            >
              <option value="">All Services</option>
              {services.map((s) => (
                <option key={s._id} value={s.name}>
                  {s.icon} {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label>City</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Mumbai"
              value={filters.city}
              onChange={(e) => handleFilterChange('city', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label>Min Rating</label>
            <select
              className="form-select"
              value={filters.minRating}
              onChange={(e) => handleFilterChange('minRating', e.target.value)}
            >
              <option value="">Any</option>
              <option value="4">4+ Stars</option>
              <option value="3">3+ Stars</option>
              <option value="2">2+ Stars</option>
            </select>
          </div>
          <div className="filter-group">
            <label>Sort By</label>
            <select
              className="form-select"
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            >
              <option value="rankScore">Smart Rank</option>
              <option value="avgRating">Highest Rated</option>
              <option value="hourlyRate">Price</option>
              <option value="experience">Experience</option>
              <option value="totalReviews">Most Reviews</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" id="search-providers-btn">
            <FiSearch /> Search
          </button>
        </form>

        {/* Results */}
        {loading ? (
          <LoadingSpinner text="Loading providers..." />
        ) : providers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3>No providers found</h3>
            <p>Try adjusting your filters or search terms</p>
          </div>
        ) : (
          <>
            <div className="grid-3">
              {providers.map((provider) => (
                <Link
                  to={`/providers/${provider._id}`}
                  key={provider._id}
                  className="card card-glow provider-card"
                >
                  <div className="provider-card-header">
                    <div className="provider-avatar">{getInitials(provider.user?.name)}</div>
                    <div className="provider-info">
                      <h3>
                        {provider.user?.name || 'Provider'}
                        {provider.isVerified && (
                          <span className="verified-badge">
                            <FiShield size={10} /> Verified
                          </span>
                        )}
                      </h3>
                      <div className="provider-location">
                        <FiMapPin size={12} />
                        {provider.location?.city || 'N/A'}, {provider.location?.state || ''}
                      </div>
                    </div>
                  </div>
                  <p className="provider-description">{provider.description || 'No description'}</p>
                  <div className="provider-tags">
                    {(provider.services || []).slice(0, 3).map((s) => (
                      <span key={s._id} className="tag tag-primary">
                        {s.icon} {s.name}
                      </span>
                    ))}
                    {(provider.services || []).length > 3 && (
                      <span className="tag">+{provider.services.length - 3} more</span>
                    )}
                  </div>
                  <div className="provider-meta">
                    <div className="provider-rating">
                      <StarRating rating={provider.avgRating} />
                      <span className="rating-value">{provider.avgRating || 0}</span>
                      <span className="rating-count">({provider.totalReviews || 0})</span>
                    </div>
                    <div className="provider-rate">
                      {formatCurrency(provider.hourlyRate)}
                      <span>/hr</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="pagination">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                >
                  Previous
                </button>
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={p === pagination.page ? 'active' : ''}
                    onClick={() => setFilters({ ...filters, page: p })}
                  >
                    {p}
                  </button>
                ))}
                <button
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProvidersPage;
