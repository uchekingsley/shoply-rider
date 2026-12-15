jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  launchCameraAsync: jest.fn().mockResolvedValue({ canceled: true }),
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: true }),
}));

import { riderApi } from '../services/api';
import { normalizeImageMimeType, uploadImageToSupabase } from '../services/mediaUpload';

describe('Phase 4: Supabase Storage signed upload & MIME helpers', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('normalizes supported image MIME types safely', () => {
    expect(normalizeImageMimeType('image/png')).toBe('image/png');
    expect(normalizeImageMimeType('IMAGE/WEBP')).toBe('image/webp');
    expect(normalizeImageMimeType('image/jpg')).toBe('image/jpeg');
    expect(normalizeImageMimeType(undefined)).toBe('image/jpeg');
  });

  it('signs and PUTs image blob to Supabase Storage signed URL', async () => {
    const signSpy = jest.spyOn(riderApi, 'signUpload').mockResolvedValue({
      bucket: 'rider-kyc',
      path: 'usr-1/nin-abc.jpg',
      uploadUrl: 'https://demo.supabase.co/storage/v1/object/upload/sign/rider-kyc/usr-1/nin-abc.jpg?token=t1',
      token: 't1',
      contentType: 'image/jpeg',
    });

    const mockBlob = { size: 128 } as Blob;
    globalThis.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: true, blob: async () => mockBlob } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200 } as Response);

    const storedPath = await uploadImageToSupabase({
      authToken: 'jwt-1',
      purpose: 'kyc',
      docType: 'nin',
      uri: 'file:///tmp/nin.jpg',
      contentType: 'image/jpeg',
    });

    expect(signSpy).toHaveBeenCalledWith('jwt-1', {
      purpose: 'kyc',
      docType: 'nin',
      contentType: 'image/jpeg',
    });
    expect(storedPath).toBe('usr-1/nin-abc.jpg');
  });
});

