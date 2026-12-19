// Adaptador de almacenamiento de objetos sin dependencias externas (Node 18+ crypto + fetch)
// Soporta:
//   - postgres (por defecto, tabla archivos_subidos BYTEA)
//   - supabase (Supabase Storage REST API)
//   - s3 / r2  (AWS S3, Cloudflare R2, MinIO con firma AWS SigV4)
const crypto = require('crypto');

function getStorageProvider() {
  const raw = String(process.env.STORAGE_PROVIDER || '').trim().toLowerCase();
  if (raw === 'supabase' || raw === 's3' || raw === 'r2') return raw;
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_BUCKET) {
    return 'supabase';
  }
  if (
    process.env.S3_ENDPOINT &&
    process.env.S3_BUCKET &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY
  ) {
    return 's3';
  }
  return 'postgres';
}

function isExternalStorageConfigured() {
  const provider = getStorageProvider();
  return provider === 'supabase' || provider === 's3' || provider === 'r2';
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function encodeS3Key(key) {
  return String(key)
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function signAwsV4({ method, endpointUrl, region, service = 's3', accessKeyId, secretAccessKey, body, contentType }) {
  const url = new URL(endpointUrl);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body || Buffer.alloc(0));

  const canonicalHeadersList = [];
  const signedHeadersList = [];

  if (contentType) {
    canonicalHeadersList.push(`content-type:${contentType}`);
    signedHeadersList.push('content-type');
  }
  canonicalHeadersList.push(`host:${url.host}`);
  signedHeadersList.push('host');
  canonicalHeadersList.push(`x-amz-content-sha256:${payloadHash}`);
  signedHeadersList.push('x-amz-content-sha256');
  canonicalHeadersList.push(`x-amz-date:${amzDate}`);
  signedHeadersList.push('x-amz-date');

  const canonicalHeaders = canonicalHeadersList.join('\n') + '\n';
  const signedHeaders = signedHeadersList.join(';');
  const canonicalRequest = [
    method.toUpperCase(),
    url.pathname,
    url.search ? url.search.slice(1) : '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const scope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const headers = {
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  return headers;
}

function getS3Config() {
  const endpoint = (process.env.S3_ENDPOINT || '').trim().replace(/\/+$/, '');
  const bucket = (process.env.S3_BUCKET || '').trim();
  const region = (process.env.S3_REGION || 'auto').trim();
  const accessKeyId = (process.env.S3_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.S3_SECRET_ACCESS_KEY || '').trim();
  const publicBase = (process.env.S3_PUBLIC_URL || `${endpoint}/${bucket}`).trim().replace(/\/+$/, '');
  const prefix = (process.env.STORAGE_PREFIX || 'catalogo').trim().replace(/^\/+|\/+$/g, '');
  return { endpoint, bucket, region, accessKeyId, secretAccessKey, publicBase, prefix };
}

function getSupabaseConfig() {
  const baseUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const bucket = (process.env.SUPABASE_BUCKET || '').trim();
  const prefix = (process.env.STORAGE_PREFIX || 'catalogo').trim().replace(/^\/+|\/+$/g, '');
  const publicBase = (
    process.env.SUPABASE_PUBLIC_URL || `${baseUrl}/storage/v1/object/public/${bucket}`
  )
    .trim()
    .replace(/\/+$/, '');
  return { baseUrl, serviceKey, bucket, prefix, publicBase };
}

async function uploadObject({ filename, buffer, mimeType = 'application/octet-stream' }) {
  const provider = getStorageProvider();
  if (provider === 'supabase') {
    const { baseUrl, serviceKey, bucket, prefix, publicBase } = getSupabaseConfig();
    const objectKey = prefix ? `${prefix}/${filename}` : filename;
    const uploadUrl = `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeS3Key(objectKey)}`;

    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': mimeType,
        'x-upsert': 'true',
      },
      body: buffer,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Supabase Storage HTTP ${res.status}: ${errText.slice(0, 300)}`);
    }
    return `${publicBase}/${encodeS3Key(objectKey)}`;
  }

  if (provider === 's3' || provider === 'r2') {
    const { endpoint, bucket, region, accessKeyId, secretAccessKey, publicBase, prefix } =
      getS3Config();
    const objectKey = prefix ? `${prefix}/${filename}` : filename;
    const objectUrl = `${endpoint}/${bucket}/${encodeS3Key(objectKey)}`;
    const headers = signAwsV4({
      method: 'PUT',
      endpointUrl: objectUrl,
      region,
      accessKeyId,
      secretAccessKey,
      body: buffer,
      contentType: mimeType,
    });

    const res = await fetch(objectUrl, {
      method: 'PUT',
      headers,
      body: buffer,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`S3/R2 HTTP ${res.status}: ${errText.slice(0, 300)}`);
    }
    return `${publicBase}/${encodeS3Key(objectKey)}`;
  }

  throw new Error('Almacenamiento externo no configurado (usando PostgreSQL).');
}

async function deleteObject(fileUrl) {
  if (!fileUrl || typeof fileUrl !== 'string') return false;
  const provider = getStorageProvider();

  if (provider === 'supabase') {
    const { baseUrl, serviceKey, bucket, publicBase } = getSupabaseConfig();
    if (!fileUrl.startsWith(publicBase + '/')) return false;
    const objectKey = decodeURIComponent(fileUrl.slice(publicBase.length + 1).split('?')[0]);
    const deleteUrl = `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeS3Key(objectKey)}`;

    const res = await fetch(deleteUrl, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
      },
    });
    return res.ok;
  }

  if (provider === 's3' || provider === 'r2') {
    const { endpoint, bucket, region, accessKeyId, secretAccessKey, publicBase } = getS3Config();
    if (!fileUrl.startsWith(publicBase + '/')) return false;
    const objectKey = decodeURIComponent(fileUrl.slice(publicBase.length + 1).split('?')[0]);
    const objectUrl = `${endpoint}/${bucket}/${encodeS3Key(objectKey)}`;
    const headers = signAwsV4({
      method: 'DELETE',
      endpointUrl: objectUrl,
      region,
      accessKeyId,
      secretAccessKey,
    });

    const res = await fetch(objectUrl, {
      method: 'DELETE',
      headers,
    });
    return res.ok;
  }

  return false;
}

module.exports = {
  getStorageProvider,
  isExternalStorageConfigured,
  uploadObject,
  deleteObject,
};
