import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllProperties } from '../services/api';
import './PropertyBrowser.css';

const PropertyBrowser = () => {
  const navigate = useNavigate();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    city: '',
    property_type: '',
    min_price: '',
    max_price: '',
  });

  useEffect(() => {
    loadProperties();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadProperties = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllProperties(filters);
      setProperties(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters({
      ...filters,
      [name]: value,
    });
  };

  const handleSearch = () => {
    loadProperties();
  };

  return (
    <div className="property-browser">
      <h2>Browse Properties</h2>

      <div className="filters-section">
        <div className="filter-group">
          <label>City</label>
          <input
            type="text"
            name="city"
            value={filters.city}
            onChange={handleFilterChange}
            placeholder="Enter city"
          />
        </div>
        <div className="filter-group">
          <label>Property Type</label>
          <select name="property_type" value={filters.property_type} onChange={handleFilterChange}>
            <option value="">All Types</option>
            <option value="room">Room</option>
            <option value="apartment">Apartment</option>
            <option value="flat">Flat</option>
            <option value="house">House</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Min Price</label>
          <input
            type="number"
            name="min_price"
            value={filters.min_price}
            onChange={handleFilterChange}
            placeholder="Min"
          />
        </div>
        <div className="filter-group">
          <label>Max Price</label>
          <input
            type="number"
            name="max_price"
            value={filters.max_price}
            onChange={handleFilterChange}
            placeholder="Max"
          />
        </div>
        <button onClick={handleSearch} className="btn btn-search">Search</button>
      </div>

      {loading && <p className="loading">Loading properties...</p>}
      {error && <p className="error">{error}</p>}

      <div className="properties-grid">
        {properties.length > 0 ? (
          properties.map((property) => (
            <div
              key={property.id}
              className="property-card"
              onClick={() => navigate(`/property/${property.id}`)}
            >
              <div className="property-type">{property.property_type}</div>
              <h3>{property.title}</h3>
              <p className="address"><strong>Address:</strong> {property.address}</p>
              <p className="price"><strong>BTN {property.rent_price}</strong>/month</p>
              <div className="property-details">
                <span>Rooms: {property.number_of_rooms}</span>
                <span>Baths: {property.number_of_bathrooms}</span>
                <span>Size: {property.area_sqft} sqft</span>
              </div>
              <p className="owner">Owner: {property.owner_name}</p>
              <button className="btn btn-view">View Details ></button>
            </div>
          ))
        ) : (
          !loading && <p className="no-results">No properties found</p>
        )}
      </div>
    </div>
  );
};

export default PropertyBrowser;
