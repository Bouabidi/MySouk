import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api, getStoredToken, setStoredToken } from '../api/client';

function jsonResponse(body: unknown, status = 200, contentType = 'application/json') {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'content-type': contentType },
  });
}

describe('api client', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses relative paths and always sends credentials: include', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: 'ok' }));
    await api.health();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/health');
    expect(init.credentials).toBe('include');
    expect(init.headers['Content-Type']).toBe('application/json');
  });

  it('sends a Bearer token only when one is stored', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ status: 'ok' }));
    await api.health();
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();

    setStoredToken('test-token');
    await api.health();
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer test-token');
  });

  it('serialises JSON bodies and methods for POST requests', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    await api.login({ email: 'a@example.test', password: 'pw-for-test' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/auth/login');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ email: 'a@example.test', password: 'pw-for-test' });
  });

  it('encodes path parameters and query strings', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ products: [], total: 0 }));
    await api.getProduct('a/b c');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/products/a%2Fb%20c');
    await api.getProducts({ q: 'x y' });
    expect(fetchMock.mock.calls[1][0]).toBe('/api/products?q=x+y');
  });

  it('parses successful JSON responses', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ status: 'ok', products: 3, users: 1 }));
    await expect(api.health()).resolves.toEqual({ status: 'ok', products: 3, users: 1 });
  });

  it('resolves null for successful non-JSON responses', async () => {
    fetchMock.mockResolvedValue(jsonResponse('plain', 200, 'text/plain'));
    await expect(api.health()).resolves.toBeNull();
  });

  it('throws ApiError using a string message and the HTTP status', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: 'Invalid credentials' }, 401));
    const err = await api.me().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toBe('Invalid credentials');
    expect(err.status).toBe(401);
  });

  it('joins array messages, falls back to error, then to a generic message', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: ['a is required', 'b is invalid'] }, 400));
    await expect(api.me()).rejects.toMatchObject({ message: 'a is required, b is invalid', status: 400 });

    fetchMock.mockResolvedValueOnce(jsonResponse({ error: 'Bad Request' }, 400));
    await expect(api.me()).rejects.toMatchObject({ message: 'Bad Request' });

    fetchMock.mockResolvedValueOnce(jsonResponse('oops', 500, 'text/html'));
    await expect(api.me()).rejects.toMatchObject({ message: 'Request failed (500)', status: 500 });
  });

  it('propagates network failures unchanged', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(api.health()).rejects.toThrow('Failed to fetch');
  });

  it('rejects when a JSON content type carries a malformed body', async () => {
    fetchMock.mockResolvedValue(jsonResponse('{not json', 200));
    await expect(api.health()).rejects.toBeInstanceOf(SyntaxError);
  });

  it('logout only issues the POST request and does not clear the stored token', async () => {
    setStoredToken('keep-me');
    fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
    await api.logout();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/logout');
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(getStoredToken()).toBe('keep-me');
  });
});

describe('token storage helpers', () => {
  it('stores, reads and removes the token', () => {
    expect(getStoredToken()).toBeNull();
    setStoredToken('abc');
    expect(getStoredToken()).toBe('abc');
    expect(localStorage.getItem('mysouk_jwt')).toBe('abc');
    setStoredToken(null);
    expect(getStoredToken()).toBeNull();
  });

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    expect(getStoredToken()).toBeNull();
    expect(() => setStoredToken('x')).not.toThrow();
  });
});
