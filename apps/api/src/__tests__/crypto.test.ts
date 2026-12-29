import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decryptSecret, encryptSecret } from "../services/crypto";

describe("crypto secret helpers", () => {
  const masterKey = "test-master-encryption-key-for-mindforge-32+";

  it("encrypts and decrypts a secret round-trip without storing plaintext", () => {
    const apiKey = "AIzaSyExampleKeyDoNotLog12345";
    const encrypted = encryptSecret(apiKey, masterKey);
    assert.ok(!encrypted.includes(apiKey));
    assert.equal(encrypted.split(":").length, 3);
    assert.equal(decryptSecret(encrypted, masterKey), apiKey);
  });

  it("uses a random IV so identical inputs produce distinct ciphertexts", () => {
    const apiKey = "nvapi-example-token";
    const a = encryptSecret(apiKey, masterKey);
    const b = encryptSecret(apiKey, masterKey);
    assert.notEqual(a, b);
    assert.equal(decryptSecret(a, masterKey), apiKey);
    assert.equal(decryptSecret(b, masterKey), apiKey);
  });

  it("rejects decryption with a wrong key or tampered payload", () => {
    const encrypted = encryptSecret("secret-value", masterKey);
    assert.throws(() => decryptSecret(encrypted, "wrong-master-key-value-1234567890"));
    assert.throws(() => decryptSecret("not-valid", masterKey));
  });
});
