import React, { useEffect, useState } from 'react';
import { getMyApplications, getMyIssues, getMyRentals, sendMoveOutNotice, getTenantNotifications, appealEviction } from '../services/api';
import './TenantDashboard.css';
import { useToast } from '../context/ToastContext';

const TenantDashboard = () => {
  const [applications, setApplications] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [issues, setIssues] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('rentals');
  const [appealMessages, setAppealMessages] = useState({});
  const { showToast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [appsData, rentalsData, issuesData, notificationData] = await Promise.all([
        getMyApplications(),
        getMyRentals(),
        getMyIssues(),
        getTenantNotifications(),
      ]);
      setApplications(appsData);
      setRentals(rentalsData);
      setIssues(issuesData);
      setNotifications(notificationData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f39c12',
      approved: '#27ae60',
      rejected: '#e74c3c',
      evicted: '#1d4ed8',
      issued: '#e74c3c',
      appeal_requested: '#111827',
      appeal_accepted: '#22c55e',
      appeal_rejected: '#e74c3c',
    };
    return colors[status] || '#7f8c8d';
  };

  const getIssueStatusColor = (status) => {
    const colors = {
      open: '#e74c3c',
      in_progress: '#f39c12',
      resolved: '#27ae60',
      closed: '#7f8c8d',
    };
    return colors[status] || '#7f8c8d';
  };

  const handleMoveOutNotice = async (rentalId) => {
    if (!rentalId) {
      showToast('No rental id found for this contract.', 'error');
      return;
    }
    if (!window.confirm('Send 2-month move-out notice for this rental?')) return;
    try {
      const res = await sendMoveOutNotice(rentalId);
      showToast(res.message || 'Notice sent', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to send notice', 'error');
    }
  };

  const handleAppeal = async (noticeId) => {
    if (!noticeId) {
      showToast('No notice id found.', 'error');
      return;
    }
    const message = appealMessages[noticeId] || '';
    if (!message.trim()) {
      showToast('Please add an appeal message', 'error');
      return;
    }
    try {
      await appealEviction(noticeId, message.trim());
      showToast('Appeal submitted', 'success');
      setAppealMessages((prev) => {
        const updated = { ...prev };
        delete updated[noticeId];
        return updated;
      });
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to submit appeal', 'error');
    }
  };

  return (
    <div className="tenant-dashboard">
      <h2>Tenant Dashboard</h2>

      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'rentals' ? 'active' : ''}`}
          onClick={() => setActiveTab('rentals')}
        >
          My Rentals
        </button>
        <button
          className={`tab-btn ${activeTab === 'applications' ? 'active' : ''}`}
          onClick={() => setActiveTab('applications')}
        >
          My Applications
        </button>
        <button
          className={`tab-btn ${activeTab === 'issues' ? 'active' : ''}`}
          onClick={() => setActiveTab('issues')}
        >
          My Issues
        </button>
        <button
          className={`tab-btn ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => setActiveTab('notifications')}
        >
          Notifications
        </button>
      </div>

      {loading && <p className="loading">Loading...</p>}
      {error && <p className="error">{error}</p>}

      {activeTab === 'rentals' && (
        <div className="rentals-section">
          <div className="section-header">
            <h3>Active Rentals ({rentals.length})</h3>
          </div>

          {rentals.length > 0 ? (
            <div className="rentals-list">
              {rentals.map((rental) => (
                <div key={rental.id} className="rental-item">
                  <div className="rental-header">
                    <h4>{rental.title}</h4>
                    <span className="rental-badge">{rental.status}</span>
                  </div>

                  <div className="rental-info">
                    <div className="rental-main">
                      <p className="address"><strong>Address:</strong> {rental.address}</p>
                      <p className="rent">BTN {rental.rent_price}/month</p>
                      <div className="property-details">
                        <span>Rooms: {rental.number_of_rooms}</span>
                        <span>Baths: {rental.number_of_bathrooms}</span>
                        <span>Size: {rental.area_sqft} sqft</span>
                      </div>
                    </div>

                    <div className="owner-info">
                      <p><strong>Owner</strong></p>
                      <p>Name: {rental.owner_name}</p>
                      <p>Email: {rental.owner_email}</p>
                      <p>Phone: {rental.owner_phone}</p>
                    </div>
                  </div>

                  <div className="rental-actions">
                    <a href="/report-issue" className="btn btn-primary">Report Issue</a>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => handleMoveOutNotice(rental.id)}
                      disabled={!rental.id}
                    >
                      Send Move-out Notice
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-data">No active rentals</p>
          )}
        </div>
      )}

      {activeTab === 'applications' && (
        <div className="applications-section">
          <div className="section-header">
            <h3>My Applications ({applications.length})</h3>
          </div>

          {applications.length > 0 ? (
            <div className="applications-list">
              {applications.map((app) => (
                <div key={app.id} className="application-item">
                  <div className="app-info">
                    <h4>{app.title}</h4>
                    <p className="address">{app.address}</p>
                    <p className="rent">BTN {app.rent_price}/month</p>
                    <p className="date">Applied: {new Date(app.application_date).toLocaleDateString()}</p>
                  </div>
                  <div className="application-status">
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(app.status) }}
                    >
                      {app.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-data">No applications yet</p>
          )}
        </div>
      )}

      {activeTab === 'issues' && (
        <div className="issues-section">
          <div className="section-header">
            <h3>My Issues ({issues.length})</h3>
            <a href="/report-issue" className="btn btn-primary">Report New Issue</a>
          </div>

          {issues.length > 0 ? (
            <div className="issues-list">
              {issues.map((issue) => (
                <div key={issue.id} className="issue-item">
                  <div className="issue-info">
                    <h4>{issue.title}</h4>
                    <p className="property">{issue.property_title}</p>
                    <p className="description">{issue.description}</p>
                    <p className="date">Reported: {new Date(issue.created_at).toLocaleDateString()}</p>
                    {issue.resolved_date && (
                      <p className="resolved-date">
                        Resolved: {new Date(issue.resolved_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="issue-details">
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getIssueStatusColor(issue.status) }}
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
                    <a href={`/issue/${issue.id}`} className="btn btn-primary">View Issue</a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-data">No issues reported yet</p>
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="notifications-section">
          <div className="section-header">
            <h3>Notifications ({notifications.length})</h3>
          </div>

          {notifications.length > 0 ? (
            <div className="notifications-list">
              {notifications.map((note) => (
                <div key={note.id} className={`notification-card ${note.type}`}>
                  <div className="notification-content">
                    <div className="notification-meta">
                      <span className={`type-badge ${note.type}`}>
                        {note.type === 'eviction' ? 'Eviction' : 'Notice'}
                      </span>
                      <span className="date">
                        {new Date(note.created_at).toLocaleString()}
                      </span>
                      {note.status && (
                        <span
                          className="status-badge"
                          style={{ backgroundColor: getStatusColor(note.status) }}
                        >
                          {note.status.replace('_', ' ').toUpperCase()}
                        </span>
                      )}
                    </div>
                    <h4>{note.title}</h4>
                    {note.property_title && (
                      <p className="property">{note.property_title}</p>
                    )}
                    <p className="description">{note.message}</p>
                    {note.appeal_message && (
                      <p className="description"><strong>Appeal message:</strong> {note.appeal_message}</p>
                    )}
                  </div>
                  {note.type === 'eviction' && note.status === 'issued' && (
                    <div className="notification-actions">
                      <textarea
                        rows="2"
                        placeholder="Appeal message to homeowner"
                        value={appealMessages[note.notice_id] || ''}
                        onChange={(e) =>
                          setAppealMessages((prev) => ({
                            ...prev,
                            [note.notice_id]: e.target.value,
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleAppeal(note.notice_id)}
                      >
                        Appeal
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="no-data">No notifications yet</p>
          )}
        </div>
      )}
    </div>
  );
};

export default TenantDashboard;
