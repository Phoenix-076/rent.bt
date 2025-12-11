import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';

jest.mock('../context/ToastContext', () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));

const mocks = {
  getMyApplications: jest.fn(),
  getMyRentals: jest.fn(),
  getMyIssues: jest.fn(),
  getTenantNotifications: jest.fn(),
  appealEviction: jest.fn(),
};

jest.mock('../services/api', () => ({
  getMyApplications: (...args) => mocks.getMyApplications(...args),
  getMyRentals: (...args) => mocks.getMyRentals(...args),
  getMyIssues: (...args) => mocks.getMyIssues(...args),
  getTenantNotifications: (...args) => mocks.getTenantNotifications(...args),
  appealEviction: (...args) => mocks.appealEviction(...args),
}));

import TenantDashboard from './TenantDashboard';

describe('TenantDashboard notifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocks.getMyApplications.mockResolvedValue([]);
    mocks.getMyRentals.mockResolvedValue([]);
    mocks.getMyIssues.mockResolvedValue([]);
    mocks.getTenantNotifications.mockResolvedValue([
      {
        id: 'eviction-1',
        type: 'eviction',
        title: 'Eviction Notice',
        message: 'Notice',
        status: 'issued',
        property_title: 'Home',
        notice_id: 1,
        created_at: new Date().toISOString(),
      },
    ]);
    mocks.appealEviction.mockResolvedValue({ message: 'submitted' });
  });

  it('submits appeal with message', async () => {
    render(<TenantDashboard />);

    fireEvent.click(screen.getByRole('button', { name: /Notifications/i }));
    await screen.findByText(/Eviction Notice/i);

    const textarea = screen.getByPlaceholderText(/Appeal message/i);
    fireEvent.change(textarea, { target: { value: 'Please reconsider' } });
    fireEvent.click(screen.getByRole('button', { name: /Appeal/i }));

    await waitFor(() => expect(mocks.appealEviction).toHaveBeenCalledWith(1, 'Please reconsider'));
  });
});
