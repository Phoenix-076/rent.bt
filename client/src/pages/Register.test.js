import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => {
  const actual = jest.requireActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const mockAuthLogin = jest.fn();
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: mockAuthLogin }),
}));

jest.mock('../services/api', () => ({
  register: jest.fn(),
}));
import { register as registerApi } from '../services/api';
import Register from './Register';

describe('Register page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers and logs in user', async () => {
    registerApi.mockResolvedValue({
      user: { id: 2, role: 'tenant' },
      token: 'def',
    });
    render(<Register />);

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'User' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'u@test.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'secret' } });
    fireEvent.change(screen.getByLabelText(/Register As/i), { target: { value: 'tenant' } });
    fireEvent.click(screen.getByRole('button', { name: /Register/i }));

    await waitFor(() => expect(mockAuthLogin).toHaveBeenCalledWith({ id: 2, role: 'tenant' }, 'def'));
    expect(mockNavigate).toHaveBeenCalledWith('/tenant-dashboard');
  });

  it('shows API error', async () => {
    registerApi.mockRejectedValue(new Error('Email exists'));
    render(<Register />);

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'User' } });
    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'u@test.com' } });
    fireEvent.change(screen.getByLabelText(/Password/i), { target: { value: 'secret' } });
    fireEvent.change(screen.getByLabelText(/Register As/i), { target: { value: 'tenant' } });
    fireEvent.click(screen.getByRole('button', { name: /Register/i }));

    await screen.findByText(/Email exists/i);
  });
});
