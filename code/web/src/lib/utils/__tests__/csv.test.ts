import { describe, expect, it } from "vitest";
import { toCsv } from "../csv";

describe("toCsv", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(toCsv([["a,b", 'say "hi"', "x\ny", 12]])).toBe('"a,b","say ""hi""","x\ny",12');
  });

  it("neutralises spreadsheet formulas in text but not negative numbers", () => {
    expect(toCsv([["=SUM(A1)", "@cmd", -5]])).toBe("'=SUM(A1),'@cmd,-5");
  });
});
