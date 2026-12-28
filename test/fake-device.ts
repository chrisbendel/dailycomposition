import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { isoBase64URL, isoCBOR } from "@simplewebauthn/server/helpers";

/*
 * Does what a phone does with a passkey, with real keys and real signatures, so the tests run
 * the same checks as the live site.
 */

const toBase64 = isoBase64URL.fromBuffer;
const sha256 = async (data: Uint8Array<ArrayBuffer>) => new Uint8Array(await crypto.subtle.digest("SHA-256", data));
const join = (...parts: Uint8Array[]) => new Uint8Array(parts.flatMap((part) => [...part]));
const text = (value: string) => new TextEncoder().encode(value);

export class FakeDevice {
  readonly id = crypto.getRandomValues(new Uint8Array(16));
  private readonly site: string;
  private readonly origin: string;
  private keys!: CryptoKeyPair;

  constructor(site = "test.local", origin = `https://${site}`) {
    this.site = site;
    this.origin = origin;
  }

  /** What the browser sends after "create a passkey". */
  async register(challenge: string): Promise<RegistrationResponseJSON> {
    this.keys = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, [
      "sign",
      "verify",
    ])) as CryptoKeyPair;
    const point = new Uint8Array((await crypto.subtle.exportKey("raw", this.keys.publicKey)) as ArrayBuffer);
    // The public key in the format of the standard: type EC2, algorithm ES256, curve P-256, x, y.
    const publicKey = isoCBOR.encode(
      new Map<number, number | Uint8Array>([
        [1, 2],
        [3, -7],
        [-1, 1],
        [-2, point.slice(1, 33)],
        [-3, point.slice(33)],
      ]),
    );
    const authData = join(
      await this.header(0x41), // someone is present, and there's a new key
      new Uint8Array(16), // which model of device: not told
      new Uint8Array([0, this.id.length]),
      this.id,
      publicKey,
    );
    const attestation = isoCBOR.encode(
      new Map<string, unknown>([
        ["fmt", "none"],
        ["attStmt", new Map()],
        ["authData", authData],
      ]) as Parameters<typeof isoCBOR.encode>[0],
    );
    return {
      ...this.credential(),
      response: {
        clientDataJSON: toBase64(this.clientData("webauthn.create", challenge)),
        attestationObject: toBase64(attestation),
      },
    };
  }

  /** What the browser sends after "sign in". */
  async signIn(challenge: string): Promise<AuthenticationResponseJSON> {
    const authData = await this.header(0x01);
    const clientData = this.clientData("webauthn.get", challenge);
    const signature = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      this.keys.privateKey,
      join(authData, await sha256(clientData)),
    );
    return {
      ...this.credential(),
      response: {
        clientDataJSON: toBase64(clientData),
        authenticatorData: toBase64(authData),
        signature: toBase64(toDer(new Uint8Array(signature))),
      },
    };
  }

  private credential() {
    const id = toBase64(this.id);
    return { id, rawId: id, type: "public-key" as const, clientExtensionResults: {} };
  }

  private clientData(type: string, challenge: string) {
    return text(JSON.stringify({ type, challenge, origin: this.origin, crossOrigin: false }));
  }

  /** The site, a few yes/no flags, and a counter that stays 0. */
  private async header(flags: number) {
    return join(await sha256(text(this.site)), new Uint8Array([flags, 0, 0, 0, 0]));
  }
}

/** Devices send the two halves of a signature in a format called DER. The Web Crypto API doesn't. */
function toDer(signature: Uint8Array): Uint8Array<ArrayBuffer> {
  const number = (half: Uint8Array) => {
    let bytes = [...half];
    while (bytes.length > 1 && bytes[0] === 0) bytes = bytes.slice(1);
    if (bytes[0] >= 0x80) bytes = [0, ...bytes]; // otherwise it would be a negative number
    return [0x02, bytes.length, ...bytes];
  };
  const body = [...number(signature.slice(0, 32)), ...number(signature.slice(32))];
  return new Uint8Array([0x30, body.length, ...body]);
}
