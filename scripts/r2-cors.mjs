// Atur CORS bucket R2 agar browser tamu bisa PUT langsung ke presigned URL.
// Pakai: pnpm r2:cors   (membaca .env.local; origin dari R2_CORS_ORIGINS, pisahkan dengan koma)
// Contoh: R2_CORS_ORIGINS="http://localhost:3000,https://galeri-tamu.vercel.app,https://galeri-tamu-git-main-tim.vercel.app"

import nextEnv from "@next/env";
import { GetBucketCorsCommand, PutBucketCorsCommand, S3Client } from "@aws-sdk/client-s3";

nextEnv.loadEnvConfig(process.cwd());

function required(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`${name} belum di-set (isi di .env.local)`);
    process.exit(1);
  }
  return value;
}

const origins = (process.env.R2_CORS_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const client = new S3Client({
  region: "auto",
  endpoint: `https://${required("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: required("R2_ACCESS_KEY_ID"),
    secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
  },
});
const Bucket = required("R2_BUCKET");

await client.send(
  new PutBucketCorsCommand({
    Bucket,
    CORSConfiguration: {
      CORSRules: [
        {
          AllowedOrigins: origins,
          // PUT: upload tamu. GET/HEAD: unduh ZIP di browser organizer (Sprint 6).
          AllowedMethods: ["PUT", "GET", "HEAD"],
          AllowedHeaders: ["content-type"],
          ExposeHeaders: ["ETag"],
          MaxAgeSeconds: 3600,
        },
      ],
    },
  }),
);

const current = await client.send(new GetBucketCorsCommand({ Bucket }));
console.log(`CORS bucket ${Bucket} diperbarui:`);
console.log(JSON.stringify(current.CORSRules, null, 2));
