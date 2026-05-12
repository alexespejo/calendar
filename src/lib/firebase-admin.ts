import { existsSync, readFileSync } from "node:fs";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore, Firestore } from "firebase-admin/firestore";

/** Raw service account JSON from Google Cloud / Firebase (snake_case fields). */
type GoogleServiceAccountFile = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
  projectId?: string;
  clientEmail?: string;
  privateKey?: string;
};

function normalizePrivateKey(raw: string): string {
  let key = raw.trim();
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\r\n/g, "\n").replace(/\\n/g, "\n");
}

function credentialFromServiceAccountJson(json: GoogleServiceAccountFile) {
  const projectId = json.projectId ?? json.project_id;
  const clientEmail = json.clientEmail ?? json.client_email;
  const privateKey = json.privateKey ?? json.private_key;
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Service account JSON must include project_id, client_email, and private_key."
    );
  }
  return cert({ projectId, clientEmail, privateKey });
}

function getCredential() {
  const filePath =
    process.env.GOOGLE_APPLICATION_CREDENTIALS ??
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

  if (filePath && existsSync(filePath)) {
    const parsed = JSON.parse(
      readFileSync(filePath, "utf8")
    ) as GoogleServiceAccountFile;
    return credentialFromServiceAccountJson(parsed);
  }

  const inline = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (inline?.trim()) {
    const parsed = JSON.parse(inline) as GoogleServiceAccountFile;
    return credentialFromServiceAccountJson(parsed);
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY;
  const privateKey = privateKeyRaw ? normalizePrivateKey(privateKeyRaw) : undefined;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Firebase Admin is not configured. Use one of: GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_PATH (path to the service account JSON), FIREBASE_SERVICE_ACCOUNT (full JSON), or FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY with a valid PEM."
    );
  }

  return cert({ projectId, clientEmail, privateKey });
}

let db: Firestore | null = null;

export function getFirebaseAdmin(): Firestore {
  if (!db) {
    if (!getApps().length) {
      initializeApp({ credential: getCredential() });
    }
    db = getFirestore();
  }
  return db;
}
