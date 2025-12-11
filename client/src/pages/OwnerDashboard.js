import React, { useEffect, useState } from 'react';
import { getOwnerProperties, deleteProperty, getActiveTenants, getPropertyApplications, evictTenantRental, getOwnerNotifications, sendGeneralNotification, respondEviction } from '../services/api';
import { useToast } from '../context/ToastContext';
import './OwnerDashboard.css';

const OwnerDashboard = () => {
  const [properties, setProperties] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [applications, setApplications] = useState([]);
  const [applicationsError, setApplicationsError] = useState('');
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsError, setNotificationsError] = useState('');
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationForm, setNotificationForm] = useState({ title: '', message: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('properties');
  const [selectedAppProperty, setSelectedAppProperty] = useState('');
  const [selectedTenantProperty, setSelectedTenantProperty] = useState('all');
  const { showToast } = useToast();
  const [openMenuId, setOpenMenuId] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [propsData, tenantsData] = await Promise.all([
        getOwnerProperties(),
        getActiveTenants(),
      ]);
      setProperties(propsData);
      setTenants(tenantsData);
      if (propsData.length > 0) {
        setSelectedAppProperty(propsData[0].id.toString());
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    setLoadingNotifications(true);
    setNotificationsError('');
    try {
      const data = await getOwnerNotifications();
      setNotifications(data);
    } catch (err) {
      setNotificationsError(err.message);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const getIssueStatusColor = (status) => {
    const colors = {
      open: '#e74c3c',
      in_progress: '#f39c12',
      resolved: '#27ae60',
      closed: '#7f8c8d',
      issued: '#e74c3c',
      appeal_requested: '#111827',
      appeal_accepted: '#22c55e',
      appeal_rejected: '#e74c3c',
    };
    return colors[status] || '#1f2937';
  };

  useEffect(() => {
    const loadApps = async () => {
      if (!selectedAppProperty) {
        setApplications([]);
        return;
      }
      setLoadingApplications(true);
      setApplicationsError('');
      try {
        const data = await getPropertyApplications(selectedAppProperty);
        setApplications(data);
      } catch (err) {
        setApplicationsError(err.message);
      } finally {
        setLoadingApplications(false);
      }
    };
    loadApps();
  }, [selectedAppProperty]);

  useEffect(() => {
    if (activeTab === 'notifications') {
      loadNotifications();
    }
  }, [activeTab]);

  const handleDelete = async (propertyId) => {
    if (!window.confirm('Are you sure you want to delete this property?')) return;
    try {
      await deleteProperty(propertyId);
      setProperties(properties.filter(p => p.id !== propertyId));
      showToast('Property deleted', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to delete property', 'error');
    }
  };

  const handleEvict = async (rentalId) => {
    if (!rentalId) {
      showToast('No rental id found for this tenant.', 'error');
      return;
    }
    if (!window.confirm('Send eviction notice and close this rental?')) return;
    try {
      await evictTenantRental(rentalId);
      showToast('Eviction notice sent', 'success');
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to evict tenant', 'error');
    }
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    if (!notificationForm.message.trim()) {
      showToast('Message is required', 'error');
      return;
    }
    try {
      await sendGeneralNotification({
        title: notificationForm.title.trim(),
        message: notificationForm.message.trim(),
      });
      showToast('Notification sent to tenants', 'success');
      setNotificationForm({ title: '', message: '' });
      loadNotifications();
    } catch (err) {
      showToast(err.message || 'Failed to send notification', 'error');
    }
  };

  const handleEvictionDecision = async (noticeId, decision) => {
    try {
      await respondEviction(noticeId, decision);
      showToast(`Appeal ${decision === 'accept' ? 'accepted' : 'rejected'}`, 'success');
      loadNotifications();
    } catch (err) {
      showToast(err.message || 'Failed to update appeal', 'error');
    }
  };

  const toggleMenu = (propertyId) => {
    setOpenMenuId((prev) => (prev === propertyId ? null : propertyId));
  };

  useEffect(() => {
    const close = () => setOpenMenuId(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  return (
    <div className="owner-dashboard">
      <h2>Owner Dashboard</h2>

      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'properties' ? 'active' : ''}`}
          onClick={() => setActiveTab('properties')}
        >
          My Properties
        </button>
        <button
          className={`tab-btn ${activeTab === 'applications' ? 'active' : ''}`}
          onClick={() => setActiveTab('applications')}
        >
          Applications
        </button>
        <button
          className={`tab-btn ${activeTab === 'tenants' ? 'active' : ''}`}
          onClick={() => setActiveTab('tenants')}
        >
          Active Tenants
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

      {activeTab === 'properties' && (
        <div className="properties-section">
          <div className="section-header">
            <h3>My Properties ({properties.length})</h3>
            <a href="/add-property" className="btn btn-primary">+ Add Property</a>
          </div>

          {properties.length > 0 ? (
            <div className="properties-list">
              {properties.map((property) => {
                const hasActiveTenant = tenants.some((t) => t.property_id === property.id);
                const booked = !property.is_available || hasActiveTenant;
                return (
                  <div
                    key={property.id}
                    className="property-item"
                    onClick={(e) => e.stopPropagation()}
                  >
                  <div className="property-header">
                    <div>
                      <h4>{property.title}</h4>
                      <p className="property-type">{property.property_type}</p>
                    </div>
                    <div className="property-actions">
                      <button
                        type="button"
                        className="btn more-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMenu(property.id);
                        }}
                      >
                        ...
                      </button>
                      {openMenuId === property.id && (
                        <div className="actions-menu" onClick={(e) => e.stopPropagation()}>
                          <a href={`/edit-property/${property.id}`}>Edit</a>
                          <a href={`/property-applications/${property.id}`}>Applications</a>
                          <button type="button" onClick={() => handleDelete(property.id)}>Delete</button>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="address">{property.address}, {property.city}</p>
                  <div className="property-meta">
                    <span className="pill rent-pill">
                      BTN {Number(property.rent_price || 0).toLocaleString()}/month
                    </span>
                    <span className={`status ${booked ? 'booked' : 'available'}`}>
                      {booked ? 'Booked' : 'Available'}
                    </span>
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <p className="no-data">No properties yet. <a href="/add-property">Add your first property</a></p>
          )}
        </div>
      )}

      {activeTab === 'tenants' && (
        <div className="tenants-section">
          <div className="section-header">
            <h3>Active Tenants ({tenants.length})</h3>
            {tenants.length > 0 && (
              <select
                value={selectedTenantProperty}
                onChange={(e) => setSelectedTenantProperty(e.target.value)}
                className="tenant-filter"
              >
                <option value="all">All properties</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {tenants.length > 0 ? (
            <div className="tenants-list">
              {tenants
                .filter((tenant) =>
                  selectedTenantProperty === 'all'
                    ? true
                    : String(tenant.property_id) === String(selectedTenantProperty)
                )
                .map((tenant) => (
                <div key={tenant.id} className="tenant-item">
                  <div className="tenant-info">
                    <h4>{tenant.name}</h4>
                    <p>Email: {tenant.email}</p>
                    <p>Phone: {tenant.phone}</p>
                    <p><strong>Property:</strong> {tenant.property_title}</p>
                    <p><strong>Address:</strong> {tenant.address}</p>
                    <p><strong>Move-in:</strong> {new Date(tenant.move_in_date).toLocaleDateString()}</p>
                  </div>
                  <div className="tenant-actions">
                    <button
                      type="button"
                      className="btn btn-delete"
                      onClick={() => handleEvict(tenant.rental_id)}
                      disabled={!tenant.rental_id}
                    >
                      Evict
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="no-data">No active tenants</p>
          )}
        </div>
      )}

      {activeTab === 'applications' && (
        <div className="applications-section">
          <div className="section-header">
            <h3>Applications</h3>
            {properties.length > 0 && (
              <select
                value={selectedAppProperty}
                onChange={(e) => setSelectedAppProperty(e.target.value)}
                className="tenant-filter"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {loadingApplications && <p className="loading">Loading applications...</p>}
          {applicationsError && <p className="error">{applicationsError}</p>}

          {!loadingApplications && applications.length === 0 && (
            <p className="no-data">No applications for this property</p>
          )}

          {applications.length > 0 && (
            <div className="applications-list">
              {applications.map((app) => (
                <div key={app.id} className="application-card">
                  <div>
                    <h4>{app.name}</h4>
                    <p className="address">{app.email} | {app.phone}</p>
                    <p className="date">Applied: {new Date(app.application_date).toLocaleDateString()}</p>
                  </div>
                  <span className={`status ${app.status === 'pending' ? 'available' : app.status === 'approved' ? 'booked' : 'unavailable'}`}>
                    {app.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="notifications-section">
          <div className="section-header">
            <h3>Notifications ({notifications.length})</h3>
          </div>

          <form className="notify-form" onSubmit={handleSendNotification}>
            <div className="form-row">
              <input
                type="text"
                placeholder="Title (optional)"
                value={notificationForm.title}
                onChange={(e) => setNotificationForm({ ...notificationForm, title: e.target.value })}
              />
            </div>
            <div className="form-row">
              <textarea
                rows="3"
                placeholder="Message to send to all active tenants"
                value={notificationForm.message}
                onChange={(e) => setNotificationForm({ ...notificationForm, message: e.target.value })}
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Send to all tenants</button>
            </div>
          </form>

          {loadingNotifications && <p className="loading">Loading notifications...</p>}
          {notificationsError && <p className="error">{notificationsError}</p>}

          {!loadingNotifications && notifications.length === 0 && (
            <p className="no-data">No notifications yet</p>
          )}

          {notifications.length > 0 && (
            <div className="notification-list">
              {notifications.map((note) => (
                <div key={note.id} className={`notification-card ${note.type}`}>
                  <div className="notification-content">
                    <div className="notification-meta">
                      <span className={`type-badge ${note.type}`}>
                        {note.type === 'issue'
                          ? 'Issue'
                          : note.type === 'move_out'
                          ? 'Move-out'
                          : 'Notice'}
                      </span>
                      <span className="date">{new Date(note.created_at).toLocaleString()}</span>
                      {note.status && (
                        <span
                          className="status-badge"
                          style={{ backgroundColor: getIssueStatusColor(note.status) }}
                        >
                          {note.status.toUpperCase().replace('_', ' ')}
                        </span>
                      )}
                    </div>
                    <h4>{note.title}</h4>
                    {note.property_title && (
                      <p className="property">{note.property_title}</p>
                    )}
                    <p className="description">{note.message}</p>
                    {note.tenant_name && <p className="tenant-label">Tenant: {note.tenant_name}</p>}
                    {note.appeal_message && (
                      <p className="description"><strong>Appeal message:</strong> {note.appeal_message}</p>
                    )}
                    {note.type === 'issue' && note.issue_id && (
                      <div className="tags-row">
                        <a href={`/issue/${note.issue_id}`} className="btn btn-issues">Open Issue</a>
                      </div>
                    )}
                    {note.type === 'issue' && note.priority && (
                      <div className="tags-row">
                        <span className="priority-badge">
                          Priority: {note.priority.toUpperCase()}
                        </span>
                      </div>
                    )}
                    {note.type === 'move_out' && note.move_out_date && (
                      <p className="date">
                        Planned move-out: {new Date(note.move_out_date).toLocaleDateString()}
                      </p>
                    )}
                    {note.type === 'eviction' && note.status === 'appeal_requested' && (
                      <div className="tags-row">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleEvictionDecision(note.id.replace('eviction-', ''), 'accept')}
                        >
                          Accept appeal
                        </button>
                        <button
                          type="button"
                          className="btn btn-delete"
                          onClick={() => handleEvictionDecision(note.id.replace('eviction-', ''), 'reject')}
                        >
                          Reject appeal
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OwnerDashboard;
