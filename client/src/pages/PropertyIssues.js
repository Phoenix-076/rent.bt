import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getPropertyIssues } from '../services/api';
import './PropertyIssues.css';

const PropertyIssues = () => {
  const { propertyId } = useParams();
  const navigate = useNavigate();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadIssues = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getPropertyIssues(propertyId);
        setIssues(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadIssues();
  }, [propertyId]);

  const getStatusColor = (status) => {
    const colors = {
      open: '#e74c3c',
      in_progress: '#f39c12',
      resolved: '#27ae60',
      closed: '#7f8c8d',
    };
    return colors[status] || '#7f8c8d';
  };

  if (loading) {
    return (
      <div className="property-issues">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="property-issues">
      <div className="property-issues-container">
        <div className="back-button">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Go Back
          </button>
        </div>

        <h1>Issues for Property {propertyId}</h1>

        {error && <div className="error-message">{error}</div>}

        {issues.length > 0 ? (
          <div className="issues-list">
            {issues.map((issue) => (
              <div key={issue.id} className="issue-card">
                <div className="issue-header">
                  <h3>{issue.title}</h3>
                  <div className="badges">
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(issue.status) }}
                    >
                      {issue.status.toUpperCase()}
                    </span>
                    <span
                      className="priority-badge"
                      style={{
                        backgroundColor:
                          issue.priority === 'high'
                            ? '#e74c3c'
                            : issue.priority === 'medium'
                            ? '#f39c12'
                            : '#27ae60',
                      }}
                    >
                      {issue.priority.toUpperCase()}
                    </span>
                  </div>
                </div>

                <p className="tenant-info">
                  <strong>Tenant:</strong> {issue.tenant_name} ({issue.tenant_email})
                </p>

                <p className="description">{issue.description}</p>

                <p className="date">
                  Reported: {new Date(issue.created_at).toLocaleDateString()}
                </p>

                <button
                  onClick={() => navigate(`/issue/${issue.id}`)}
                  className="btn btn-primary"
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-issues">
            <p>No issues reported for this property yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyIssues;
