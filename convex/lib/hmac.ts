const MAX_AGE_MS = 5 * 60 * 1000;

function toHex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(left: string, right: string) {
  if (left.length !== right.length) {
    return false;
  }

  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

async function hmacKey(secret: string) {
  return await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

export async function signPayload(
  secret: string,
  timestamp: string,
  payload: string,
) {
  const key = await hmacKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${timestamp}.${payload}`),
  );
  return toHex(signature);
}

export async function verifyPayload(args: {
  secret: string;
  timestamp: string;
  payload: string;
  signature: string;
  now?: number;
}) {
  const timestampMs = Number(args.timestamp);
  if (!Number.isFinite(timestampMs)) {
    return false;
  }

  const now = args.now ?? Date.now();
  if (Math.abs(now - timestampMs) > MAX_AGE_MS) {
    return false;
  }

  const expected = await signPayload(args.secret, args.timestamp, args.payload);
  return timingSafeEqual(expected, args.signature);
}
