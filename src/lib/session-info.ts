import "server-only";

/** Email of the signed-in admin, read from the session token for display only (the API verifies the token on every call). */
export function emailFromToken(token: string): string {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as { email?: string };
    return typeof payload.email === "string" ? payload.email : "";
  } catch {
    return "";
  }
}
