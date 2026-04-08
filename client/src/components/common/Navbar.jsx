import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { getInitials } from '../../utils/helpers';
import { useState } from 'react';
import { FiMenu, FiX } from 'react-icons/fi';
import NotificationMenu from './NotificationMenu';

const Navbar = () => {
  const { user, isAuthenticated, logout, isAdmin, isProvider } = useAuth();
  const { notifications } = useSocket();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path ? 'active' : '';

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
  };

  return (
    <nav className="navbar" id="main-navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <div className="brand-icon">SL</div>
          <span className="brand-gradient">ServLink</span>
        </Link>

        <button
          className="nav-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <FiX /> : <FiMenu />}
        </button>

        <ul className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          <li>
            <Link to="/" className={isActive('/')} onClick={() => setMenuOpen(false)}>
              Home
            </Link>
          </li>
          <li>
            <Link to="/providers" className={isActive('/providers')} onClick={() => setMenuOpen(false)}>
              Find Providers
            </Link>
          </li>

          {isAuthenticated ? (
            <>
              {!isAdmin && (
                <li>
                  <Link
                    to="/bookings"
                    className={isActive('/bookings')}
                    onClick={() => setMenuOpen(false)}
                  >
                    My Bookings
                  </Link>
                </li>
              )}

              {isProvider && (
                <li>
                  <Link
                    to="/dashboard"
                    className={isActive('/dashboard')}
                    onClick={() => setMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                </li>
              )}

              {isAdmin && (
                <li>
                  <Link
                    to="/admin"
                    className={isActive('/admin')}
                    onClick={() => setMenuOpen(false)}
                  >
                    Admin Panel
                  </Link>
                </li>
              )}

              <li>
                <div className="navbar-user-info">
                  <div className="user-avatar">{getInitials(user?.name)}</div>
                  <div>
                    <div className="user-name">{user?.name}</div>
                    <div className="user-role">{user?.role}</div>
                  </div>
                </div>
              </li>
              <li>
                <NotificationMenu />
              </li>

              <li>
                <button className="nav-btn-logout" onClick={handleLogout}>
                  Logout
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link
                  to="/login"
                  className={isActive('/login')}
                  onClick={() => setMenuOpen(false)}
                >
                  Login
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className={`btn btn-primary btn-sm`}
                  onClick={() => setMenuOpen(false)}
                >
                  Get Started
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
};

export default Navbar;
