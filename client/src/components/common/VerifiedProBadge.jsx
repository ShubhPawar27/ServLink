import React from 'react';
import { FaShieldAlt, FaCheckCircle } from 'react-icons/fa';
import '../credentials/credentials.css';

const VerifiedProBadge = ({ badgeLevel = 'basic' }) => {
  // basic, verified, pro
  
  if (badgeLevel === 'basic') return null; // Don't show anything for basic

  return (
    <div className={`verified-pro-badge ${badgeLevel}`} title={`Provider Status: ${badgeLevel.toUpperCase()}`}>
      {badgeLevel === 'pro' ? (
        <>
          <FaShieldAlt style={{ color: '#fbbf24' }} />
          <span>Verified Pro</span>
        </>
      ) : (
        <>
          <FaCheckCircle style={{ color: 'var(--primary-300)' }} />
          <span>Verified</span>
        </>
      )}
    </div>
  );
};

export default VerifiedProBadge;
