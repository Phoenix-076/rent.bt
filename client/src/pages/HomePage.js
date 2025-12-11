import React from 'react';
import './HomePage.css';
import { useAuth } from '../context/AuthContext';

const HomePage = () => {
  const { user } = useAuth();

  return (
    <div className="home-page">
      <div className="hero">
        <div className="hero-content">
          <div className="hero-highlight">Smart renting for owners & tenants</div>
          <h1>Welcome to RentHub</h1>
          <p>Find your perfect rental space or manage your properties with ease</p>
          {!user ? (
            <div className="hero-buttons">
              <a href="/register" className="btn btn-primary btn-large">Get Started</a>
              <a href="/login" className="btn btn-outline-light btn-large">Login</a>
            </div>
          ) : (
            <div className="hero-buttons">
              {user.role === 'tenant' ? (
                <>
                  <a href="/browse-properties" className="btn btn-primary btn-large">Browse Properties</a>
                  <a href="/tenant-dashboard" className="btn btn-outline-light btn-large">My Dashboard</a>
                </>
              ) : (
                <>
                  <a href="/owner-dashboard" className="btn btn-primary btn-large">Manage Properties</a>
                  <a href="/add-property" className="btn btn-outline-light btn-large">Add Property</a>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="features">
        <h2>How RentHub Works</h2>
        <div className="features-grid">
          <div className="feature">
            <div className="feature-icon">TEN</div>
            <h3>For Tenants</h3>
            <ul>
              <li>Browse available properties</li>
              <li>Apply for rental space</li>
              <li>Manage applications</li>
              <li>Report maintenance issues</li>
            </ul>
          </div>
          <div className="feature">
            <div className="feature-icon">OWN</div>
            <h3>For House Owners</h3>
            <ul>
              <li>List your properties</li>
              <li>Manage tenant applications</li>
              <li>Track active tenants</li>
              <li>Handle maintenance issues</li>
            </ul>
          </div>
          <div className="feature">
            <div className="feature-icon">OPS</div>
            <h3>Easy Management</h3>
            <ul>
              <li>Secure authentication</li>
              <li>Real-time notifications</li>
              <li>Comprehensive dashboard</li>
              <li>Issue tracking system</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
