import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';

// Mock react-router hooks
jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ id: '1' }),
    useNavigate: () => jest.fn(),
  };
});

// Mock Auth context to swap roles per test
const mockUseAuth = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock Toast context
jest.mock('../context/ToastContext', () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));

// Mock API layer
const mockUpdateIssueStatus = jest.fn();
jest.mock('../services/api', () => {
  const original = jest.requireActual('../services/api');
  return {
    ...original,
    getIssueDetail: jest.fn(),
    getIssueComments: jest.fn(),
    updateIssueStatus: (...args) => mockUpdateIssueStatus(...args),
    addIssueComment: jest.fn(),
  };
});

import IssueDetail from './IssueDetail';
import { getIssueDetail, getIssueComments } from '../services/api';

describe('IssueDetail status controls', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getIssueDetail.mockResolvedValue({
      id: 1,
      title: 'Leaky faucet',
      property_title: 'Unit 1A',
      address: '123 Main',
      tenant_name: 'Alice',
      tenant_email: 'a@test.com',
      description: 'Fix this',
      status: 'open',
      priority: 'high',
    });
    getIssueComments.mockResolvedValue([]);
  });

  it('hides status update for tenants', async () => {
    mockUseAuth.mockReturnValue({ user: { role: 'tenant' } });
    render(<IssueDetail />);

    await screen.findByText('Leaky faucet');

    expect(screen.queryByText(/Update Status/i)).not.toBeInTheDocument();
  });

  it('allows homeowners to update status', async () => {
    mockUseAuth.mockReturnValue({ user: { role: 'houseowner' } });
    render(<IssueDetail />);

    await screen.findByText('Leaky faucet');

    const resolvedButton = screen.getByRole('button', { name: /resolved/i });
    fireEvent.click(resolvedButton);

    await waitFor(() => expect(mockUpdateIssueStatus).toHaveBeenCalledWith('1', 'resolved'));
  });
});
