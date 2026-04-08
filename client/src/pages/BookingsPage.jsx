import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StarRating from '../components/common/StarRating';
import Modal from '../components/common/Modal';
import { formatDate, formatCurrency, getStatusText, getInitials, getErrorMessage } from '../utils/helpers';
import toast from 'react-hot-toast';
import { FiCalendar, FiClock, FiDollarSign, FiUser, FiMessageCircle } from 'react-icons/fi';
import BookingChat from '../components/common/BookingChat';

const BookingsPage = () => {
  const { isProvider } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [pagination, setPagination] = useState({});

  // Review modal
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: '' });
  const [reviewLoading, setReviewLoading] = useState(false);

  // Cancel modal
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelBookingId, setCancelBookingId] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);

  // Accept modal
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [acceptBookingId, setAcceptBookingId] = useState(null);
  const [estimatedHours, setEstimatedHours] = useState('');
  const [acceptLoading, setAcceptLoading] = useState(false);

  // Chat tracking
  const [chatBooking, setChatBooking] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, [activeTab]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const params = activeTab !== 'all' ? `?status=${activeTab}` : '';
      const { data } = await api.get(`/bookings${params}`);
      setBookings(data.data || []);
      setPagination(data.pagination || {});
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (e) => {
    e.preventDefault();
    setAcceptLoading(true);
    try {
      await api.patch(`/bookings/${acceptBookingId}/accept`, {
        estimatedHours: parseFloat(estimatedHours),
      });
      toast.success('Booking accepted!');
      setShowAcceptModal(false);
      fetchBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAcceptLoading(false);
    }
  };

  const handleStart = async (bookingId) => {
    try {
      await api.patch(`/bookings/${bookingId}/start`);
      toast.success('Work started!');
      fetchBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleComplete = async (bookingId) => {
    try {
      await api.patch(`/bookings/${bookingId}/complete`);
      toast.success('Booking completed!');
      fetchBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    setCancelLoading(true);
    try {
      await api.patch(`/bookings/${cancelBookingId}/cancel`, {
        cancellationReason: cancelReason,
      });
      toast.success('Booking cancelled');
      setShowCancelModal(false);
      setCancelReason('');
      fetchBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelLoading(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setReviewLoading(true);
    try {
      await api.post('/reviews', {
        booking: reviewBooking._id,
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });
      toast.success('Review submitted!');
      setShowReviewModal(false);
      setReviewForm({ rating: 0, comment: '' });
      fetchBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReviewLoading(false);
    }
  };

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'accepted', label: 'Accepted' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="page-wrapper animate-fade-in" id="bookings-page">
      <div className="container">
        <div className="dashboard-header">
          <h1>{isProvider ? 'Booking Requests' : 'My Bookings'}</h1>
          <p>{isProvider ? 'Manage incoming booking requests' : 'Track and manage your service bookings'}</p>
        </div>

        {/* Tabs */}
        <div className="tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Bookings */}
        {loading ? (
          <LoadingSpinner text="Loading bookings..." />
        ) : bookings.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3>No bookings found</h3>
            <p>{activeTab !== 'all' ? 'No bookings with this status' : 'You have no bookings yet'}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            {bookings.map((booking) => (
              <div key={booking._id} className="card booking-card">
                <div className="booking-card-header">
                  <div>
                    <div className="booking-service-name">
                      {booking.service?.icon} {booking.service?.name || 'Service'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      ID: {booking._id.slice(-8).toUpperCase()}
                    </div>
                  </div>
                  <span className={`badge badge-${booking.status}`}>
                    {getStatusText(booking.status)}
                  </span>
                </div>

                <div className="booking-details">
                  <div className="booking-detail-item">
                    <span className="booking-detail-label">
                      {isProvider ? 'Customer' : 'Provider'}
                    </span>
                    <span className="booking-detail-value">
                      <FiUser size={12} style={{ verticalAlign: 'middle' }} />{' '}
                      {isProvider
                        ? booking.user?.name
                        : booking.provider?.user?.name || 'N/A'}
                    </span>
                  </div>
                  <div className="booking-detail-item">
                    <span className="booking-detail-label">Scheduled Date</span>
                    <span className="booking-detail-value">
                      <FiCalendar size={12} style={{ verticalAlign: 'middle' }} />{' '}
                      {formatDate(booking.scheduledDate)}
                    </span>
                  </div>
                  <div className="booking-detail-item">
                    <span className="booking-detail-label">Time</span>
                    <span className="booking-detail-value">
                      <FiClock size={12} style={{ verticalAlign: 'middle' }} />{' '}
                      {booking.scheduledTime}
                    </span>
                  </div>
                  {booking.totalCost > 0 && (
                    <div className="booking-detail-item">
                      <span className="booking-detail-label">Total Cost</span>
                      <span className="booking-detail-value" style={{ color: 'var(--success-400)' }}>
                        <FiDollarSign size={12} style={{ verticalAlign: 'middle' }} />{' '}
                        {formatCurrency(booking.totalCost)}
                      </span>
                    </div>
                  )}
                </div>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
                  {booking.description}
                </p>

                {booking.cancellationReason && (
                  <div className="alert alert-error" style={{ marginBottom: 'var(--space-md)' }}>
                    <strong>Cancellation reason:</strong> {booking.cancellationReason}
                  </div>
                )}

                {/* Actions */}
                <div className="booking-actions">
                  {/* Chat Action - Always available if booking is accepted or in_progress */}
                  {['accepted', 'in_progress'].includes(booking.status) && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => setChatBooking(booking)}
                    >
                      <FiMessageCircle /> Message
                    </button>
                  )}

                  {/* Provider actions */}
                  {isProvider && booking.status === 'pending' && (
                    <>
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => {
                          setAcceptBookingId(booking._id);
                          setShowAcceptModal(true);
                        }}
                      >
                        Accept
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          setCancelBookingId(booking._id);
                          setShowCancelModal(true);
                        }}
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {isProvider && booking.status === 'accepted' && (
                    <button className="btn btn-accent btn-sm" onClick={() => handleStart(booking._id)}>
                      Start Work
                    </button>
                  )}

                  {isProvider && booking.status === 'in_progress' && (
                    <button className="btn btn-success btn-sm" onClick={() => handleComplete(booking._id)}>
                      Mark Complete
                    </button>
                  )}

                  {/* User actions */}
                  {!isProvider && booking.status === 'completed' && !booking.isReviewed && (
                    <button
                      className="btn btn-accent btn-sm"
                      onClick={() => {
                        setReviewBooking(booking);
                        setShowReviewModal(true);
                      }}
                    >
                      ⭐ Write Review
                    </button>
                  )}

                  {/* Both can cancel pending/accepted */}
                  {!isProvider && ['pending', 'accepted'].includes(booking.status) && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        setCancelBookingId(booking._id);
                        setShowCancelModal(true);
                      }}
                    >
                      Cancel
                    </button>
                  )}

                  {isProvider && booking.status === 'accepted' && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        setCancelBookingId(booking._id);
                        setShowCancelModal(true);
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Accept Modal */}
      <Modal isOpen={showAcceptModal} onClose={() => setShowAcceptModal(false)} title="Accept Booking">
        <form onSubmit={handleAccept}>
          <div className="form-group">
            <label className="form-label">Estimated Hours</label>
            <input
              type="number"
              className="form-input"
              placeholder="e.g. 2"
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(e.target.value)}
              required
              min="0.5"
              step="0.5"
            />
          </div>
          <button type="submit" className="btn btn-success btn-block" disabled={acceptLoading}>
            {acceptLoading ? 'Accepting...' : 'Accept Booking'}
          </button>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal isOpen={showCancelModal} onClose={() => setShowCancelModal(false)} title="Cancel Booking">
        <form onSubmit={handleCancel}>
          <div className="form-group">
            <label className="form-label">Reason for cancellation</label>
            <textarea
              className="form-textarea"
              placeholder="Please provide a reason (min 5 characters)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              required
              minLength={5}
            />
          </div>
          <button type="submit" className="btn btn-danger btn-block" disabled={cancelLoading}>
            {cancelLoading ? 'Cancelling...' : 'Confirm Cancellation'}
          </button>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal isOpen={showReviewModal} onClose={() => setShowReviewModal(false)} title="Write a Review">
        <form onSubmit={handleReview}>
          <div className="form-group" style={{ textAlign: 'center' }}>
            <label className="form-label">Your Rating</label>
            <StarRating rating={reviewForm.rating} onRate={(r) => setReviewForm({ ...reviewForm, rating: r })} />
          </div>
          <div className="form-group">
            <label className="form-label">Your Review</label>
            <textarea
              className="form-textarea"
              placeholder="Share your experience (min 10 characters)..."
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              required
              minLength={10}
              maxLength={500}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={reviewLoading || reviewForm.rating === 0}
          >
            {reviewLoading ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      </Modal>

      {/* Chat Modal */}
      {chatBooking && (
        <Modal isOpen={true} onClose={() => setChatBooking(null)} title="Live Support">
          <BookingChat booking={chatBooking} onClose={() => setChatBooking(null)} />
        </Modal>
      )}
    </div>
  );
};

export default BookingsPage;
