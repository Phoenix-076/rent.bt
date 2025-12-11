const API_BASE_URL = 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('token');

const apiCall = async (endpoint, method = 'GET', data = null) => {
  const headers = {
    'Content-Type': 'application/json',
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = {
    method,
    headers,
  };

  if (data) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

  if (!response.ok) {
    let errorMsg = 'An error occurred';
    try {
      const error = await response.json();
      errorMsg = error.error || errorMsg;
    } catch (e) {
      errorMsg = `HTTP ${response.status}: ${response.statusText}`;
    }
    throw new Error(errorMsg);
  }

  return await response.json();
};

// Auth APIs
export const register = (userData) => apiCall('/auth/register', 'POST', userData);
export const login = (credentials) => apiCall('/auth/login', 'POST', credentials);
export const getProfile = () => apiCall('/auth/profile');
export const updateProfile = (profileData) => apiCall('/auth/profile', 'PUT', profileData);

// Property APIs
export const createProperty = (propertyData) => apiCall('/properties', 'POST', propertyData);
export const getOwnerProperties = () => apiCall('/properties/owner/my-properties');
export const getAllProperties = (filters) => {
  const params = new URLSearchParams(filters).toString();
  return apiCall(`/properties?${params}`);
};
export const getPropertyById = (id) => apiCall(`/properties/${id}`);
export const updateProperty = (id, propertyData) => apiCall(`/properties/${id}`, 'PUT', propertyData);
export const deleteProperty = (id) => apiCall(`/properties/${id}`, 'DELETE');

// Tenant APIs
export const applyForProperty = (propertyId) => apiCall('/tenants/apply', 'POST', { property_id: propertyId });
export const getMyApplications = () => apiCall('/tenants/my-applications');
export const getMyRentals = () => apiCall('/tenants/my-rentals');
export const getPropertyApplications = (propertyId) => apiCall(`/tenants/applications/${propertyId}`);
export const updateApplicationStatus = (appId, status) => apiCall(`/tenants/applications/${appId}/status`, 'PUT', { status });
export const getActiveTenants = () => apiCall('/tenants/active-tenants');
export const evictTenantRental = (rentalId) => apiCall(`/tenants/rentals/${rentalId}/evict`, 'PUT');
export const sendMoveOutNotice = (rentalId) => apiCall(`/tenants/rentals/${rentalId}/leave`, 'PUT');
export const getMyEvictions = () => apiCall('/tenants/evictions');
export const appealEviction = (noticeId, message) => apiCall(`/tenants/evictions/${noticeId}/appeal`, 'PUT', { message });
export const respondEviction = (noticeId, decision) => apiCall(`/tenants/evictions/${noticeId}/respond`, 'PUT', { decision });

// Issue APIs
export const createIssue = (issueData) => apiCall('/issues', 'POST', issueData);
export const getMyIssues = () => apiCall('/issues/my-issues');
export const getIssueDetail = (issueId) => apiCall(`/issues/${issueId}`);
export const getPropertyIssues = (propertyId) => apiCall(`/issues/property/${propertyId}`);
export const updateIssueStatus = (issueId, status) => apiCall(`/issues/${issueId}/status`, 'PUT', { status });
export const addIssueComment = (issueId, comment) => apiCall(`/issues/${issueId}/comments`, 'POST', { comment });
export const getIssueComments = (issueId) => apiCall(`/issues/${issueId}/comments`);

// Notification APIs
export const sendGeneralNotification = (data) => apiCall('/notifications/general', 'POST', data);
export const getTenantNotifications = () => apiCall('/notifications/tenant');
export const getOwnerNotifications = () => apiCall('/notifications/owner');
