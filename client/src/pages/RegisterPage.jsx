import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/helpers';
import toast from 'react-hot-toast';
import { FiUser, FiBriefcase } from 'react-icons/fi';
import api from '../api/axios';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
    phone: '',
    services: [],
  });
  const [availableServices, setAvailableServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const { data } = await api.get('/providers/services');
        setAvailableServices(data.data.services || []);
      } catch (err) {
        console.error('Failed to load services');
      }
    };
    fetchServices();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
    setFieldErrors({ ...fieldErrors, [e.target.name]: '' });
  };

  const toggleService = (serviceId) => {
    setFormData((prev) => ({
      ...prev,
      services: prev.services.includes(serviceId)
        ? prev.services.filter((id) => id !== serviceId)
        : [...prev.services, serviceId],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setFieldErrors({});

    const submissionData = {
      ...formData,
      registrationTimestamp: new Date().toISOString(),
    };

    try {
      const user = await register(submissionData);
      toast.success(`Welcome to ServLink, ${user.name}!`);

      if (user.role === 'provider') navigate('/dashboard');
      else navigate('/');
    } catch (err) {
      if (err.response?.data?.errors?.length > 0) {
        const errorsMap = {};
        err.response.data.errors.forEach((e) => {
          errorsMap[e.field] = e.message;
        });
        setFieldErrors(errorsMap);
        setError('Please fix the validation errors below.');
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page" id="register-page">
      <div className="auth-card animate-slide-up">
        <h1>Join ServLink</h1>
        <p className="auth-subtitle">Create your account and get started</p>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Role Selector */}
        <div className="role-selector">
          <button
            type="button"
            className={`role-option ${formData.role === 'user' ? 'active' : ''}`}
            onClick={() => setFormData({ ...formData, role: 'user' })}
          >
            <div className="role-icon"><FiUser size={24} /></div>
            <div className="role-label">I need services</div>
          </button>
          <button
            type="button"
            className={`role-option ${formData.role === 'provider' ? 'active' : ''}`}
            onClick={() => setFormData({ ...formData, role: 'provider' })}
          >
            <div className="role-icon"><FiBriefcase size={24} /></div>
            <div className="role-label">I provide services</div>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="register-name">Full Name</label>
            <input
              id="register-name"
              type="text"
              name="name"
              className="form-input"
              placeholder="John Doe"
              value={formData.name}
              onChange={handleChange}
              required
              minLength={2}
            />
            {fieldErrors.name && <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.25rem' }}>{fieldErrors.name}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-email">Email</label>
            <input
              id="register-email"
              type="email"
              name="email"
              className="form-input"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
            {fieldErrors.email && <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.25rem' }}>{fieldErrors.email}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type="password"
              name="password"
              className="form-input"
              placeholder="Min 6 characters with a number"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={6}
            />
            {fieldErrors.password && <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.25rem' }}>{fieldErrors.password}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-phone">Phone (optional)</label>
            <input
              id="register-phone"
              type="tel"
              name="phone"
              className="form-input"
              placeholder="10-digit phone number"
              value={formData.phone}
              onChange={handleChange}
              pattern="[0-9]{10}"
            />
            {fieldErrors.phone && <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.25rem' }}>{fieldErrors.phone}</div>}
            {fieldErrors.registrationTimestamp && <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.25rem' }}>{fieldErrors.registrationTimestamp}</div>}
          </div>

          {formData.role === 'provider' && (
            <div className="form-group animate-fade-in">
              <label className="form-label">Select Your Services</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
                {availableServices.map((svc) => (
                  <button
                    key={svc._id}
                    type="button"
                    className={`tag ${formData.services.includes(svc._id) ? 'tag-primary' : ''}`}
                    style={{ cursor: 'pointer', padding: '6px 12px' }}
                    onClick={() => toggleService(svc._id)}
                  >
                    {svc.icon} {svc.name}
                  </button>
                ))}
              </div>
              {fieldErrors.services && <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '0.25rem' }}>{fieldErrors.services}</div>}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={loading}
            id="register-submit-btn"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
