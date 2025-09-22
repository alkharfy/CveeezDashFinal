import { v2 as cloudinary } from \'cloudinary\';

const {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
} = process.env;

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME!,
  api_key: CLOUDINARY_API_KEY!,
  api_secret: CLOUDINARY_API_SECRET!,
});

export type UploadedFile = { url: string; filename: string };

export async function uploadBuffer(
  buffer: Buffer,
  filename: string,
  folder: string
): Promise<UploadedFile> {
  const publicId = filename.replace(/\.[^.]+$/, \'\'); // بدون الامتداد
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: \'auto\', // يقبل images / pdf / docx ...
        use_filename: true,
        unique_filename: false,
        overwrite: false,
      },
      (err, result) => {
        if (err || !result?.secure_url) return reject(err || new Error(\'Upload failed\'));
        resolve({ url: result.secure_url, filename: result.original_filename || filename });
      }
    );
    stream.end(buffer);
  });
}

// This function will upload a group of files from FormData to Cloudinary
export async function uploadGroup(fd: FormData, key: string, folder: string): Promise<UploadedFile[]> {
  const files = fd.getAll(key) as File[];
  const uploads: Promise<UploadedFile>[] = [];

  for (const file of files) {
    // Ensure file is valid and has arrayBuffer method
    if (file && typeof file.arrayBuffer === \'function\') {
      const promise = file.arrayBuffer()
        .then(buffer => uploadBuffer(Buffer.from(buffer), file.name, folder));
      uploads.push(promise);
    }
  }
  return Promise.all(uploads);
}
