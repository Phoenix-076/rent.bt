import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPropertyById, applyForProperty } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import './PropertyDetail.css';

const PropertyDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const loadProperty = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getPropertyById(id);
        setProperty(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadProperty();
  }, [id]);

  const handleApply = async () => {
    if (!user) {
      showToast('Please login first', 'warning');
      navigate('/login');
      return;
    }

    if (user.role === 'houseowner') {
      showToast('House owners cannot apply for rentals', 'warning');
      return;
    }

    setApplying(true);
    try {
      await applyForProperty(id);
      showToast('Application submitted successfully!', 'success');
      navigate('/tenant-dashboard');
    } catch (err) {
      showToast(err.message || 'Failed to apply', 'error');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading property details...</div>;
  }

  if (error) {
    return <div className="error-page">{error}</div>;
  }

  if (!property) {
    return <div className="error-page">Property not found</div>;
  }

  const amenities = property.amenities
    ? typeof property.amenities === 'string'
      ? property.amenities.split(',')
      : property.amenities
    : [];

  return (
    <div className="property-detail">
      <button onClick={() => navigate(-1)} className="back-btn">
        Back
      </button>

      <div className="property-container">
        <div className="property-image">
          <div className="placeholder-image">
            {property.property_type.toUpperCase()}
          </div>
        </div>

        <div className="property-info">
          <h1>{property.title}</h1>
          <p className="description">{property.description}</p>

          <div className="property-meta">
            <div className="meta-item">
              <span className="label">Type:</span>
              <span className="value">{property.property_type}</span>
            </div>
            <div className="meta-item">
              <span className="label">Location:</span>
              <span className="value">{property.city}, {property.state}</span>
            </div>
            <div className="meta-item">
              <span className="label">Size:</span>
              <span className="value">{property.area_sqft} sqft</span>
            </div>
            <div className="meta-item">
              <span className="label">Rent:</span>
              <span className="value rent">BTN {property.rent_price}/month</span>
            </div>
            <div className="meta-item">
              <span className="label">Rooms:</span>
              <span className="value">{property.number_of_rooms}</span>
            </div>
            <div className="meta-item">
              <span className="label">Bathrooms:</span>
              <span className="value">{property.number_of_bathrooms}</span>
            </div>
          </div>

          {amenities.length > 0 && (
            <div className="amenities">
              <h3>Amenities</h3>
              <div className="amenities-list">
                {amenities.map((amenity, idx) => (
                  <span key={idx} className="amenity-tag">
                    {amenity.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="property-footer">
            <p className="owner-info">
              Owner: <strong>{property.owner_name}</strong>
            </p>
            {user?.role === 'tenant' && (
              <button
                onClick={handleApply}
                disabled={applying}
                className="btn btn-apply"
              >
                {applying ? 'Applying...' : 'Apply for Rental'}
              </button>
            )}
            {user?.role === 'houseowner' && (
              <button
                onClick={() => navigate(`/edit-property/${id}`)}
                className="btn btn-edit"
              >
                Edit Property
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetail;
