import assert from "node:assert/strict";
import test from "node:test";
import { resolveAtmosphere, resolveRenderQuality } from "./roomConfig.js";

test("atmosphere falls back to the declared default preset", () => {
  const system = {
    defaultPresetId: "day",
    presets: [{ id: "day" }, { id: "night" }],
  };

  assert.equal(resolveAtmosphere(system, "missing").id, "day");
});

test("render quality merges nested defaults without coupling to atmosphere", () => {
  const quality = resolveRenderQuality({
    dpr: [1, 1],
    contactShadows: { resolution: 256 },
    postprocessing: { enabled: false },
  });

  assert.deepEqual(quality.dpr, [1, 1]);
  assert.equal(quality.contactShadows.resolution, 256);
  assert.equal(quality.contactShadows.frames, 1);
  assert.equal(quality.postprocessing.enabled, false);
  assert.equal(quality.postprocessing.multisampling, 2);
});
