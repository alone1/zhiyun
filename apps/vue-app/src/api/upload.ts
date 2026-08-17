/**
 * 图片上传接口（backend/app/api/v1/upload.py POST /image）
 *
 * 后端代理上传：图片经后端转传七牛云，密钥不出服务器；
 * 响应拦截器已解包信封，返回 { url }（UploadImageData）。
 */
import { apiPost } from './http';
import type { UploadImageData } from '@/types/api';

export function uploadImage(file: File): Promise<UploadImageData> {
  const form = new FormData();
  form.append('file', file);
  // 不手动设 Content-Type：axios 对 FormData 自动生成 multipart 边界
  // timeout 覆盖默认 15s：10MB 图片在慢网下 15s 不够
  return apiPost<UploadImageData>('/upload/image', form, {
    authMode: true,
    timeout: 60_000,
  });
}
