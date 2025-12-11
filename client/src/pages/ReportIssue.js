import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createIssue, getMyRentals } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import './ReportIssue.css';

const ReportIssue = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [rentals, setRentals] = useState([]);
  const [loadingRentals, setLoadingRentals] = useState(true);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    property_id: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const priorities = ['low', 'medium', 'high'];

  useEffect(() => {
    const fetchRentals = async () => {
      try {
        const data = await getMyRentals();
        setRentals(data);
        if (data.length === 0) {
          setError('You need to have an active rental to report issues');
        }
      } catch (err) {
        setError('Failed to fetch your rentals');
      } finally {
        setLoadingRentals(false);
      }
    };

    if (user?.role === 'tenant') {
      fetchRentals();
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('Please enter a title');
      return;
    }
    if (!formData.description.trim()) {
      setError('Please describe the issue');
      return;
    }
    if (!formData.property_id.trim()) {
      setError('Please select a property');
      return;
    }

    setLoading(true);
    try {
      await createIssue(formData);
      showToast('Issue reported successfully!', 'success');
      navigate('/tenant-dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loadingRentals) {
    return (
      <div className="report-issue-page">
        <div className="form-container">
          <p className="loading">Loading your rentals...</p>
        </div>
      </div>
    );
  }

  if (rentals.length === 0 && user?.role === 'tenant') {
    return (
      <div className="report-issue-page">
        <div className="form-container">
          <h1>Report an Issue</h1>
          <div className="error-message">
            <p>You need to have an active rental to report issues.</p>
            <p>Please apply for a property and get approval first.</p>
            <button onClick={() => navigate('/browse-properties')} className="btn btn-primary">
              Browse Properties
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="report-issue-page">
      <div className="form-container">
        <h1>Report an Issue</h1>
        <p className="subtitle">Let us know about any maintenance or issues in your rental property</p>

        <form onSubmit={handleSubmit} className="issue-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label>Property</label>
            <select
              name="property_id"
              value={formData.property_id}
              onChange={handleChange}
            >
              <option value="">Select your rental</option>
              {rentals.map((rental) => (
                <option key={rental.id} value={rental.id}>
                  {rental.title} - {rental.address}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Short summary of the issue"
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              placeholder="Please include as many details as possible"
            />
          </div>

          <div className="form-group">
            <label>Priority</label>
            <select name="priority" value={formData.priority} onChange={handleChange}>
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                </option>
              ))}
            </select>
            <small>High priority should be used for urgent, safety-related issues.</small>
          </div>

          <div className="button-group">
            <button type="submit" disabled={loading} className="btn btn-submit">
              {loading ? 'Submitting...' : 'Submit Issue'}
            </button>
            <button type="button" className="btn btn-cancel" onClick={() => navigate(-1)}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportIssue;
