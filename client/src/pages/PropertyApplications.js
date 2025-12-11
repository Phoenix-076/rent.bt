import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPropertyApplications, updateApplicationStatus } from '../services/api';
import { useToast } from '../context/ToastContext';
import './PropertyApplications.css';

const PropertyApplications = () => {
  const { propertyId } = useParams();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    const loadApplications = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getPropertyApplications(propertyId);
        setApplications(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadApplications();
  }, [propertyId]);

  const handleStatusUpdate = async (appId, newStatus) => {
    try {
      await updateApplicationStatus(appId, newStatus);
      setApplications(
        applications.map((app) =>
          app.id === appId ? { ...app, status: newStatus } : app
        )
      );
      showToast(`Application ${newStatus}`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update application', 'error');
    }
  };

  if (loading) {
    return <div className="loading">Loading applications...</div>;
  }

  return (
    <div className="property-applications">
      <div className="page-header">
        <button onClick={() => navigate('/owner-dashboard')} className="back-btn">
          Back
        </button>
        <h2>Applications for Property</h2>
      </div>

      {error && <p className="error">{error}</p>}

      {applications.length > 0 ? (
        <div className="applications-container">
          {applications.map((app) => (
            <div key={app.id} className="application-card">
              <div className="tenant-details">
                <h3>{app.name}</h3>
                <p>Email: {app.email}</p>
                <p>Phone: {app.phone}</p>
                <p className="date">Applied: {new Date(app.application_date).toLocaleDateString()}</p>
              </div>

              <div className="application-status">
                <div className={`status-badge ${app.status}`}>{app.status.toUpperCase()}</div>
              </div>

              {app.status === 'pending' && (
                <div className="action-buttons">
                  <button
                    onClick={() => handleStatusUpdate(app.id, 'approved')}
                    className="btn btn-approve"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(app.id, 'rejected')}
                    className="btn btn-reject"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="no-applications">No applications received yet</p>
      )}
    </div>
  );
};

export default PropertyApplications;
