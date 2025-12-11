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

jest.mock('../services/api', () => ({
  getAllProperties: jest.fn(),
}));
import { getAllProperties } from '../services/api';
import PropertyBrowser from './PropertyBrowser';

describe('PropertyBrowser', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getAllProperties.mockResolvedValue([
      {
        id: 1,
        title: 'Home',
        address: '123',
        rent_price: 1000,
        property_type: 'house',
        number_of_rooms: 2,
        number_of_bathrooms: 1,
        area_sqft: 800,
        owner_name: 'Owner',
      },
    ]);
  });

  it('loads and renders properties', async () => {
    render(<PropertyBrowser />);
    await screen.findByText('Home');
    expect(getAllProperties).toHaveBeenCalled();
  });

  it('applies filters and reloads', async () => {
    render(<PropertyBrowser />);
    await screen.findByText('Home');
    fireEvent.change(screen.getByPlaceholderText(/Enter city/i), { target: { value: 'City' } });
    fireEvent.click(screen.getByRole('button', { name: /Search/i }));
    await waitFor(() => expect(getAllProperties).toHaveBeenCalledTimes(2));
  });
});
