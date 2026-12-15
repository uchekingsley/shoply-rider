import * as ImagePicker from 'expo-image-picker';
import { riderApi } from './api';

export interface PickedImage {
  uri: string;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export function normalizeImageMimeType(
  raw?: string | null
): 'image/jpeg' | 'image/png' | 'image/webp' {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('png')) return 'image/png';
  if (lower.includes('webp')) return 'image/webp';
  return 'image/jpeg';
}

export async function pickRiderImage(
  source: 'camera' | 'library' = 'library'
): Promise<PickedImage | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Camera permission is required to capture photos.');
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.75,
      allowsEditing: true,
    });
    if (res.canceled || !res.assets?.[0]?.uri) return null;
    const asset = res.assets[0];
    return {
      uri: asset.uri,
      contentType: normalizeImageMimeType(asset.mimeType),
    };
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Photo library permission is required to select documents.');
  }
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsEditing: true,
  });
  if (res.canceled || !res.assets?.[0]?.uri) return null;
  const asset = res.assets[0];
  return {
    uri: asset.uri,
    contentType: normalizeImageMimeType(asset.mimeType),
  };
}

export async function uploadImageToSupabase({
  authToken,
  purpose,
  docType,
  uri,
  contentType,
}: {
  authToken: string;
  purpose: 'kyc' | 'pod';
  docType: string;
  uri: string;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
}): Promise<string> {
  const signed = await riderApi.signUpload(authToken, {
    purpose,
    docType,
    contentType,
  });

  const fileResp = await fetch(uri);
  const blob = await fileResp.blob();

  const uploadResp = await fetch(signed.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType,
    },
    body: blob,
  });

  if (!uploadResp.ok) {
    throw new Error(`Upload failed (${uploadResp.status}).`);
  }

  return signed.path;
}


export interface KycImageMap {
  nin?: PickedImage;
  license?: PickedImage;
  insurance?: PickedImage;
  selfie?: PickedImage;
}

export async function uploadKycDocumentsMap(
  authToken: string,
  docs: KycImageMap
): Promise<{
  idDocumentPath?: string;
  driversLicensePath?: string;
  vehicleInsurancePath?: string;
  selfiePath?: string;
}> {
  const payload: {
    idDocumentPath?: string;
    driversLicensePath?: string;
    vehicleInsurancePath?: string;
    selfiePath?: string;
  } = {};

  if (docs.nin) {
    payload.idDocumentPath = await uploadImageToSupabase({
      authToken,
      purpose: 'kyc',
      docType: 'nin',
      uri: docs.nin.uri,
      contentType: docs.nin.contentType,
    });
  }
  if (docs.license) {
    payload.driversLicensePath = await uploadImageToSupabase({
      authToken,
      purpose: 'kyc',
      docType: 'license',
      uri: docs.license.uri,
      contentType: docs.license.contentType,
    });
  }
  if (docs.insurance) {
    payload.vehicleInsurancePath = await uploadImageToSupabase({
      authToken,
      purpose: 'kyc',
      docType: 'insurance',
      uri: docs.insurance.uri,
      contentType: docs.insurance.contentType,
    });
  }
  if (docs.selfie) {
    payload.selfiePath = await uploadImageToSupabase({
      authToken,
      purpose: 'kyc',
      docType: 'selfie',
      uri: docs.selfie.uri,
      contentType: docs.selfie.contentType,
    });
  }

  return payload;
}
