import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// Mock navigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock auth context
const mockAuthLogin = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: mockAuthLogin }),
}));

// Mock API
jest.mock('../services/api', () => ({
  login: jest.fn(),
}));
import { login as loginApi } from '../services/api';
import Login from './Login';

describe('Login page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('logs in and redirects by role', async () => {
    loginApi.mockResolvedValue({
      user: { id: 1, role: 'houseowner' },
      token: 'abc',
    });

    render(<Login />);

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'a@test.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: /Login/i }));

    await waitFor(() => expect(mockAuthLogin).toHaveBeenCalledWith({ id: 1, role: 'houseowner' }, 'abc'));
    expect(mockNavigate).toHaveBeenCalledWith('/owner-dashboard');
  });

  it('shows error on failed login', async () => {
    loginApi.mockRejectedValue(new Error('Bad creds'));
    render(<Login />);

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'bad@test.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: /Login/i }));

    await screen.findByText(/Bad creds/i);
  });
});
