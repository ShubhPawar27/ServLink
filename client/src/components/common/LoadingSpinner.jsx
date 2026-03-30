const LoadingSpinner = ({ size = 'default', text = '' }) => {
  return (
    <div className="spinner-overlay" id="loading-spinner">
      <div style={{ textAlign: 'center' }}>
        <div className={`spinner ${size === 'sm' ? 'spinner-sm' : ''}`} />
        {text && (
          <p style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {text}
          </p>
        )}
      </div>
    </div>
  );
};

export default LoadingSpinner;
