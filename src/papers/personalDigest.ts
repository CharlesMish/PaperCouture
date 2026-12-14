// Content addresses only, never credentials. HTTP on a shared LAN (Play.py
// --wifi) lacks SubtleCrypto. Keep the IDs identical across secure and LAN
// contexts with the same truncated SHA-256, including for portable recipes.
export async function printId(content: string | Blob): Promise<string> {
  const buffer =
    typeof content === 'string' ? new TextEncoder().encode(content).buffer : await content.arrayBuffer();
  const hash = globalThis.crypto?.subtle ? await crypto.subtle.digest('SHA-256', buffer) : lanDigest(buffer);
  return Array.from(new Uint8Array(hash, 0, 16), (v) => v.toString(16).padStart(2, '0')).join('');
}

const round = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98,
  0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8,
  0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
  0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
  0xc67178f2,
]);
const rot = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function lanDigest(buffer: ArrayBuffer) {
  const n = buffer.byteLength;
  const blocks = new Uint8Array(Math.ceil((n + 9) / 64) * 64);
  blocks.set(new Uint8Array(buffer));
  blocks[n] = 0x80;
  const words = new DataView(blocks.buffer);
  // All inputs here are bounded by FILE_LIMIT, so the high length word is zero.
  words.setUint32(blocks.length - 4, n * 8);
  const hash = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  for (let i = 0; i < blocks.length; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = words.getUint32(i + 4 * j);
    for (let j = 16; j < 64; j++) {
      const x = w[j - 15],
        y = w[j - 2];
      w[j] = w[j - 16] + w[j - 7] + (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) + (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10));
    }
    let [a, b, c, d, e, f, g, h] = hash;
    for (let j = 0; j < 64; j++) {
      const p = h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + round[j] + w[j];
      const q = (rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c));
      h = g;
      g = f;
      f = e;
      e = (d + p) | 0;
      d = c;
      c = b;
      b = a;
      a = (p + q) | 0;
    }
    hash[0] += a;
    hash[1] += b;
    hash[2] += c;
    hash[3] += d;
    hash[4] += e;
    hash[5] += f;
    hash[6] += g;
    hash[7] += h;
  }
  const result = new DataView(new ArrayBuffer(32));
  hash.forEach((value, i) => result.setUint32(i * 4, value));
  return result.buffer;
}
