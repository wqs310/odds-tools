import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isHalfLine,
  validateLegs,
  validateOdds,
  validateStake,
  validateAll,
} from "../../public/asian-odds-calculator/lib/validation.js";

test("isHalfLine", () => {
  assert.equal(isHalfLine(1.5), true);
  assert.equal(isHalfLine(-2.5), true);
  assert.equal(isHalfLine(0.5), true);
  assert.equal(isHalfLine(2), false);
  assert.equal(isHalfLine(1.25), false);
  assert.equal(isHalfLine(NaN), false);
  assert.equal(isHalfLine(Infinity), false);
});

test("validateLegs — valid adjacent half-lines", () => {
  assert.equal(validateLegs(1.5, 2.5).valid, true);
  assert.equal(validateLegs(2.5, 1.5).valid, true);
});

test("validateLegs — invalid spacing (not 1.0 apart)", () => {
  const result = validateLegs(1.5, 3.5);
  assert.equal(result.valid, false);
  assert.match(result.message, /1\.0 apart/);
});

test("validateLegs — identical lines", () => {
  const result = validateLegs(1.5, 1.5);
  assert.equal(result.valid, false);
});

test("validateLegs — non-half-line input", () => {
  const result = validateLegs(1.5, 2.0);
  assert.equal(result.valid, false);
  assert.match(result.message, /end in \.5/);
});

test("validateLegs — NaN/Infinity", () => {
  assert.equal(validateLegs(NaN, 2.5).valid, false);
  assert.equal(validateLegs(1.5, Infinity).valid, false);
});

test("validateOdds — american valid", () => {
  assert.equal(validateOdds(-280, "american").valid, true);
  assert.equal(validateOdds(105, "american").valid, true);
  assert.equal(validateOdds(-100, "american").valid, true);
  assert.equal(validateOdds(100, "american").valid, true);
});

test("validateOdds — american invalid (0, between -100 and 100, NaN)", () => {
  assert.equal(validateOdds(0, "american").valid, false);
  assert.equal(validateOdds(50, "american").valid, false);
  assert.equal(validateOdds(-50, "american").valid, false);
  assert.equal(validateOdds(NaN, "american").valid, false);
});

test("validateOdds — decimal valid/invalid", () => {
  assert.equal(validateOdds(1.5, "decimal").valid, true);
  assert.equal(validateOdds(1.0, "decimal").valid, false);
  assert.equal(validateOdds(0.5, "decimal").valid, false);
  assert.equal(validateOdds(Infinity, "decimal").valid, false);
});

test("validateStake", () => {
  assert.equal(validateStake(100).valid, true);
  assert.equal(validateStake(0).valid, true);
  assert.equal(validateStake(-1).valid, false);
  assert.equal(validateStake(NaN).valid, false);
  assert.equal(validateStake(Infinity).valid, false);
});

test("validateAll — READY on valid worked example", () => {
  const result = validateAll({
    easierLine: 1.5,
    harderLine: 2.5,
    easierOdds: -280,
    harderOdds: 105,
    oddsFormat: "american",
    totalStake: 100,
  });
  assert.equal(result.ready, true);
});

test("validateAll — not ready when odds invalid", () => {
  const result = validateAll({
    easierLine: 1.5,
    harderLine: 2.5,
    easierOdds: 0,
    harderOdds: 105,
    oddsFormat: "american",
    totalStake: 100,
  });
  assert.equal(result.ready, false);
  assert.equal(result.easierOdds.valid, false);
});
