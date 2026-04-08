import React from 'react';
import { FaFileAlt, FaExternalLinkAlt } from 'react-icons/fa';
import './credentials.css';

const CredentialStatusCard = ({ credential }) => {
  if (!credential) return null;

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-GB');
  };

  const formattedType = credential.credentialType
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return (
    <div className="credential-item">
      <div className="credential-item-info">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FaFileAlt style={{ color: 'var(--primary-400)' }} />
          <h4>{formattedType}</h4>
        </div>
        <p>No: {credential.documentNumber} | Expires: {formatDate(credential.expiryDate)}</p>
        
        {credential.rejectionReason && credential.verificationStatus === 'rejected' && (
          <p style={{ color: 'var(--error-400)', marginTop: '4px', fontSize: '0.75rem' }}>
            Reason: {credential.rejectionReason}
          </p>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
        <span className={`status-chip ${credential.verificationStatus}`}>
          {credential.verificationStatus}
        </span>
        
        {credential.documentUrl && (
          <a
            href={credential.documentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-sm"
            style={{ padding: '2px 6px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <span>View Doc</span>
            <FaExternalLinkAlt size={10} />
          </a>
        )}
      </div>
    </div>
  );
};

export default CredentialStatusCard;
