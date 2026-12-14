import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getValueFromKey, getKeyFromValue } from "./enum.js";

describe("getValueFromKey", () => {
  enum TestEnum {
    First = "ONE",
    Second = "TWO",
  }

  const testRecord: Record<string, string> = {
    Alpha: "A",
    Beta: "B",
  };

  it("returns the value for an existing key in a TypeScript enum", () => {
    assert.equal(getValueFromKey(TestEnum, "First"), "ONE");
    assert.equal(getValueFromKey(TestEnum, "Second"), "TWO");
  });

  it("returns the value for an existing key in a record object", () => {
    assert.equal(getValueFromKey(testRecord, "Alpha"), "A");
    assert.equal(getValueFromKey(testRecord, "Beta"), "B");
  });

  it("returns undefined for a nonexistent key", () => {
    assert.equal(getValueFromKey(TestEnum, "NonExistent"), undefined);
    assert.equal(getValueFromKey(testRecord, "Gamma"), undefined);
  });

  it("is case-sensitive when looking up keys", () => {
    assert.equal(getValueFromKey(TestEnum, "first"), undefined);
    assert.equal(getValueFromKey(testRecord, "alpha"), undefined);
  });

  it("returns undefined when searching an empty object", () => {
    assert.equal(getValueFromKey({}, "anyKey"), undefined);
  });
});

describe("getKeyFromValue", () => {
  enum TestEnum {
    First = "ONE",
    Second = "TWO",
  }

  const testRecord: Record<string, string> = {
    Alpha: "A",
    Beta: "B",
  };

  it("returns the key for an existing value in a TypeScript enum", () => {
    assert.equal(getKeyFromValue(TestEnum, "ONE"), "First");
    assert.equal(getKeyFromValue(TestEnum, "TWO"), "Second");
  });

  it("returns the key for an existing value in a record object", () => {
    assert.equal(getKeyFromValue(testRecord, "A"), "Alpha");
    assert.equal(getKeyFromValue(testRecord, "B"), "Beta");
  });

  it("returns undefined for a nonexistent value", () => {
    assert.equal(getKeyFromValue(TestEnum, "THREE"), undefined);
    assert.equal(getKeyFromValue(testRecord, "C"), undefined);
  });

  it("is case-sensitive when looking up values", () => {
    assert.equal(getKeyFromValue(TestEnum, "one"), undefined);
    assert.equal(getKeyFromValue(testRecord, "a"), undefined);
  });

  it("returns undefined when searching an empty object", () => {
    assert.equal(getKeyFromValue({}, "anyValue"), undefined);
  });

  it("returns the first matching key when multiple keys share the same value", () => {
    const duplicateValues: Record<string, string> = {
      FirstKey: "SHARED",
      SecondKey: "SHARED",
    };
    assert.equal(getKeyFromValue(duplicateValues, "SHARED"), "FirstKey");
  });
});
