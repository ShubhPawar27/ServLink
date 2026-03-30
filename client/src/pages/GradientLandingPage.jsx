import React, { useEffect } from 'react';
import GlassCard from '../components/GlassCard';
import '../styles/gradient.css';

const GradientLandingPage = () => {
  // Smooth fade-in is handled purely by CSS animations on the container, 
  // ensuring high performance without heavy JS mounting overhead.

  return (
    <div className="gradient-landing-wrapper">
      {/* Optional subtle noise overlay can be added here if desired via an absolute div */}
      <GlassCard />
    </div>
  );
};

export default GradientLandingPage;
