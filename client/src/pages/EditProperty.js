import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPropertyById, updateProperty } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import './PropertyForm.css';

const EditProperty = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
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
    is_available: true,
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

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const property = await getPropertyById(id);

        if (property.owner_id !== user?.id) {
          setNotFound(true);
          setError('You do not have permission to edit this property');
          return;
        }

        setFormData({
          title: property.title || '',
          description: property.description || '',
          property_type: property.property_type || 'apartment',
          address: property.address || '',
          city: property.city || '',
          state: property.state || '',
          zip_code: property.zip_code || '',
          number_of_rooms: property.number_of_rooms || 1,
          number_of_bathrooms: property.number_of_bathrooms || 1,
          area_sqft: property.area_sqft || '',
          rent_price: property.rent_price || '',
          deposit_amount: property.deposit_amount || '',
          amenities: Array.isArray(property.amenities)
            ? property.amenities
            : property.amenities
            ? JSON.parse(property.amenities)
            : [],
          available_from: property.available_from || '',
          is_available: property.is_available !== false,
        });
      } catch (err) {
        setError(err.message);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    if (id && user?.id) {
      fetchProperty();
    }
  }, [id, user?.id]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'amenities') {
      setFormData((prev) => ({
        ...prev,
        amenities: checked
          ? [...prev.amenities, value]
          : prev.amenities.filter((a) => a !== value),
      }));
    } else if (name === 'is_available') {
      setFormData((prev) => ({
        ...prev,
        is_available: checked,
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
    setSaving(true);

    try {
      await updateProperty(id, formData);
      showToast('Property updated successfully!', 'success');
      navigate('/owner-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-container"><p>Loading property...</p></div>;
  }

  if (notFound) {
    return (
      <div className="loading-container">
        <p className="error">{error || 'Property not found'}</p>
        <button onClick={() => navigate(-1)} className="btn btn-primary">Back</button>
      </div>
    );
  }

  return (
    <div className="property-form-container">
      <div className="property-form card">
        <h2>Edit Property</h2>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Title *</label>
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
              <select name="property_type" value={formData.property_type} onChange={handleChange}>
                <option value="apartment">Apartment</option>
                <option value="house">House</option>
                <option value="room">Room</option>
                <option value="studio">Studio</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe your property..."
              rows="4"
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
                placeholder="City"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>State/Province *</label>
              <input
                type="text"
                name="state"
                value={formData.state}
                onChange={handleChange}
                required
                placeholder="State"
              />
            </div>
            <div className="form-group">
              <label>ZIP Code *</label>
              <input
                type="text"
                name="zip_code"
                value={formData.zip_code}
                onChange={handleChange}
                required
                placeholder="ZIP code"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Number of Rooms *</label>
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
              <label>Number of Bathrooms *</label>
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
              <label>Area (sqft) *</label>
              <input
                type="number"
                name="area_sqft"
                value={formData.area_sqft}
                onChange={handleChange}
                required
                placeholder="e.g., 1200"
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
                placeholder="e.g., 15000"
              />
            </div>
            <div className="form-group">
              <label>Deposit Amount (BTN)</label>
              <input
                type="number"
                name="deposit_amount"
                value={formData.deposit_amount}
                onChange={handleChange}
                placeholder="e.g., 30000"
              />
            </div>
            <div className="form-group">
              <label>Available From *</label>
              <input
                type="date"
                name="available_from"
                value={formData.available_from}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Amenities</label>
            <div className="amenities-grid">
              {amenitiesOptions.map((amenity) => (
                <label key={amenity} className="checkbox-label">
                  <input
                    type="checkbox"
                    name="amenities"
                    value={amenity}
                    checked={formData.amenities.includes(amenity)}
                    onChange={handleChange}
                  />
                  {amenity}
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="is_available"
                checked={formData.is_available}
                onChange={handleChange}
              />
              Available for Rent
            </label>
          </div>

          <div className="button-group">
            <button type="submit" disabled={saving} className="btn btn-submit">
              {saving ? 'Updating...' : 'Update Property'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/owner-dashboard')}
              className="btn btn-cancel"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProperty;
