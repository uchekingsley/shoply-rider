import { formatNaira, riderApi, setUnauthorizedHandler } from '../services/api';

describe('riderApi & formatNaira', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    setUnauthorizedHandler(null);
    jest.restoreAllMocks();
  });

  it('formats Naira amounts consistently', () => {
    expect(formatNaira(0)).toBe('₦0');
    expect(formatNaira(1500)).toBe('₦1,500');
    expect(formatNaira(125000)).toBe('₦125,000');
  });

  it('rejects non-rider login accounts', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        accessToken: 'jwt-cust',
        user: { id: 'u1', fullName: 'Ada', role: 'customer' },
      }),
    } as Response);

    await expect(riderApi.login('ada@shoply.ng', 'secret123')).rejects.toThrow(
      'This account is not registered as a Shoply Rider.'
    );
  });

  it('triggers unauthorized handler on 401 when authenticated', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Token expired' }),
    } as Response);

    await expect(riderApi.getMe('expired-token')).rejects.toThrow('Token expired');
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});

