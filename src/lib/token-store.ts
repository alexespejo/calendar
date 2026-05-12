import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { getFirebaseAdmin } from "./firebase-admin";

const ALGORITHM = "aes-256-gcm";

function getKey(): Buffer {
  const hex = process.env.TOKEN_ENCRYPTION_KEY;
  if (!hex) throw new Error("TOKEN_ENCRYPTION_KEY is not set");
  return Buffer.from(hex, "hex");
}

function encrypt(plaintext: string): { iv: string; tag: string; data: string } {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    iv: iv.toString("hex"),
    tag: cipher.getAuthTag().toString("hex"),
    data: encrypted.toString("hex"),
  };
}

function decrypt(iv: string, tag: string, data: string): string {
  const decipher = createDecipheriv(ALGORITHM, getKey(), Buffer.from(iv, "hex"));
  decipher.setAuthTag(Buffer.from(tag, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(data, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

const COLLECTION = "admin";
const DOC_ID = "token";

export async function storeAdminToken(refreshToken: string): Promise<void> {
  const db = getFirebaseAdmin();
  const encrypted = encrypt(refreshToken);
  await db.collection(COLLECTION).doc(DOC_ID).set({
    iv: encrypted.iv,
    tag: encrypted.tag,
    data: encrypted.data,
    updatedAt: new Date().toISOString(),
  });
}

export async function getAdminToken(): Promise<string | null> {
  const db = getFirebaseAdmin();
  const doc = await db.collection(COLLECTION).doc(DOC_ID).get();
  if (!doc.exists) return null;
  const { iv, tag, data } = doc.data()!;
  return decrypt(iv as string, tag as string, data as string);
}
