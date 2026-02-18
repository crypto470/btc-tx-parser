# btc-tx-parser

A small, pure-JavaScript Bitcoin raw transaction parser for legacy (non-SegWit) transactions.

This repository includes `parse_tx.js` — a standalone parser that decodes the following fields from a raw transaction hex string:

- 4-byte version (little-endian)
- input count (VarInt)
- each input: previous txid (displayed in usual big-endian hex), vout, scriptSig length (VarInt), scriptSig (hex), sequence
- output count (VarInt)
- each output: value (8 bytes little-endian, returned as a string of satoshis using BigInt), scriptPubKey length (VarInt), scriptPubKey (hex)
- locktime (4 bytes)

No external libraries are required. The parser implements VarInt parsing and little-endian integer decoding manually and uses `BigInt` for 64-bit values.

## Usage

Run the included example (prints parsed JSON for a sample synthetic transaction):

```bash
node parse_tx.js
```

Use programmatically:

```js
const { parseTransaction } = require("./parse_tx");
const rawHex = "0100000001..."; // your raw legacy tx hex
const parsed = parseTransaction(rawHex);
console.log(JSON.stringify(parsed, null, 2));
```

The parser returns an object with these main properties:

- `version` : Number
- `vinCount` : string (VarInt decoded)
- `inputs` : Array of objects `{ prevTxId, vout, scriptSig, sequence }`
- `voutCount` : string (VarInt decoded)
- `outputs` : Array of objects `{ value, scriptPubKey }` where `value` is a string representing satoshis (uses `BigInt` internally)
- `locktime` : Number

## Quick runnable example

Run the included demo which parses three sample legacy transactions and prints JSON:

```bash
node demo.js
```

Programmatic usage (example):

```js
const { parseTransaction } = require("./parse_tx");
const rawHex = "0100000001..."; // your raw legacy tx hex
const parsed = parseTransaction(rawHex);
console.log(JSON.stringify(parsed, null, 2));
```

Example fields explained:

- **version**: 4-byte little-endian integer indicating transaction rules
- **vinCount/voutCount**: counts encoded as Bitcoin VarInt
- **inputs[].prevTxId**: previous output transaction id (hex, usual displayed order)
- **inputs[].vout**: output index (little-endian 4 bytes)
- **inputs[].scriptSig**: unlocking script for the input (hex)
- **inputs[].sequence**: 4-byte sequence number
- **outputs[].value**: value in satoshis (string produced from BigInt)
- **outputs[].scriptPubKey**: locking script for the output (hex)

