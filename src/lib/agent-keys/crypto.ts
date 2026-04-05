import { keccak256, toBytes, toHex } from "viem";
import { randomBytes, createCipheriv, createDecipheriv } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

/**
 * Derive a 32-byte AES encryption key from a wallet signature.
 * The signature is produced by the domain owner signing a deterministic message.
 */
export function deriveEncryptionKey(signature: `0x${string}`): Buffer {
  const hash = keccak256(signature);
  return Buffer.from(toBytes(hash));
}

/**
 * Encrypt a private key using AES-256-GCM.
 * Returns a hex string: iv (24 hex) + authTag (32 hex) + ciphertext (variable).
 */
export function encryptPrivateKey(
  privateKey: string,
  encryptionKey: Buffer,
): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, encryptionKey, iv);

  const plaintext = Buffer.from(privateKey, "utf-8");
  const encrypted = Buffer.concat([
    cipher.update(plaintext),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  // Format: iv + authTag + ciphertext (all hex)
  return (
    iv.toString("hex") +
    authTag.toString("hex") +
    encrypted.toString("hex")
  );
}

/**
 * Decrypt a private key from the ENS text record format.
 */
export function decryptPrivateKey(
  encryptedRecord: string,
  encryptionKey: Buffer,
): string {
  const ivHex = encryptedRecord.slice(0, IV_LENGTH * 2);
  const authTagHex = encryptedRecord.slice(
    IV_LENGTH * 2,
    IV_LENGTH * 2 + AUTH_TAG_LENGTH * 2,
  );
  const ciphertextHex = encryptedRecord.slice(
    IV_LENGTH * 2 + AUTH_TAG_LENGTH * 2,
  );

  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");
  const ciphertext = Buffer.from(ciphertextHex, "hex");

  const decipher = createDecipheriv(ALGORITHM, encryptionKey, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf-8");
}

/**
 * The deterministic message the owner signs to derive the encryption key.
 */
export function getUnlockMessage(domain: string): string {
  return `Sign to unlock agent keys for ${domain}`;
}
