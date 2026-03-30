import React, { useEffect, useState, useRef } from 'react';
import '../styles/info.css';

const InfoPage = () => {
  const [activeTab, setActiveTab] = useState('about');
  const sectionRefs = useRef({});

  // Intersection Observer for scroll spy (fade-in + active nav sync)
  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '-20% 0px -60% 0px',
      threshold: 0.1,
    };

    const observerCallback = (entries) => {
      entries.forEach((entry) => {
        // Trigger generic fade-in animation
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          // Update active navigation tab
          setActiveTab(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);

    // Observe all tracked ref elements
    Object.values(sectionRefs.current).forEach((section) => {
      if (section) observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  const handleNavClick = (e, id) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      window.scrollTo({
        top: element.offsetTop - 100, // Offset for fixed navbar + breathing room
        behavior: 'smooth'
      });
      setActiveTab(id);
    }
  };

  return (
    <div className="info-page-wrapper">
      <div className="info-page-container">
        
        {/* Sticky Sidemenu / Top Navbar */}
        <nav className="info-nav" aria-label="Information Page Navigation">
          <ul>
            <li>
              <a 
                href="#about" 
                className={activeTab === 'about' ? 'active' : ''}
                onClick={(e) => handleNavClick(e, 'about')}
                aria-current={activeTab === 'about' ? 'page' : undefined}
              >
                About Us
              </a>
            </li>
            <li>
              <a 
                href="#contact" 
                className={activeTab === 'contact' ? 'active' : ''}
                onClick={(e) => handleNavClick(e, 'contact')}
                aria-current={activeTab === 'contact' ? 'page' : undefined}
              >
                Contact
              </a>
            </li>
            <li>
              <a 
                href="#privacy" 
                className={activeTab === 'privacy' ? 'active' : ''}
                onClick={(e) => handleNavClick(e, 'privacy')}
                aria-current={activeTab === 'privacy' ? 'page' : undefined}
              >
                Privacy Policy
              </a>
            </li>
            <li>
              <a 
                href="#terms" 
                className={activeTab === 'terms' ? 'active' : ''}
                onClick={(e) => handleNavClick(e, 'terms')}
                aria-current={activeTab === 'terms' ? 'page' : undefined}
              >
                Terms of Service
              </a>
            </li>
          </ul>
        </nav>

        {/* Main Content Sections */}
        <main className="info-content">
          
          <section 
            id="about" 
            className="info-section" 
            ref={(el) => (sectionRefs.current['about'] = el)}
          >
            <h2>About ServLink</h2>
            <p>
              ServLink is dedicated to revolutionizing the local service industry by bridging the gap between highly 
              skilled professionals and individuals who need trusted, instantaneous solutions.
            </p>
            <p>
              Our mission is to eliminate the friction from booking contractors, cleaners, and electricians by leveraging 
              a premium matching algorithm that values <strong>reliability</strong>, <strong>speed</strong>, and <strong>transparent pricing</strong> above all else.
            </p>
            <p>
              We believe in a community-driven trust model where verified, fraud-protected reviews ensure both the provider 
              and the customer maintain absolute peace of mind.
            </p>
          </section>

          <section 
            id="contact" 
            className="info-section" 
            ref={(el) => (sectionRefs.current['contact'] = el)}
          >
            <h2>Contact Us</h2>
            <p>We're here to help! If you have any issues, questions, or just want to chat with the team, reach out 24/7.</p>
            
            <h3>HQ Location</h3>
            <p>
              <strong>ServLink Support Inc.</strong><br/>
              123 Innovation Drive, Suite 500<br/>
              Silicon Valley, CA 94000
            </p>

            <h3>Get In Touch</h3>
            <ul>
              <li><strong>Email:</strong> <a className="contact-link" href="mailto:support@servlink.test">support@servlink.test</a></li>
              <li><strong>Phone:</strong> <a className="contact-link" href="tel:+18005550199">1-800-555-0199</a> (Support)</li>
              <li><strong>Live Chat:</strong> Available in your Dashboard</li>
            </ul>
          </section>

          <section 
            id="privacy" 
            className="info-section" 
            ref={(el) => (sectionRefs.current['privacy'] = el)}
          >
            <h2>Privacy Policy</h2>
            <p>Last updated: October 2026</p>
            <p>
              At ServLink, we take your privacy seriously. This Privacy Policy details the types of personal information we 
              collect and how we use, maintain, and protect that data when you interact with our platform.
            </p>
            <h3>1. Information Collection</h3>
            <p>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed auctor dui in varius varius. Phasellus vestibulum 
              arcu non nisl dapibus, in lobortis ipsum varius. Mauris finibus efficitur orci et commodo.
            </p>
            <h3>2. Data Security Protocols</h3>
            <p>
              Pellentesque sit amet neque eu urna vulputate hendrerit. Etiam tincidunt neque id odio venenatis gravida. 
              Suspendisse varius nisi massa, non mattis tortor euismod placerat.
            </p>
          </section>

          <section 
            id="terms" 
            className="info-section" 
            ref={(el) => (sectionRefs.current['terms'] = el)}
          >
            <h2>Terms of Service</h2>
            <p>Effective Date: October 1, 2026</p>
            <p>
              By accessing or using the ServLink platform, you signify that you have read, understood, and agree to be 
              bound by these Terms of Service.
            </p>
            <h3>1. User Obligations</h3>
            <p>
              Integer nec velit felis. Sed ut pretium mauris. Praesent hendrerit risus et diam elementum, pellentesque tempor 
              nulla ullamcorper. Duis viverra lacus quis risus posuere, quis venenatis enim venenatis.
            </p>
            <h3>2. Provider Guidelines</h3>
            <p>
              Nam consectetur lacus arcu, varius finibus quam porta sit amet. Morbi fermentum odio id eros vulputate lobortis. 
              Donec congue nibh vitae accumsan lacinia. Vestibulum ac tempor ex, pellentesque ornare est.
            </p>
            <h3>3. Dispute Resolution</h3>
            <p>
              Phasellus imperdiet mi ipsum, nec efficitur turpis mattis sit amet. Sed rhoncus, leo id egestas egestas, est ligula 
              pellentesque ipsum, eget venenatis enim nisl vel nisi. 
            </p>
          </section>

        </main>
      </div>
    </div>
  );
};

export default InfoPage;
