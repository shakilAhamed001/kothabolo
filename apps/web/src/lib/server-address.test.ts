import { describe, expect, it } from "vitest";
// The Android app has no test runner of its own, so its address rules are tested here.
import { isLocal, readAddress } from "../../../mobile/src/lib/server-address";

describe("the address typed in the Android app", () => {
  it.each([
    ["192.168.1.5:8000", "http://192.168.1.5:8000"],
    [" 192.168.1.5 ", "http://192.168.1.5:8000"],
    ["http://10.0.0.2:8000/", "http://10.0.0.2:8000"],
    ["172.20.1.1", "http://172.20.1.1:8000"],
    ["Kothabolo-Backend.vercel.app", "https://kothabolo-backend.vercel.app"],
    ["https://kothabolo-backend.vercel.app/api", "https://kothabolo-backend.vercel.app"],
  ])("understands %s", (typed, address) => expect(readAddress(typed)).toBe(address));

  it.each(["http://example.com", "http://8.8.8.8:8000", "http://192.168.1.5.example.com", "http://10.evil.com"])(
    "refuses to send passwords unprotected to %s",
    (typed) => expect(() => readAddress(typed)).toThrow(),
  );

  it.each(["", "hello", "192.168.1", "192.168.1.999", "a b.com"])("asks again for “%s”", (typed) =>
    expect(() => readAddress(typed)).toThrow(/complete address/),
  );

  it("knows which addresses are at home", () => {
    expect(isLocal("http://192.168.1.5:8000")).toBe(true);
    expect(isLocal("https://name.vercel.app")).toBe(false);
  });
});
