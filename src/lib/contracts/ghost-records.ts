export const GHOST_RECORDS_ABI = [
  {
    type: "constructor",
    inputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "owner",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "registerName",
    inputs: [
      { name: "name", type: "string" },
      { name: "nameOwner", type: "address" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setText",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "key", type: "string" },
      { name: "value", type: "string" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setTexts",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "keys", type: "string[]" },
      { name: "values", type: "string[]" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "text",
    inputs: [
      { name: "node", type: "bytes32" },
      { name: "key", type: "string" },
    ],
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getKeys",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [{ name: "", type: "string[]" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getAllRecords",
    inputs: [{ name: "node", type: "bytes32" }],
    outputs: [
      { name: "keys", type: "string[]" },
      { name: "values", type: "string[]" },
    ],
    stateMutability: "view",
  },
  {
    type: "event",
    name: "TextChanged",
    inputs: [
      { name: "node", type: "bytes32", indexed: true },
      { name: "key", type: "string", indexed: false },
      { name: "value", type: "string", indexed: false },
    ],
  },
  {
    type: "event",
    name: "NameRegistered",
    inputs: [
      { name: "node", type: "bytes32", indexed: true },
      { name: "name", type: "string", indexed: false },
      { name: "owner", type: "address", indexed: false },
    ],
  },
] as const;

export function getGhostRecordsAddress(): `0x${string}` | null {
  const addr = process.env.GHOST_RECORDS_ADDRESS || process.env.NEXT_PUBLIC_GHOST_RECORDS_ADDRESS;
  return addr ? (addr as `0x${string}`) : null;
}
