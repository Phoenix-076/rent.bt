import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import Login from './pages/Login';
import Register from './pages/Register';
import PropertyBrowser from './pages/PropertyBrowser';
import PropertyDetail from './pages/PropertyDetail';
import PropertyApplications from './pages/PropertyApplications';
import PropertyIssues from './pages/PropertyIssues';
import IssueDetail from './pages/IssueDetail';
import ReportIssue from './pages/ReportIssue';
import OwnerDashboard from './pages/OwnerDashboard';
import TenantDashboard from './pages/TenantDashboard';
import HomePage from './pages/HomePage';
import AddProperty from './pages/AddProperty';
import EditProperty from './pages/EditProperty';
import './App.css';

const ProtectedRoute = ({ children, requiredRole }) => {
  const { user, token, initialized } = useAuth();

  if (!initialized) {
    return <div className="loading-container"><p>Loading...</p></div>;
  }

  if (!token) {
    return <Navigate to="/login" />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" />;
  }

  return children;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/browse-properties" element={<PropertyBrowser />} />
      <Route path="/property/:id" element={<PropertyDetail />} />
      <Route
        path="/add-property"
        element={
          <ProtectedRoute requiredRole="houseowner">
            <AddProperty />
          </ProtectedRoute>
        }
      />
      <Route
        path="/edit-property/:id"
        element={
          <ProtectedRoute requiredRole="houseowner">
            <EditProperty />
          </ProtectedRoute>
        }
      />
      <Route
        path="/property-applications/:propertyId"
        element={
          <ProtectedRoute requiredRole="houseowner">
            <PropertyApplications />
          </ProtectedRoute>
        }
      />
      <Route
        path="/report-issue"
        element={
          <ProtectedRoute requiredRole="tenant">
            <ReportIssue />
          </ProtectedRoute>
        }
      />
      <Route
        path="/issue/:id"
        element={
          <ProtectedRoute>
            <IssueDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/property-issues/:propertyId"
        element={
          <ProtectedRoute requiredRole="houseowner">
            <PropertyIssues />
          </ProtectedRoute>
        }
      />
      <Route
        path="/owner-dashboard"
        element={
          <ProtectedRoute requiredRole="houseowner">
            <OwnerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/tenant-dashboard"
        element={
          <ProtectedRoute requiredRole="tenant">
            <TenantDashboard />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Router>
          <Navbar />
          <AppRoutes />
          <Toast />
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
