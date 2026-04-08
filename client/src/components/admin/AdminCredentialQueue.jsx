import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FaCheck, FaTimes, FaExternalLinkAlt } from 'react-icons/fa';
import '../credentials/credentials.css';

const AdminCredentialQueue = () => {
  const [credentials, setCredentials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  // Rejection modal state
  const [rejectId, setRejectId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchPending = async (pageNum = 1) => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/admin/credentials/pending?page=${pageNum}&limit=10`, {
        withCredentials: true,
      });
      setCredentials(res.data.data);
      setTotalPages(res.data.pagination.pages);
      setPage(pageNum);
    } catch (error) {
      toast.error('Failed to load pending credentials');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending(1);
  }, []);

  const handleVerify = async (id) => {
    try {
      if (!window.confirm('Are you sure you want to verify this document?')) return;
      
      await axios.patch(`/api/admin/credentials/${id}/verify`, {}, {
        withCredentials: true,
      });
      
      toast.success('Document verified successfully');
      setCredentials(credentials.filter(c => c._id !== id));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to verify');
    }
  };

  const handleRejectSubmit = async () => {
    try {
      if (!rejectReason.trim()) {
        toast.error('Please provide a reason for rejection');
        return;
      }
      
      await axios.patch(`/api/admin/credentials/${rejectId}/reject`, {
        rejectionReason: rejectReason,
      }, {
        withCredentials: true,
      });
      
      toast.success('Document rejected');
      setCredentials(credentials.filter(c => c._id !== rejectId));
      
      // close modal
      setRejectId(null);
      setRejectReason('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reject');
    }
  };

  if (loading && credentials.length === 0) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Loading queue...</div>;
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Pending Credential Reviews</h3>
      </div>
      
      {credentials.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No pending credentials in the queue.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-credential-table">
            <thead>
              <tr>
                <th>Provider Name</th>
                <th>Type / Doc No</th>
                <th>Issuer</th>
                <th>Dates</th>
                <th>Document</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {credentials.map(cred => (
                <tr key={cred._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{cred.providerId?.user?.name || 'Unknown'}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {cred.providerId?.user?.email}
                    </div>
                  </td>
                  <td>
                    <div style={{ textTransform: 'capitalize' }}>{cred.credentialType.replace('_', ' ')}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{cred.documentNumber}</div>
                  </td>
                  <td>{cred.issuingAuthority || 'N/A'}</td>
                  <td>
                    <div style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Issued:</span> {cred.issueDate ? new Date(cred.issueDate).toLocaleDateString('en-GB') : 'N/A'}
                    </div>
                    <div style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Expires:</span> <span style={{ color: 'var(--error-400)' }}>{new Date(cred.expiryDate).toLocaleDateString('en-GB')}</span>
                    </div>
                  </td>
                  <td>
                    {cred.documentUrl ? (
                      <a 
                        href={cred.documentUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        Preview <FaExternalLinkAlt size={10} />
                      </a>
                    ) : 'No Document'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn btn-success btn-sm"
                        style={{ padding: '6px' }}
                        title="Approve"
                        onClick={() => handleVerify(cred._id)}
                      >
                        <FaCheck />
                      </button>
                      <button 
                        className="btn btn-danger btn-sm"
                        style={{ padding: '6px' }}
                        title="Reject"
                        onClick={() => setRejectId(cred._id)}
                      >
                        <FaTimes />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '1rem' }}>
              <button 
                className="btn btn-outline btn-sm" 
                onClick={() => fetchPending(page - 1)}
                disabled={page === 1}
              >
                Previous
              </button>
              <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.9rem' }}>
                Page {page} of {totalPages}
              </span>
              <button 
                className="btn btn-outline btn-sm" 
                onClick={() => fetchPending(page + 1)}
                disabled={page === totalPages}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* Reject Modal */}
      {rejectId && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px' }}>
            <h3 style={{ marginBottom: '1rem' }}>Reject Credential</h3>
            <div className="form-group">
              <label className="form-label">Reason for Rejection *</label>
              <textarea 
                className="form-textarea" 
                placeholder="e.g. Blurry photo, mismatched names, expired..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
              <button className="btn btn-ghost" onClick={() => { setRejectId(null); setRejectReason(''); }}>Cancel</button>
              <button className="btn btn-danger" onClick={handleRejectSubmit}>Confirm Rejection</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCredentialQueue;
