import { describe, it } from "node:test";
import assert from "node:assert/strict";
import stripIndents from "./stripIndents.js";

describe("stripIndents", () => {
  it("removes leading spaces from multiple lines", () => {
    const input = "  line 1\n    line 2\n  line 3";
    const expected = "line 1\nline 2\nline 3";
    assert.equal(stripIndents(input), expected);
  });

  it("removes leading tabs from multiple lines", () => {
    const input = "\tline 1\n\t\tline 2";
    const expected = "line 1\nline 2";
    assert.equal(stripIndents(input), expected);
  });

  it("removes leading mixed whitespace from multiple lines", () => {
    const input = " \t line 1\n\t  line 2";
    const expected = "line 1\nline 2";
    assert.equal(stripIndents(input), expected);
  });

  it("does not affect trailing whitespace or whitespace inside words", () => {
    const input = "  line 1   \n  line  2  ";
    const expected = "line 1   \nline  2  ";
    assert.equal(stripIndents(input), expected);
  });

  it("leaves strings with no leading whitespace untouched", () => {
    const input = "line 1\nline 2";
    assert.equal(stripIndents(input), input);
  });

  it("handles empty string", () => {
    assert.equal(stripIndents(""), "");
  });

  it("handles line with only whitespace", () => {
    const input = "   \n  line 1";
    const expected = "line 1";
    assert.equal(stripIndents(input), expected);
  });

  it("converts non-string inputs to string and strips leading whitespace", () => {
    // ? We're intentionally testing bad inputs
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assert.equal(stripIndents(123 as any), "123");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assert.equal(stripIndents(null as any), "null");
  });
});
