import { apiRequest } from './api';
import type { AuthorizeMediaUploadResponse, MediaUpload } from './types';

export async function uploadProductPhotos(productId: string, name: string, files: File[]) {
  for (const [index, file] of files.entries()) {
    const authorization = await apiRequest<AuthorizeMediaUploadResponse>('/uploads/authorize', {
      method: 'POST', auth: true,
      body: {
        purpose: 'PRODUCT_IMAGE', productId, fileName: file.name,
        contentType: file.type || 'image/jpeg', sizeBytes: file.size, altText: name, sortOrder: index,
      },
    });
    const body = new FormData();
    for (const [key, value] of Object.entries(authorization.upload.fields)) body.append(key, value);
    body.append(authorization.upload.fileFieldName, file);
    const response = await fetch(authorization.upload.url, { method: authorization.upload.method || 'POST', body });
    if (!response.ok) throw new Error('Falha ao enviar a fotografia.');
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      const upload = await apiRequest<MediaUpload>(`/uploads/${authorization.id}`, { auth: true });
      if (upload.status === 'READY') { ready = true; break; }
      if (upload.status === 'FAILED' || upload.status === 'DELETED') throw new Error('O processamento da fotografia falhou.');
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    if (!ready) throw new Error('O processamento da fotografia ainda não terminou.');
  }
}
