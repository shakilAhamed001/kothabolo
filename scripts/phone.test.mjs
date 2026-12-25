import assert from "node:assert/strict";
import { test } from "node:test";
import { homeAddresses } from "./home-address.mjs";
import { addressesIn } from "./online.mjs";

const card = (address, more = {}) => ({ family: "IPv4", internal: false, address, ...more });

test("puts the address of the real network first", async () => {
  const interfaces = {
    WSL: [card("172.20.0.1")],
    "Wi-Fi": [card("fe80::1", { family: "IPv6" }), card("192.168.0.7")],
    Loopback: [card("127.0.0.1", { internal: true })],
    Phone: [card("169.254.3.4")],
  };
  assert.deepEqual(await homeAddresses(interfaces, "192.168.0.7"), ["192.168.0.7:8000", "172.20.0.1:8000"]);
  assert.deepEqual(await homeAddresses({}, null), []);
});

test("finds the public address in what Vercel answers", () => {
  const text = "https://kothabolo-backend-a1b2c3-me.vercel.app\n Aliases https://kothabolo-backend.vercel.app";
  assert.deepEqual(addressesIn(text), ["kothabolo-backend.vercel.app", "kothabolo-backend-a1b2c3-me.vercel.app"]);
});
