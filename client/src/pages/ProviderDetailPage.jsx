import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/common/StarRating';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';
import { getInitials, formatCurrency, formatDate, getErrorMessage } from '../utils/helpers';
import { FiMapPin, FiShield, FiClock, FiBriefcase, FiStar, FiCalendar } from 'react-icons/fi';
import toast from 'react-hot-toast';

const ProviderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isUser } = useAuth();
  const [provider, setProvider] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    service: '',
    scheduledDate: '',
    scheduledTime: '',
    description: '',
  });
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    fetchProvider();
    fetchReviews();
  }, [id]);

  const fetchProvider = async () => {
    try {
      const { data } = await api.get(`/providers/${id}`);
      setProvider(data.data.provider);
    } catch (err) {
      toast.error('Provider not found');
      navigate('/providers');
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const { data } = await api.get(`/reviews/provider/${id}?limit=20`);
      setReviews(data.data || []);
    } catch (err) {
      console.error('Failed to load reviews');
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please login to book a service');
      navigate('/login');
      return;
    }

    setBookingLoading(true);
    try {
      await api.post('/bookings', {
        provider: id,
        service: bookingForm.service,
        scheduledDate: bookingForm.scheduledDate,
        scheduledTime: bookingForm.scheduledTime,
        description: bookingForm.description,
        estimatedHours: 1,
        basePrice: provider.hourlyRate,
      });
      toast.success('Booking created successfully!');
      setShowBookingModal(false);
      setBookingForm({ service: '', scheduledDate: '', scheduledTime: '', description: '' });
      navigate('/bookings');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading provider..." />;
  if (!provider) return null;

  const minDate = new Date().toISOString().split('T')[0];

  return (
    <div className="page-wrapper animate-fade-in" id="provider-detail-page">
      <div className="container">
        {/* Header */}
        <div className="provider-detail-header">
          <div className="provider-detail-avatar">
            {getInitials(provider.user?.name)}
          </div>
          <div className="provider-detail-info">
            <h1>
              {provider.user?.name}
              {provider.isVerified && (
                <span className="verified-badge">
                  <FiShield size={12} /> Verified
                </span>
              )}
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)' }}>
              {provider.description || 'No description provided'}
            </p>
            <div className="provider-detail-meta">
              <div className="provider-detail-meta-item">
                <FiMapPin className="meta-icon" />
                {provider.location?.city}, {provider.location?.state}
              </div>
              <div className="provider-detail-meta-item">
                <FiBriefcase className="meta-icon" />
                {provider.experience} years experience
              </div>
              <div className="provider-detail-meta-item">
                <FiStar className="meta-icon" />
                {provider.avgRating} ({provider.totalReviews} reviews)
              </div>
              <div className="provider-detail-meta-item">
                <FiClock className="meta-icon" />
                {provider.availability?.startTime} - {provider.availability?.endTime}
              </div>
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ gap: 'var(--space-2xl)' }}>
          {/* Left: Details */}
          <div>
            {/* Services */}
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
              <div className="card-header">
                <h3 className="card-title">Services Offered</h3>
                <span className="provider-rate">
                  {formatCurrency(provider.hourlyRate)}<span>/hr</span>
                </span>
              </div>
              <div className="provider-tags" style={{ gap: 'var(--space-sm)' }}>
                {(provider.services || []).map((s) => (
                  <span key={s._id} className="tag tag-primary" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>
                    {s.icon} {s.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
              <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>Availability</h3>
              <div className="provider-tags" style={{ gap: 'var(--space-sm)' }}>
                {(provider.availability?.days || []).map((day) => (
                  <span key={day} className="tag">{day}</span>
                ))}
              </div>
              <p style={{ marginTop: 'var(--space-md)', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                <FiClock style={{ verticalAlign: 'middle' }} /> {provider.availability?.startTime} — {provider.availability?.endTime}
              </p>
            </div>

            {/* Stats */}
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>Performance</h3>
              <div className="stats-grid" style={{ marginBottom: 0 }}>
                <div className="stat-card" style={{ padding: 'var(--space-md)' }}>
                  <div className="stat-content">
                    <div className="stat-value" style={{ fontSize: '1.3rem' }}>{provider.completedBookings}</div>
                    <div className="stat-label">Completed</div>
                  </div>
                </div>
                <div className="stat-card" style={{ padding: 'var(--space-md)' }}>
                  <div className="stat-content">
                    <div className="stat-value" style={{ fontSize: '1.3rem' }}>{provider.totalBookings}</div>
                    <div className="stat-label">Total Bookings</div>
                  </div>
                </div>
                <div className="stat-card" style={{ padding: 'var(--space-md)' }}>
                  <div className="stat-content">
                    <div className="stat-value" style={{ fontSize: '1.3rem' }}>
                      {provider.totalBookings > 0
                        ? Math.round((provider.completedBookings / provider.totalBookings) * 100)
                        : 0}%
                    </div>
                    <div className="stat-label">Completion Rate</div>
                  </div>
                </div>
                <div className="stat-card" style={{ padding: 'var(--space-md)' }}>
                  <div className="stat-content">
                    <div className="stat-value" style={{ fontSize: '1.3rem' }}>{provider.rankScore?.toFixed(2)}</div>
                    <div className="stat-label">Rank Score</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Book + Reviews */}
          <div>
            {/* Book Now */}
            {isUser && (
              <div className="card" style={{ marginBottom: 'var(--space-lg)', background: 'rgba(99, 102, 241, 0.05)', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
                <h3 className="card-title" style={{ marginBottom: 'var(--space-md)' }}>
                  <FiCalendar style={{ verticalAlign: 'middle' }} /> Book This Provider
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 'var(--space-md)' }}>
                  Starting at {formatCurrency(provider.hourlyRate)}/hr
                </p>
                <button
                  className="btn btn-primary btn-block btn-lg"
                  onClick={() => setShowBookingModal(true)}
                  id="book-provider-btn"
                >
                  Book Now
                </button>
              </div>
            )}

            {!isAuthenticated && (
              <div className="card" style={{ marginBottom: 'var(--space-lg)', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
                  Sign in to book this provider
                </p>
                <button className="btn btn-primary" onClick={() => navigate('/login')}>
                  Sign In
                </button>
              </div>
            )}

            {/* Reviews */}
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 'var(--space-lg)' }}>
                Reviews ({reviews.length})
              </h3>
              {reviews.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
                  <p style={{ color: 'var(--text-muted)' }}>No reviews yet</p>
                </div>
              ) : (
                reviews.map((review) => (
                  <div key={review._id} className="card review-card" style={{ marginBottom: 'var(--space-md)' }}>
                    <div className="review-header">
                      <div>
                        <div className="review-author">{review.user?.name || 'User'}</div>
                        <StarRating rating={review.rating} />
                      </div>
                      <div className="review-date">{formatDate(review.createdAt)}</div>
                    </div>
                    <p className="review-comment">{review.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <Modal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        title="Book Service"
      >
        <form onSubmit={handleBooking}>
          <div className="form-group">
            <label className="form-label">Select Service</label>
            <select
              className="form-select"
              value={bookingForm.service}
              onChange={(e) => setBookingForm({ ...bookingForm, service: e.target.value })}
              required
            >
              <option value="">Choose a service</option>
              {(provider.services || []).map((s) => (
                <option key={s._id} value={s._id}>
                  {s.icon} {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-input"
                min={minDate}
                value={bookingForm.scheduledDate}
                onChange={(e) => setBookingForm({ ...bookingForm, scheduledDate: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Time</label>
              <input
                type="time"
                className="form-input"
                value={bookingForm.scheduledTime}
                onChange={(e) => setBookingForm({ ...bookingForm, scheduledTime: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Describe the Problem</label>
            <textarea
              className="form-textarea"
              placeholder="Describe what you need help with (min 10 characters)..."
              value={bookingForm.description}
              onChange={(e) => setBookingForm({ ...bookingForm, description: e.target.value })}
              required
              minLength={10}
              maxLength={1000}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={bookingLoading}
          >
            {bookingLoading ? 'Submitting...' : 'Confirm Booking'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default ProviderDetailPage;
