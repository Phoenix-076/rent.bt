import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';

// Mock Auth as homeowner
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { role: 'houseowner' } }),
}));
// Mock Toast
jest.mock('../context/ToastContext', () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));

const mocks = {
  getOwnerProperties: jest.fn(),
  getActiveTenants: jest.fn(),
  getPropertyApplications: jest.fn(),
  evictTenantRental: jest.fn(),
  getOwnerNotifications: jest.fn(),
  sendGeneralNotification: jest.fn(),
  respondEviction: jest.fn(),
};

jest.mock('../services/api', () => ({
  getOwnerProperties: (...args) => mocks.getOwnerProperties(...args),
  getActiveTenants: (...args) => mocks.getActiveTenants(...args),
  getPropertyApplications: (...args) => mocks.getPropertyApplications(...args),
  evictTenantRental: (...args) => mocks.evictTenantRental(...args),
  getOwnerNotifications: (...args) => mocks.getOwnerNotifications(...args),
  sendGeneralNotification: (...args) => mocks.sendGeneralNotification(...args),
  respondEviction: (...args) => mocks.respondEviction(...args),
}));

import OwnerDashboard from './OwnerDashboard';

describe('OwnerDashboard notifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocks.getOwnerProperties.mockResolvedValue([]);
    mocks.getActiveTenants.mockResolvedValue([]);
    mocks.getPropertyApplications.mockResolvedValue([]);
    mocks.getOwnerNotifications.mockResolvedValue([
      {
        id: 'issue-1',
        type: 'issue',
        title: 'Leak',
        message: 'Fix leak',
        property_title: 'Home',
        tenant_name: 'Alice',
        priority: 'high',
        created_at: new Date().toISOString(),
      },
      {
        id: 'eviction-2',
        type: 'eviction',
        title: 'Eviction Appeal',
        message: 'Notice',
        property_title: 'Home',
        tenant_name: 'Bob',
        status: 'appeal_requested',
        appeal_message: 'Please',
        created_at: new Date().toISOString(),
      },
    ]);
    mocks.respondEviction.mockResolvedValue({ message: 'accepted' });
    mocks.sendGeneralNotification.mockResolvedValue({ message: 'sent' });
  });

  it('renders notifications and allows appeal decision', async () => {
    render(<OwnerDashboard />);

    // open notifications tab
    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));

    await screen.findByText(/Eviction Appeal/i);
    fireEvent.click(screen.getByRole('button', { name: /Accept appeal/i }));

    await waitFor(() => expect(mocks.respondEviction).toHaveBeenCalledWith('2', 'accept'));
  });

  it('sends general notification', async () => {
    render(<OwnerDashboard />);
    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));
    await screen.findByText(/Issue/i);

    fireEvent.change(screen.getByPlaceholderText(/Message to send/i), { target: { value: 'Hello' } });
    fireEvent.click(screen.getByRole('button', { name: /Send to all tenants/i }));

    await waitFor(() => expect(mocks.sendGeneralNotification).toHaveBeenCalled());
  });
});
