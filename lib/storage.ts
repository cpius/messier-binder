import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Server-only. Client components should import from lib/images.ts instead,
// which has no AWS SDK dependency.
export {
  PUBLIC_IMAGE_HOST,
  publicUrl,
  originalKey,
  thumbKey,
} from "./images";

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

export const R2_BUCKET = process.env.R2_BUCKET ?? "messierbinder-images";

/** Runtime S3 credentials are issued separately from the Cloudflare API token. */
export const isStorageConfigured = Boolean(
  accountId && accessKeyId && secretAccessKey,
);

const client =
  accountId && accessKeyId && secretAccessKey
    ? new S3Client({
        region: "auto",
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId, secretAccessKey },
      })
    : null;

/**
 * Presigned PUT so the browser uploads straight to R2. Keeps large files off
 * the serverless function entirely, which matters for full-resolution exports.
 *
 * `contentLength` is folded into the signature rather than merely checked
 * before signing. A URL signed without it would accept a body of any size, so
 * the size limit would be advisory - the client could declare 1 MB and then
 * PUT a gigabyte. Signing it means R2 rejects any body that does not match.
 */
export async function presignUpload(
  key: string,
  contentType: string,
  contentLength: number,
  expiresIn = 600,
): Promise<string> {
  if (!client) {
    throw new Error(
      "R2 credentials are not set. Create an R2 API token scoped to the bucket and add R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY to .env.local.",
    );
  }
  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      ContentType: contentType,
      ContentLength: contentLength,
    }),
    {
      expiresIn,
      // Browsers set Content-Length automatically from the body, so a mismatch
      // is a signature failure rather than something the client can talk its
      // way around.
      signableHeaders: new Set(["content-length", "content-type"]),
    },
  );
}

/** Size of a stored object without pulling its bytes into the function. */
export async function headObjectSize(key: string): Promise<number | null> {
  const res = await requireClient().send(
    new HeadObjectCommand({ Bucket: R2_BUCKET, Key: key }),
  );
  return res.ContentLength ?? null;
}

function requireClient() {
  if (!client) {
    throw new Error(
      "R2 credentials are not set. Add R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY to .env.local.",
    );
  }
  return client;
}

/** Pull an object down as a Buffer, for server-side thumbnailing. */
export async function getObjectBuffer(key: string): Promise<Buffer> {
  const res = await requireClient().send(
    new GetObjectCommand({ Bucket: R2_BUCKET, Key: key }),
  );
  if (!res.Body) throw new Error(`Empty body for ${key}`);
  return Buffer.from(await res.Body.transformToByteArray());
}

export async function putObject(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  await requireClient().send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function deleteObject(key: string): Promise<void> {
  await requireClient().send(
    new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }),
  );
}

export { client as s3 };
