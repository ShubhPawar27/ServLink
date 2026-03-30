import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import StarRating from '../components/common/StarRating';
import { getInitials, formatCurrency } from '../utils/helpers';
import { FiArrowRight, FiShield, FiStar, FiClock, FiMapPin } from 'react-icons/fi';

const HomePage = () => {
  const [services, setServices] = useState([]);
  const [topProviders, setTopProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [servicesRes, providersRes] = await Promise.all([
          api.get('/providers/services'),
          api.get('/providers?sortBy=rankScore&order=desc&limit=3'),
        ]);
        setServices(servicesRes.data.data.services || []);
        setTopProviders(providersRes.data.data || []);
      } catch (err) {
        console.error('Failed to load home data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="hero" id="hero-section">
        <div className="container">
          <h1>
            Find Trusted Local
            <br />
            <span className="hero-gradient">Service Providers</span>
          </h1>
          <p>
            ServLink connects you with verified professionals in your area.
            Smart ranking ensures you always get the best service — reliably and transparently.
          </p>
          <div className="hero-actions">
            <Link to="/providers" className="btn btn-primary btn-lg">
              Browse Providers <FiArrowRight />
            </Link>
            <Link to="/register" className="btn btn-outline btn-lg">
              Join as Provider
            </Link>
          </div>
          <div className="hero-stats">
            <div className="hero-stat">
              <div className="hero-stat-value">500+</div>
              <div className="hero-stat-label">Service Providers</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-value">10K+</div>
              <div className="hero-stat-label">Bookings Completed</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-value">4.8</div>
              <div className="hero-stat-label">Average Rating</div>
            </div>
            <div className="hero-stat">
              <div className="hero-stat-value">50+</div>
              <div className="hero-stat-label">Cities Covered</div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="section" id="services-section">
        <div className="container">
          <div className="section-header">
            <h2>Popular Services</h2>
            <p>From plumbing to painting — find the right professional for every need</p>
          </div>
          <div className="grid-4">
            {(services.length > 0 ? services.slice(0, 8) : []).map((service) => (
              <Link
                to={`/providers?service=${encodeURIComponent(service.name)}`}
                key={service._id}
                className="card card-glow service-card"
              >
                <span className="service-icon">{service.icon}</span>
                <h3>{service.name}</h3>
                <p>{service.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Top Providers */}
      {topProviders.length > 0 && (
        <section className="section" id="top-providers-section">
          <div className="container">
            <div className="section-header">
              <h2>Top-Ranked Providers</h2>
              <p>Our smart ranking algorithm surfaces the most reliable professionals</p>
            </div>
            <div className="grid-3">
              {topProviders.map((provider) => (
                <Link
                  to={`/providers/${provider._id}`}
                  key={provider._id}
                  className="card card-glow provider-card"
                >
                  <div className="provider-card-header">
                    <div className="provider-avatar">
                      {getInitials(provider.user?.name)}
                    </div>
                    <div className="provider-info">
                      <h3>
                        {provider.user?.name}
                        {provider.isVerified && (
                          <span className="verified-badge">
                            <FiShield size={10} /> Verified
                          </span>
                        )}
                      </h3>
                      <div className="provider-location">
                        <FiMapPin size={12} />
                        {provider.location?.city}, {provider.location?.state}
                      </div>
                    </div>
                  </div>
                  <p className="provider-description">{provider.description}</p>
                  <div className="provider-tags">
                    {(provider.services || []).slice(0, 3).map((s) => (
                      <span key={s._id} className="tag tag-primary">
                        {s.icon} {s.name}
                      </span>
                    ))}
                  </div>
                  <div className="provider-meta">
                    <div className="provider-rating">
                      <StarRating rating={provider.avgRating} />
                      <span className="rating-value">{provider.avgRating}</span>
                      <span className="rating-count">({provider.totalReviews})</span>
                    </div>
                    <div className="provider-rate">
                      {formatCurrency(provider.hourlyRate)}
                      <span>/hr</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: 'var(--space-xl)' }}>
              <Link to="/providers" className="btn btn-outline">
                View All Providers <FiArrowRight />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Why ServLink */}
      <section className="section" id="why-section">
        <div className="container">
          <div className="section-header">
            <h2>Why ServLink?</h2>
            <p>Built for reliability and trust</p>
          </div>
          <div className="grid-3">
            <div className="card" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-md)' }}>🛡️</div>
              <h3 style={{ marginBottom: 'var(--space-sm)' }}>Verified Providers</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Every provider goes through verification. Only trusted professionals on our platform.
              </p>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-md)' }}>📊</div>
              <h3 style={{ marginBottom: 'var(--space-sm)' }}>Smart Ranking</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Our algorithm scores providers on ratings, completion rate, experience, and responsiveness.
              </p>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-md)' }}>⚡</div>
              <h3 style={{ marginBottom: 'var(--space-sm)' }}>Real-Time Updates</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Track your booking status in real-time. Instant notifications at every step.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
