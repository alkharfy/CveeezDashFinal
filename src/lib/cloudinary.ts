export async function uploadToCloudinaryUnsigned(file: File) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME!;
  const preset = process.env.CLOUDINARY_UPLOAD_PRESET!;
  if (!cloud || !preset) {
    throw new Error('Missing Cloudinary env vars (CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET)');
  }

  const fd = new FormData();
  // مهم: الرفع على auto عشان يدعم pdf / raw / image
  const endpoint = `https://api.cloudinary.com/v1_1/${cloud}/auto/upload`;

  // في Next.js Route: File جاي من formData() مباشرة
  fd.append('file', file);
  fd.append('upload_preset', preset);

  const res = await fetch(endpoint, { method: 'POST', body: fd });
  const data = await res.json();

  if (!res.ok || !data?.secure_url) {
    const msg = data?.error?.message || 'Cloudinary upload failed';
    throw new Error(msg);
  }

  return {
    url: data.secure_url as string,
    original_filename: (data.original_filename as string) || file.name,
  };
}

/** ترفع FileList كامل وترجع Array< {url, filename} > لشكل Airtable Attachment */
export async function uploadFileListToAttachments(list?: FileList | null) {
  if (!list || list.length === 0) return undefined;
  const files = Array.from(list);
  const uploaded = await Promise.all(files.map(uploadToCloudinaryUnsigned));
  // Airtable attachment object: { url, filename? }
  return uploaded.map(u => ({ url: u.url, filename: u.original_filename }));
}
