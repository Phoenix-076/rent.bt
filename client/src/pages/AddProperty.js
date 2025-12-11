import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProperty } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './PropertyForm.css';

const AddProperty = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    property_type: 'apartment',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    number_of_rooms: 1,
    number_of_bathrooms: 1,
    area_sqft: '',
    rent_price: '',
    deposit_amount: '',
    amenities: [],
    available_from: '',
  });

  const amenitiesOptions = [
    'WiFi',
    'AC',
    'Parking',
    'Furnished',
    'Kitchen',
    'Balcony',
    'Garden',
    'Security',
    'Lift',
    'Water Supply',
  ];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'amenities') {
      setFormData((prev) => ({
        ...prev,
        amenities: checked
          ? [...prev.amenities, value]
          : prev.amenities.filter((a) => a !== value),
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === 'number' ? Number(value) : value,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await createProperty(formData);
      navigate('/owner-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.role !== 'houseowner') {
    return (
      <div className="property-form">
        <p className="error">Only house owners can add properties</p>
      </div>
    );
  }

  return (
    <div className="property-form-container">
      <div className="property-form">
        <h2>Add New Property</h2>
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Property Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                placeholder="e.g., Cozy 2BHK Apartment"
              />
            </div>
            <div className="form-group">
              <label>Property Type *</label>
              <select name="property_type" value={formData.property_type} onChange={handleChange} required>
                <option value="room">Room</option>
                <option value="apartment">Apartment</option>
                <option value="flat">Flat</option>
                <option value="house">House</option>
              </select>
            </div>
          </div>

          <div className="form-group full">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              placeholder="Describe your property in detail..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Address *</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                required
                placeholder="Street address"
              />
            </div>
            <div className="form-group">
              <label>City *</label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                required
                placeholder="City name"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>State</label>
              <input type="text" name="state" value={formData.state} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Zip Code</label>
              <input type="text" name="zip_code" value={formData.zip_code} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Rooms *</label>
              <input
                type="number"
                name="number_of_rooms"
                value={formData.number_of_rooms}
                onChange={handleChange}
                required
                min="1"
              />
            </div>
            <div className="form-group">
              <label>Bathrooms *</label>
              <input
                type="number"
                name="number_of_bathrooms"
                value={formData.number_of_bathrooms}
                onChange={handleChange}
                required
                min="1"
              />
            </div>
            <div className="form-group">
              <label>Area (Sqft) *</label>
              <input
                type="number"
                name="area_sqft"
                value={formData.area_sqft}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Rent Price (BTN) *</label>
              <input
                type="number"
                name="rent_price"
                value={formData.rent_price}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Deposit Amount (BTN)</label>
              <input type="number" name="deposit_amount" value={formData.deposit_amount} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Available From</label>
              <input type="date" name="available_from" value={formData.available_from} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group full">
            <label>Amenities</label>
            <div className="amenities-grid">
              {amenitiesOptions.map((amenity) => (
                <div key={amenity} className="checkbox-group">
                  <input
                    type="checkbox"
                    id={amenity}
                    name="amenities"
                    value={amenity}
                    checked={formData.amenities.includes(amenity)}
                    onChange={handleChange}
                  />
                  <label htmlFor={amenity}>{amenity}</label>
                </div>
              ))}
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={() => navigate('/owner-dashboard')} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? 'Adding Property...' : 'Add Property'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProperty;
