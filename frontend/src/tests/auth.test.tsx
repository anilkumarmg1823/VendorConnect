import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { store } from '@/store';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterCustomerPage } from '@/pages/auth/RegisterCustomerPage';
import { api } from '@/services/api';

vi.mock('@/services/api', () => ({
  api: {
    post: vi.fn(),
    get: vi.fn(),
    patch: vi.fn(),
  },
  getErrorMessage: (e: { friendlyMessage?: string; message?: string }) =>
    e?.friendlyMessage || e?.message || 'Error',
}));

describe('Auth Forms & Validation Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fills demo credentials when clicking quick demo button on LoginPage and toggles password visibility', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </Provider>
    );

    const emailInput = screen.getByLabelText(/Email Address/i) as HTMLInputElement;
    const passInput = screen.getByLabelText('Password') as HTMLInputElement;

    expect(passInput.type).toBe('password');
    fireEvent.click(screen.getByLabelText(/Toggle password visibility/i));
    expect(passInput.type).toBe('text');

    fireEvent.click(screen.getByText('Vendor Demo'));
    expect(emailInput.value).toBe('vendor1@vendorconnect.local');
    expect(passInput.value).toBe('Vendor@12345');
  });

  it('shows validation errors on empty/invalid RegisterCustomerPage submission', async () => {
    const user = userEvent.setup();
    render(
      <Provider store={store}>
        <MemoryRouter>
          <RegisterCustomerPage />
        </MemoryRouter>
      </Provider>
    );

    await user.click(screen.getByRole('button', { name: /Create Customer Account/i }));

    await waitFor(() => {
      expect(screen.getByText(/Full name is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Valid email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
    });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('displays server error when customer registration fails with duplicate email', async () => {
    (api.post as ReturnType<typeof vi.fn>).mockRejectedValue({
      friendlyMessage: 'An account with this email already exists',
    });

    const user = userEvent.setup();
    render(
      <Provider store={store}>
        <MemoryRouter>
          <RegisterCustomerPage />
        </MemoryRouter>
      </Provider>
    );

    await user.type(screen.getByLabelText(/Full Name/i), 'Test Shopper');
    await user.type(screen.getByLabelText(/^Email$/i), 'customer1@vendorconnect.local');
    await user.type(screen.getByLabelText(/Password/i), 'Password@123');
    await user.click(screen.getByRole('button', { name: /Create Customer Account/i }));

    await waitFor(() => {
      expect(screen.getByText(/An account with this email already exists/i)).toBeInTheDocument();
    });
  });
});
