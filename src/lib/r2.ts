import "server-only";
import { AwsClient } from "aws4fetch";

const endpoint = process.env.R2_ENDPOINT?.replace(/\/$/, "");
const bucket = process.env.R2_BUCKET;

const client =
  endpoint && bucket && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY
    ? new AwsClient({
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
        service: "s3",
        region: process.env.R2_REGION || "auto",
      })
    : null;

export const r2Configured = () => client !== null;

const objectUrl = (key: string) =>
  `${endpoint}/${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`;

export async function putObject(key: string, body: Uint8Array<ArrayBuffer>, contentType: string) {
  if (!client) throw new Error("R2 is not configured");
  const signed = await client.sign(objectUrl(key), {
    method: "PUT",
    body,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
  const headers = new Headers(signed.headers);
  headers.set("Content-Length", String(body.byteLength));
  const res = await fetch(signed.url, { method: "PUT", headers, body, cache: "no-store" });
  if (!res.ok) throw new Error(`R2 upload failed: ${res.status} ${await res.text().catch(() => "")}`);
}

export async function deleteObject(key: string) {
  if (!client) return;
  await client.fetch(objectUrl(key), { method: "DELETE" });
}
