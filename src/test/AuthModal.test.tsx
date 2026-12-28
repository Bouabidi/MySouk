import React, { useEffect } from 'react';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthResponse } from '../api/client';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  const api = Object.fromEntries(Object.keys(actual.api).map((k) => [k, vi.fn()]));
  return { ...actual, api };
});

import { ApiError, api, getStoredToken } from '../api/client';
import { AuthModal } from '../components/modals/AuthModal';
import { useStore } from '../store/StoreContext';
import { translations } from '../i18n/translations';
import { probeAttr, renderWithProviders, waitForStoreReady } from './test-utils';

const mocked = api as unknown as Record<keyof typeof api, ReturnType<typeof vi.fn>>;
const en = translations.en;

const user = { id: 'u1', name: 'Test User', email: 'test@example.test', role: 'CUSTOMER', createdAt: '2024-01-01' };
const authResponse: AuthResponse = { token: 'jwt-for-test', user, cart: [], wishlist: [], addresses: [] };

const OpenAuthModal: React.FC = () => {
  const { setAuthModalOpen } = useStore();
  useEffect(() => {
    setAuthModalOpen(true);
  }, [setAuthModalOpen]);
  return <AuthModal />;
};

async function renderOpenModal() {
  renderWithProviders(<OpenAuthModal />);
  await waitForStoreReady();
  await screen.findByRole('heading', { name: en.signInTitle });
}

const emailInput = () => screen.getByPlaceholderText('name@example.com');
const passwordInput = () => screen.getByPlaceholderText('••••••••');
const nameInput = () => screen.getByPlaceholderText('Layla Hassan');
const submitButton = (name: string) => screen.getByRole('button', { name });

function fillSignIn(email = 'test@example.test', password = 'pw-for-test') {
  fireEvent.change(emailInput(), { target: { value: email } });
  fireEvent.change(passwordInput(), { target: { value: password } });
}

beforeEach(() => {
  Object.values(mocked).forEach((fn) => fn.mockReset());
  mocked.getProducts.mockRejectedValue(new Error('offline'));
  mocked.me.mockRejectedValue(new ApiError('Unauthorized', 401));
  mocked.syncCart.mockResolvedValue({ cart: [] });
  mocked.getOrders.mockResolvedValue({ orders: [] });
});

describe('AuthModal rendering', () => {
  it('renders nothing while the modal is closed', async () => {
    renderWithProviders(<AuthModal />);
    await waitForStoreReady();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('renders the sign-in form by default without a name field', async () => {
    await renderOpenModal();
    expect(screen.getByRole('heading', { name: en.signInTitle })).toBeInTheDocument();
    expect(emailInput()).toHaveAttribute('type', 'email');
    expect(passwordInput()).toHaveAttribute('type', 'password');
    expect(screen.queryByPlaceholderText('Layla Hassan')).not.toBeInTheDocument();
    expect(submitButton(en.signIn)).toBeEnabled();
  });

  it('switches to the registration form and back', async () => {
    await renderOpenModal();
    fireEvent.click(submitButton(en.createAccount));
    expect(screen.getByRole('heading', { name: en.createAccountTitle })).toBeInTheDocument();
    expect(nameInput()).toBeInTheDocument();
    expect(screen.getByText(en.passwordMinHint)).toBeInTheDocument();

    fireEvent.click(submitButton(en.signIn));
    expect(screen.getByRole('heading', { name: en.signInTitle })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Layla Hassan')).not.toBeInTheDocument();
  });

  it('shows the OFFLINE badge when the API is unreachable', async () => {
    await renderOpenModal();
    expect(screen.getByText('OFFLINE')).toBeInTheDocument();
  });

  it('shows the JWT badge when the catalog API answered', async () => {
    mocked.getProducts.mockResolvedValue({ products: [{ id: 'p1' }], total: 1 });
    renderWithProviders(<OpenAuthModal />);
    expect(await screen.findByText('JWT')).toBeInTheDocument();
  });
});

describe('AuthModal validation attributes', () => {
  it('declares the native constraints the form relies on', async () => {
    await renderOpenModal();
    expect(emailInput()).toBeRequired();
    expect(passwordInput()).toBeRequired();
    expect(passwordInput()).toHaveAttribute('minlength', '6');
    fireEvent.click(submitButton(en.createAccount));
    expect(nameInput()).toBeRequired();
    expect(nameInput()).toHaveAttribute('minlength', '2');
  });

  it('does not submit when required fields are empty', async () => {
    await renderOpenModal();
    fireEvent.click(submitButton(en.signIn));
    expect(mocked.login).not.toHaveBeenCalled();
  });

  it('does not submit a malformed email address', async () => {
    await renderOpenModal();
    fillSignIn('not-an-email');
    fireEvent.click(submitButton(en.signIn));
    expect(mocked.login).not.toHaveBeenCalled();
  });

  it('does not submit registration without a name', async () => {
    await renderOpenModal();
    fireEvent.click(submitButton(en.createAccount));
    fillSignIn();
    fireEvent.click(submitButton(en.createAccount));
    expect(mocked.register).not.toHaveBeenCalled();
  });

  it('toggles password visibility', async () => {
    await renderOpenModal();
    fireEvent.click(screen.getByRole('button', { name: 'Toggle password visibility' }));
    expect(passwordInput()).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Toggle password visibility' }));
    expect(passwordInput()).toHaveAttribute('type', 'password');
  });
});

describe('AuthModal sign-in', () => {
  it('logs in through the mocked API, stores the token and closes the modal', async () => {
    mocked.login.mockResolvedValue(authResponse);
    await renderOpenModal();
    fillSignIn();
    fireEvent.click(submitButton(en.signIn));

    await waitFor(() => expect(screen.queryByRole('heading', { name: en.signInTitle })).not.toBeInTheDocument());
    expect(mocked.login).toHaveBeenCalledWith({ email: 'test@example.test', password: 'pw-for-test' });
    expect(getStoredToken()).toBe('jwt-for-test');
    expect(probeAttr('data-signed-in')).toBe('true');
  });

  it('displays the API error, keeps the modal open and re-enables the button', async () => {
    mocked.login.mockRejectedValue(new ApiError('Invalid credentials', 401));
    await renderOpenModal();
    fillSignIn('test@example.test', 'wrong-password');
    fireEvent.click(submitButton(en.signIn));

    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();
    expect(submitButton(en.signIn)).toBeEnabled();
    expect(passwordInput()).toHaveValue('wrong-password');
    expect(getStoredToken()).toBeNull();
    expect(probeAttr('data-signed-in')).toBe('false');
  });

  it('shows a loading state and ignores a second click while the request is pending', async () => {
    let resolveLogin!: (value: AuthResponse) => void;
    mocked.login.mockReturnValue(new Promise<AuthResponse>((resolve) => (resolveLogin = resolve)));
    await renderOpenModal();
    fillSignIn();
    fireEvent.click(submitButton(en.signIn));

    const pending = await screen.findByRole('button', { name: en.signingIn });
    expect(pending).toBeDisabled();
    fireEvent.click(pending);
    expect(mocked.login).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveLogin(authResponse);
    });
    await waitFor(() => expect(screen.queryByRole('heading', { name: en.signInTitle })).not.toBeInTheDocument());
    expect(mocked.login).toHaveBeenCalledTimes(1);
  });

  it('clears the error when switching mode', async () => {
    mocked.login.mockRejectedValue(new ApiError('Invalid credentials', 401));
    await renderOpenModal();
    fillSignIn();
    fireEvent.click(submitButton(en.signIn));
    await screen.findByText('Invalid credentials');
    fireEvent.click(submitButton(en.createAccount));
    expect(screen.queryByText('Invalid credentials')).not.toBeInTheDocument();
  });
});

describe('AuthModal registration', () => {
  it('registers with a trimmed name and closes the modal on success', async () => {
    mocked.register.mockResolvedValue(authResponse);
    await renderOpenModal();
    fireEvent.click(submitButton(en.createAccount));
    fireEvent.change(nameInput(), { target: { value: '  Test User  ' } });
    fillSignIn();
    fireEvent.click(submitButton(en.createAccount));

    await waitFor(() => expect(screen.queryByRole('heading')).not.toBeInTheDocument());
    expect(mocked.register).toHaveBeenCalledWith({
      name: 'Test User',
      email: 'test@example.test',
      password: 'pw-for-test',
    });
    expect(getStoredToken()).toBe('jwt-for-test');
  });

  it('displays registration errors from the API', async () => {
    mocked.register.mockRejectedValue(new ApiError('Email already registered', 409));
    await renderOpenModal();
    fireEvent.click(submitButton(en.createAccount));
    fireEvent.change(nameInput(), { target: { value: 'Test User' } });
    fillSignIn();
    fireEvent.click(submitButton(en.createAccount));
    expect(await screen.findByText('Email already registered')).toBeInTheDocument();
  });
});

describe('AuthModal closing', () => {
  it('closes with the close button', async () => {
    await renderOpenModal();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('heading', { name: en.signInTitle })).not.toBeInTheDocument();
    expect(probeAttr('data-auth-open')).toBe('false');
  });
});
