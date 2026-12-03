import { describe, expect, it } from "vitest";
import { classify } from "@/lib/scoring";

describe("descriptive stress grouping (Question 3)", () => {
  it("1–2 is low", () => { expect(classify(1)).toBe("low"); expect(classify(2)).toBe("low"); });
  it("3 is moderate, not stress-free", () => expect(classify(3)).toBe("moderate"));
  it("4–5 is elevated", () => { expect(classify(4)).toBe("elevated"); expect(classify(5)).toBe("elevated"); });
});
