import { it, describe } from "node:test";
import assert from "node:assert/strict";
import {
  calculateScore,
  calculateRound,
  renderGame,
  generateCode,
  encodeCustomId,
  decodeCustomId,
  COLOURS,
  type GameData,
} from "./mastermind.js";

describe("calculateScore", () => {
  it("throws SyntaxError when guess and trueCode have different lengths", () => {
    assert.throws(() => calculateScore(["A", "B"], ["A"]), {
      name: "SyntaxError",
      message: "Guess and answer must be same length",
    });
  });

  it("throws SyntaxError when non-string elements are present", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assert.throws(() => calculateScore([1 as any], ["A"]), {
      name: "SyntaxError",
      message: "Guess and answer must be arrays of strings",
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    assert.throws(() => calculateScore(["A"], [null as any]), {
      name: "SyntaxError",
      message: "Guess and answer must be arrays of strings",
    });
  });

  it("calculates score correctly for all blacks", () => {
    const [blacks, whites] = calculateScore(["A", "B", "C"], ["A", "B", "C"]);
    assert.equal(blacks, 3);
    assert.equal(whites, 0);
  });

  it("calculates score correctly for all whites", () => {
    const [blacks, whites] = calculateScore(["C", "A", "B"], ["A", "B", "C"]);
    assert.equal(blacks, 0);
    assert.equal(whites, 3);
  });

  it("calculates score correctly for a mix of blacks and whites", () => {
    const [blacks, whites] = calculateScore(["A", "C", "B"], ["A", "B", "C"]);
    assert.equal(blacks, 1); // "A" is black
    assert.equal(whites, 2); // "B" and "C" are whites
  });

  it("handles guess with duplicate colors when answer has fewer of that color", () => {
    const [blacks, whites] = calculateScore(["A", "A"], ["A", "B"]);
    assert.equal(blacks, 1);
    assert.equal(whites, 0);
  });

  it("handles answer with duplicate colors when guess has fewer of that color", () => {
    const [blacks, whites] = calculateScore(["A", "B"], ["A", "A"]);
    assert.equal(blacks, 1);
    assert.equal(whites, 0);
  });

  it("handles no matches at all", () => {
    const [blacks, whites] = calculateScore(["A", "B"], ["C", "D"]);
    assert.equal(blacks, 0);
    assert.equal(whites, 0);
  });

  it("handles complex duplicate scenario", () => {
    const [blacks, whites] = calculateScore(["A", "A", "B"], ["A", "B", "A"]);
    assert.equal(blacks, 1);
    assert.equal(whites, 2);
  });
});

describe("calculateRound", () => {
  it("extracts current round from board", () => {
    assert.equal(calculateRound("Apricot's Mastermind - Round 1/10\n"), 1);
    assert.equal(calculateRound("Round 5/12\nSome guesses..."), 5);
  });

  it("returns 0 if no round is found", () => {
    assert.equal(calculateRound("Some generic game board"), 0);
  });
});

describe("renderGame", () => {
  const config: GameData = { a: ["A", "B"], c: 4, l: 2, r: 10 };

  it("renders initial game board when no board is provided", () => {
    const result = renderGame([], config);
    assert.equal(result, "Apricot's Mastermind - Round 1/10\n");
  });

  it("updates and appends round results when previous board is provided", () => {
    const board = "Apricot's Mastermind - Round 1/10\n";
    const result = renderGame(["A", "C"], config, board);

    const expected =
      "Apricot's Mastermind - Round 2/10\n\nRound 1: Apri Coco\n1 blacks, 0 whites";
    assert.equal(result, expected);
  });

  it("updates multiple rounds correctly", () => {
    let board = renderGame([], config);
    board = renderGame(["A", "C"], config, board);
    board = renderGame(["A", "B"], config, board);

    assert.match(board, /Round 3\/10/);
    assert.match(board, /Round 1: Apri Coco\n1 blacks, 0 whites/);
    assert.match(board, /Round 2: Apri Blue\n2 blacks, 0 whites/);
  });
});

describe("generateCode", () => {
  it("generates code of requested length", () => {
    const code = generateCode(5);
    assert.equal(code.length, 5);
  });

  it("uses only valid COLOURS keys", () => {
    const code = generateCode(10);
    const validKeys = Object.keys(COLOURS);
    for (const val of code) {
      assert.ok(
        validKeys.includes(val),
        `Key '${val}' must be a valid key in COLOURS`,
      );
    }
  });
});

describe("Custom ID Encode/Decode", () => {
  it("round-trips game data correctly", () => {
    const original: GameData = {
      a: ["A", "B", "C"],
      c: 8,
      l: 3,
      r: 10,
      // g: "12345",
    };

    const encoded = encodeCustomId(original);
    assert.equal(typeof encoded, "string");
    assert.ok(!encoded.includes("="));

    const decoded = decodeCustomId(encoded);
    assert.deepEqual(decoded, original);
  });
});
