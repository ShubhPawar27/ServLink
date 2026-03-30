const Footer = () => {
  return (
    <footer className="footer" id="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          ServLink
        </div>
        <div className="footer-links">
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
          <a href="#privacy">Privacy Policy</a>
          <a href="#terms">Terms of Service</a>
        </div>
        <div className="footer-copy">
          © {new Date().getFullYear()} ServLink. All rights reserved. Smart Local Services Reliability Platform.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
