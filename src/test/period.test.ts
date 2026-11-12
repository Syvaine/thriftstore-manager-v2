import { describe, it, expect } from "vitest";
import { rangeFor, label } from "@/lib/period";

describe("period", () => {
  it("week starts Monday and ends Sunday", () => {
    const r = rangeFor("week", new Date(2026, 9, 29)); // Thu Oct 29 2026
    expect(r.from.getDay()).toBe(1);
    expect(r.to.getDay()).toBe(0);
    expect(label("week", r)).toBe("Oct 26 – Nov 1");
  });
  it("month label", () => {
    expect(label("month", rangeFor("month", new Date(2026, 10, 9)))).toBe("November 2026");
  });
});
