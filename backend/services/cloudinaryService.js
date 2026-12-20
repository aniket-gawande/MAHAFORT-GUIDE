const cloudinary = require('cloudinary').v2;

const getConfig = () => {
  const config = {
    cloud_name: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    api_key: (process.env.CLOUDINARY_API_KEY || '').trim(),
    api_secret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  };
  if (Object.values(config).every(Boolean)) return config;
  try {
    const url = new URL(process.env.CLOUDINARY_URL || '');
    if (url.protocol !== 'cloudinary:') return config;
    return { cloud_name: url.hostname, api_key: decodeURIComponent(url.username), api_secret: decodeURIComponent(url.password) };
  } catch {
    return config;
  }
};

const isConfigured = () => {
  const { cloud_name, api_key, api_secret } = getConfig();
  return Boolean(cloud_name && api_key && api_secret);
};

const ensureConfigured = () => {
  const config = getConfig();
  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    const err = new Error('Cloudinary is not configured on the server.');
    err.code = 'CLOUDINARY_NOT_CONFIGURED';
    throw err;
  }
  cloudinary.config({ ...config, secure: true });
};

const uploadImage = (buffer, { folder, publicId }) =>
  new Promise((resolve, reject) => {
    try {
      ensureConfigured();
    } catch (err) {
      return reject(err);
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: 'image',
        format: 'jpg',
        overwrite: true,
        invalidate: true,
        timeout: 12000,
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url || !result?.public_id) {
          return reject(new Error('Cloudinary returned an incomplete upload response.'));
        }
        return resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );

    stream.once('error', reject);
    stream.end(buffer);
  });

const deleteImage = async (publicId) => {
  if (!publicId || !isConfigured()) return false;
  ensureConfigured();
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true,
  });
  return result?.result === 'ok' || result?.result === 'not found';
};

module.exports = { isConfigured, uploadImage, deleteImage };
