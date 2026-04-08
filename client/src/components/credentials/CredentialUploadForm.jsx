import React, { useState } from 'react';
import toast from 'react-hot-toast';
import axios from 'axios';
import './credentials.css';

const CredentialUploadForm = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [credentialType, setCredentialType] = useState('wireman_license');
  const [documentNumber, setDocumentNumber] = useState('');
  const [issuingAuthority, setIssuingAuthority] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const CREDENTIAL_TYPES = [
    { value: 'wireman_license', label: 'Wireman License (Electricians)' },
    { value: 'trade_certificate', label: 'Trade Certificate (Plumbers)' },
    { value: 'police_verification', label: 'Police Verification (Cleaners/General)' },
    { value: 'isi_certification', label: 'ISI Certification' },
    { value: 'gst_registration', label: 'GST Registration' },
    { value: 'shop_establishment', label: 'Shop & Establishment Act' },
  ];

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      toast.error('Please upload a document');
      return;
    }
    if (!documentNumber || !expiryDate) {
      toast.error('Please fill in required fields');
      return;
    }

    setIsUploading(true);

    try {
      // 1. Upload to S3
      const formData = new FormData();
      formData.append('document', file);

      const s3Res = await axios.post('/api/credentials/upload', formData, {
        withCredentials: true,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const documentKey = s3Res.data.data.documentKey;

      // 2. Submit to Vault
      const vaultRes = await axios.post(
        '/api/credentials',
        {
          credentialType,
          documentNumber,
          issuingAuthority,
          issueDate,
          expiryDate,
          documentKey,
        },
        { withCredentials: true }
      );

      toast.success('Credential submitted successfully!');
      
      // reset
      setFile(null);
      setDocumentNumber('');
      setIssuingAuthority('');
      setIssueDate('');
      setExpiryDate('');
      
      if (onUploadSuccess) onUploadSuccess(vaultRes.data.data.credential);
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to submit credential';
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Upload New Credential</h3>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Document Type</label>
            <select
              className="form-select"
              value={credentialType}
              onChange={(e) => setCredentialType(e.target.value)}
              required
            >
              {CREDENTIAL_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Document Number</label>
            <input
              type="text"
              className="form-input"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              placeholder="e.g. DL-123456"
              required
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Issuing Authority</label>
            <input
              type="text"
              className="form-input"
              value={issuingAuthority}
              onChange={(e) => setIssuingAuthority(e.target.value)}
              placeholder="e.g. Govt of India"
            />
          </div>
          
          <div className="form-row" style={{ gap: '1rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Issue Date</label>
              <input
                type="date"
                className="form-input"
                style={{ colorScheme: 'dark' }}
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
            </div>
            
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Expiry Date *</label>
              <input
                type="date"
                className="form-input"
                style={{ colorScheme: 'dark' }}
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        <div className="form-group" style={{ marginTop: '1.5rem' }}>
          <label className="form-label">Upload File (PDF, JPG, PNG - Max 5MB)</label>
          <div 
            className={`credential-upload-container ${file ? 'active' : ''}`}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            {file ? (
              <div>
                <p style={{ color: 'var(--primary-400)', fontWeight: 'bold' }}>{file.name}</p>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </div>
                <button 
                  type="button" 
                  className="btn btn-ghost btn-sm" 
                  onClick={() => setFile(null)}
                  style={{ marginTop: '10px' }}
                >
                  Remove File
                </button>
              </div>
            ) : (
              <div>
                <p>Drag and drop your document here, or click to browse</p>
                <input
                  type="file"
                  id="file-upload"
                  accept=".pdf, .jpg, .jpeg, .png"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setFile(e.target.files[0]);
                    }
                  }}
                />
                <label htmlFor="file-upload" className="btn btn-outline btn-sm">
                  Browse Files
                </label>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={isUploading}>
            {isUploading ? 'Uploading...' : 'Submit Credential'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CredentialUploadForm;
