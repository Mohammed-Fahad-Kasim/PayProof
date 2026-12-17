import sharp from "sharp";

const DHASH_WIDTH = 9;
const DHASH_HEIGHT = 8;
const EXPECTED_PIXEL_COUNT = DHASH_WIDTH * DHASH_HEIGHT;

export async function computeDHash(buffer: Buffer): Promise<string> {
  const pixels = await sharp(buffer)
    .removeAlpha()
    .grayscale()
    .resize(DHASH_WIDTH, DHASH_HEIGHT, { fit: "fill" })
    .raw()
    .toBuffer();

  if (pixels.length !== EXPECTED_PIXEL_COUNT) {
    throw new Error(`Expected ${EXPECTED_PIXEL_COUNT} grayscale pixels, got ${pixels.length}.`);
  }

  let hex = "";
  let nibble = 0;
  let bitCount = 0;

  for (let y = 0; y < DHASH_HEIGHT; y++) {
    const rowOffset = y * DHASH_WIDTH;
    for (let x = 0; x < DHASH_WIDTH - 1; x++) {
      const bit = pixels[rowOffset + x] < pixels[rowOffset + x + 1] ? 1 : 0;
      nibble = (nibble << 1) | bit;
      bitCount++;

      if (bitCount === 4) {
        hex += nibble.toString(16);
        nibble = 0;
        bitCount = 0;
      }
    }
  }

  return hex;
}

export function hammingDistanceHex(hashA: string, hashB: string): number {
  if (hashA.length !== hashB.length) {
    throw new Error("Hash lengths must match.");
  }

  let distance = 0;
  for (let i = 0; i < hashA.length; i++) {
    const a = Number.parseInt(hashA[i], 16);
    const b = Number.parseInt(hashB[i], 16);
    if (Number.isNaN(a) || Number.isNaN(b)) {
      throw new Error("Invalid hex character in hash.");
    }

    let xor = a ^ b;
    while (xor !== 0) {
      distance += xor & 1;
      xor >>= 1;
    }
  }

  return distance;
}
