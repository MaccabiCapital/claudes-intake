import { google, type docs_v1, type drive_v3 } from "googleapis";
import { GoogleAuth } from "google-auth-library";

interface Clients {
  docs: docs_v1.Docs;
  drive: drive_v3.Drive;
}

let cached: Clients | null = null;

function getAuth(): GoogleAuth | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
  } catch {
    try {
      json = JSON.parse(raw);
    } catch {
      throw new Error(
        "GOOGLE_SERVICE_ACCOUNT_JSON must be base64-encoded JSON or raw JSON"
      );
    }
  }
  return new GoogleAuth({
    credentials: json as Parameters<typeof GoogleAuth>[0]["credentials"],
    scopes: [
      "https://www.googleapis.com/auth/documents",
      "https://www.googleapis.com/auth/drive",
    ],
  });
}

export function getGoogleClients(): Clients | null {
  if (cached) return cached;
  const auth = getAuth();
  if (!auth) return null;
  cached = {
    docs: google.docs({ version: "v1", auth }),
    drive: google.drive({ version: "v3", auth }),
  };
  return cached;
}

export function isGoogleConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON && process.env.GOOGLE_TEMPLATE_DOC_ID
  );
}
