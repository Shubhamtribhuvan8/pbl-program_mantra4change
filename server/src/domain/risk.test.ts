import assert from "node:assert/strict";
import test from "node:test";
import { classifyRate, percentagePointDelta, worstBand } from "./risk.js";

test("risk bands use the assignment thresholds", () => {
  assert.equal(classifyRate(0.75), "On Track");
  assert.equal(classifyRate(0.749), "Behind");
  assert.equal(classifyRate(0.6), "Behind");
  assert.equal(classifyRate(0.599), "At Risk");
  assert.equal(classifyRate(0.35), "At Risk");
  assert.equal(classifyRate(0.349), "Critical");
  assert.equal(classifyRate(0), "Critical");
  assert.equal(classifyRate(null), "No data");
});

test("overall band is the weakest indicator", () => {
  assert.equal(worstBand(["On Track", "Behind", "At Risk"]), "At Risk");
  assert.equal(worstBand(["On Track", "No data"]), "On Track");
  assert.equal(worstBand(["No data"]), "No data");
});

test("percentage point delta is null without both rates", () => {
  const delta = percentagePointDelta(0.8, 0.7);
  assert.ok(delta != null && Math.abs(delta - 10) < 1e-9);
  assert.equal(percentagePointDelta(0.8, null), null);
});
