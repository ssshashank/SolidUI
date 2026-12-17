import type { Mocks } from "../luna/WasmLuna";

/**
 * Fake servers for the docs' runnable examples, so every API-call example works offline and gives the same answer each time.
 * A docs example names one with `mock=<name>`; a URL not listed answers 404.
 */
export const DOC_MOCKS: Record<string, Mocks> = {
  weather: {
    "https://api.example.com/weather?city=Pune": { delayMs: 700, body: { data: { city: "Pune", temperature: 31, sky: "Sunny" } } },
    "https://api.example.com/weather?city=Delhi": { delayMs: 700, body: { data: { city: "Delhi", temperature: 24, sky: "Hazy" } } },
    "https://api.example.com/weather?city=Mumbai": { delayMs: 700, body: { data: { city: "Mumbai", temperature: 29, sky: "Humid" } } },
  },
  prices: {
    "https://api.example.com/prices": {
      delayMs: 600,
      body: { items: [{ name: "Tea", price: 120 }, { name: "Coffee", price: 340 }, { name: "Cocoa", price: 210 }] },
    },
  },
  users: {
    "https://api.example.com/users?role=admin": { delayMs: 500, body: { users: [{ name: "Asha" }, { name: "Dev" }] } },
    "https://api.example.com/users?role=guest": { delayMs: 500, body: { users: [{ name: "Sam" }] } },
  },
};
