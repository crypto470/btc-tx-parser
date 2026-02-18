// Bitcoin raw transaction parser (legacy, non-SegWit)
// Pure JavaScript (no external libraries).
// Parses version, inputs, outputs, and locktime from a raw transaction hex.

// Helper: convert hex string to Uint8Array of bytes
function hexToBytes(hex) {
  if (hex.startsWith("0x")) hex = hex.slice(2);
  if (hex.length % 2 !== 0) throw new Error("Invalid hex string");
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes;
}

// Helper: bytes -> hex string
function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Helper: read little-endian integer of `length` bytes and return BigInt
function readLE(bytes, offset, length) {
  let result = 0n;
  for (let i = 0; i < length; i++) {
    result |= BigInt(bytes[offset + i]) << BigInt(8 * i);
  }
  return result;
}

// Helper: reverse a byte array (used for txid display)
function reverseBytes(bytes) {
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[bytes.length - 1 - i];
  return out;
}

// VarInt parsing per Bitcoin protocol
// Returns { value: Number|BigInt, size: number }
function readVarInt(bytes, offset) {
  const first = bytes[offset];
  if (first < 0xfd) {
    return { value: first, size: 1 };
  } else if (first === 0xfd) {
    const v = Number(readLE(bytes, offset + 1, 2));
    return { value: v, size: 1 + 2 };
  } else if (first === 0xfe) {
    const v = Number(readLE(bytes, offset + 1, 4));
    return { value: v, size: 1 + 4 };
  } else if (first === 0xff) {
    const v = readLE(bytes, offset + 1, 8); // BigInt
    return { value: v, size: 1 + 8 };
  } else {
    throw new Error("Invalid VarInt");
  }
}

// Main parser: accepts raw transaction hex (legacy/non-SegWit)
function parseTransaction(hex) {
  const bytes = hexToBytes(hex);
  let offset = 0;

  // Version (4 bytes, little-endian)
  // The version indicates rules to follow for this tx.
  const version = Number(readLE(bytes, offset, 4));
  offset += 4;

  // Input count (VarInt)
  const vinCountVar = readVarInt(bytes, offset);
  const vinCount = vinCountVar.value;
  offset += vinCountVar.size;

  const inputs = [];
  for (let i = 0; i < Number(vinCount); i++) {
    // Previous transaction ID (32 bytes) - stored internal as little-endian
    const prevTxBytes = bytes.slice(offset, offset + 32);
    offset += 32;
    // For display, txids are typically shown in big-endian (reverse order)
    const prevTxId = bytesToHex(reverseBytes(prevTxBytes));

    // Output index (vout) 4 bytes little-endian
    const vout = Number(readLE(bytes, offset, 4));
    offset += 4;

    // scriptSig length (VarInt)
    const scriptLenVar = readVarInt(bytes, offset);
    const scriptLen = scriptLenVar.value;
    offset += scriptLenVar.size;

    // scriptSig (as hex)
    const scriptSigBytes = bytes.slice(offset, offset + Number(scriptLen));
    const scriptSig = bytesToHex(scriptSigBytes);
    offset += Number(scriptLen);

    // sequence (4 bytes)
    const sequence = Number(readLE(bytes, offset, 4));
    offset += 4;

    inputs.push({ prevTxId, vout, scriptSig, sequence });
  }

  // Output count (VarInt)
  const voutCountVar = readVarInt(bytes, offset);
  const voutCount = voutCountVar.value;
  offset += voutCountVar.size;

  const outputs = [];
  for (let i = 0; i < Number(voutCount); i++) {
    // value: 8 bytes little-endian, in satoshis (use BigInt)
    const value = readLE(bytes, offset, 8);
    offset += 8;

    // scriptPubKey length (VarInt)
    const pkLenVar = readVarInt(bytes, offset);
    const pkLen = pkLenVar.value;
    offset += pkLenVar.size;

    // scriptPubKey (as hex)
    const scriptPubKeyBytes = bytes.slice(offset, offset + Number(pkLen));
    const scriptPubKey = bytesToHex(scriptPubKeyBytes);
    offset += Number(pkLen);

    outputs.push({ value: value.toString(), scriptPubKey });
  }

  // locktime (4 bytes)
  const locktime = Number(readLE(bytes, offset, 4));
  offset += 4;

  return {
    version,
    vinCount: vinCount.toString(),
    inputs,
    voutCount: voutCount.toString(),
    outputs,
    locktime,
    _rawLength: offset, // number of bytes parsed
  };
}

// Example usage with a sample raw (legacy) transaction hex
// This is a minimal synthetic example (not a real spendable tx):
const sampleTxHex =
  // version
  "01000000" +
  // vin count = 1
  "01" +
  // prev txid (32 bytes zeros)
  "0000000000000000000000000000000000000000000000000000000000000000" +
  // prev vout (4 bytes little-endian)
  "00000000" +
  // scriptSig length = 0
  "00" +
  // sequence
  "ffffffff" +
  // vout count = 1
  "01" +
  // value = 5000000000 satoshis (8 bytes little-endian)
  "00f2052a01000000" +
  // scriptPubKey length = 0
  "00" +
  // locktime
  "00000000";

if (require.main === module) {
  const parsed = parseTransaction(sampleTxHex);
  console.log(JSON.stringify(parsed, null, 2));
}

// Export for programmatic use
module.exports = { parseTransaction };
