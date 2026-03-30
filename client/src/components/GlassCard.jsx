import React from 'react';
import { useNavigate } from 'react-router-dom';

const GlassCard = () => {
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const service = e.target.service.value;
    const location = e.target.location.value;
    navigate(`/providers?service=${service}&city=${location}`);
  };

  return (
    <div className="glass-card-container">
      <h1 className="glass-title">Find Trusted Local Services</h1>
      <p className="glass-subtitle">
        Connect with highly-rated professionals for plumbing, cleaning, electrical, and more instantly.
      </p>

      <form onSubmit={handleSearch}>
        <div className="glass-input-group">
          <input 
            type="text" 
            name="service"
            className="glass-input" 
            placeholder="What service do you need?" 
            required
            aria-label="Service type"
          />
          <input 
            type="text" 
            name="location"
            className="glass-input" 
            placeholder="Enter your city (e.g., New York)" 
            required
            aria-label="Location"
          />
        </div>
        
        <button type="submit" className="glass-btn" style={{ width: '100%' }}>
          Search Providers
        </button>
      </form>
    </div>
  );
};

export default GlassCard;
