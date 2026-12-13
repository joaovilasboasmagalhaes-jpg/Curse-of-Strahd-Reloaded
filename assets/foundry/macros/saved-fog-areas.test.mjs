import assert from "node:assert/strict";
import {test} from "node:test";
import {capturedBrushes, brushesForAction, openSavedFogAreas, registerSavedFogControls} from "./saved-fog-areas.mjs";

test("recorded strokes exclude existing and undone history, and reject changed baselines", () => {
  const before = {events: [[{shape: 1, x: 1}], [{shape: 1, x: 2}]], pointer: 1};
  const after = {events: [[{shape: 1, x: 1}], [{shape: 3, vertices: [0, 0, 1, 1]}]], pointer: 2};
  const strokes = capturedBrushes(before, after);
  assert.deepEqual(strokes, after.events[1]);
  strokes[0].vertices[0] = 9;
  assert.equal(after.events[1][0].vertices[0], 0);
  assert.throws(() => capturedBrushes(before, before), /no new strokes/);
  assert.throws(() => capturedBrushes(before, {events: [[{shape:1, x:99}], [{shape:1}]], pointer:2}), /history changed/);
  assert.throws(() => capturedBrushes(before, {events: [before.events[0], [{shape:99}]], pointer:2}), /unsupported/);
});

test("show and hide use the same shapes at full opacity, independently of original brush polarity", () => {
  const strokes = [{shape: 1, x: 2, fill: 0xffffff, alpha: 0.3}, {shape: 0, x: 4, fill: 0}];
  assert.deepEqual(brushesForAction(strokes, "show").map(b => [b.fill, b.alpha]), [[0, 1], [0, 1]]);
  assert.deepEqual(brushesForAction(strokes, "hide").map(b => [b.fill, b.alpha]), [[0xffffff, 1], [0xffffff, 1]]);
  assert.equal(strokes[0].alpha, 0.3);
  assert.throws(() => brushesForAction(strokes, "other"), /invalid/);
});

test("the scene control adds a GM-only button without changing existing Simple Fog tools", () => {
  let hook;
  globalThis.Hooks = {on: (name, callback) => {
    assert.equal(name, "getSceneControlButtons");
    hook = callback;
  }};
  globalThis.game = {user: {isGM: false}};
  try {
    registerSavedFogControls();
    const controls = {simplefog: {tools: {brush: {name: "brush"}}}};
    hook(controls);
    assert.equal(controls.simplefog.tools.savedFogAreas, undefined);
    game.user.isGM = true;
    hook(controls);
    assert.equal(controls.simplefog.tools.brush.name, "brush");
    assert.equal(controls.simplefog.tools.savedFogAreas.button, true);
    assert.equal(typeof controls.simplefog.tools.savedFogAreas.onChange, "function");
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
  }
});

test("record, save, restore, show and hide use the level history without touching other data", async () => {
  let history = {events: [[{shape: 1, x: 1}]], pointer: 1};
  let savedAreas = [];
  let nextAction = "record";
  let promptValue = "Ridge";
  let refuseWrites = false;
  const notices = [], errors = [], updates = [];
  const key = "levelHistory.level1";
  const scene = {
    id: "scene1",
    getFlag(module, flag) {
      if (module === "simplefog" && flag === "visible") return true;
      if (module === "simplefog" && flag === key) return history;
      if (module === "local-scripts" && flag === "savedFogAreas") return savedAreas;
    },
    async update(changes) {
      if (refuseWrites) throw new Error("Write refused");
      updates.push(Object.keys(changes));
      if (changes[`flags.simplefog.${key}`]) history = structuredClone(changes[`flags.simplefog.${key}`].replacement);
      if (changes["flags.local-scripts.savedFogAreas"]) savedAreas = structuredClone(changes["flags.local-scripts.savedFogAreas"].replacement);
      return this;
    }
  };
  const layer = {
    maskTexture: {}, lock: false, historyBuffer: [], pointer: 1,
    getHistoryKey: () => key, activate() {}, updatePerception() {},
    renderStack({stop}) { this.pointer = stop; }
  };
  globalThis.game = {user: {isGM: true}, modules: new Map([["simplefog", {active: true}]])};
  globalThis.canvas = {ready: true, scene, level: {id: "level1"}, simplefog: layer};
  globalThis.ui = {notifications: {info: s => notices.push(s), error: s => errors.push(s)}};
  globalThis.foundry = {
    utils: {randomID: () => "area1", escapeHTML: s => s},
    data: {operators: {ForcedReplacement: {create: replacement => ({replacement})}}},
    applications: {api: {DialogV2: {
      wait: async () => nextAction, confirm: async () => true, prompt: async () => promptValue
    }}}
  };
  try {
    await openSavedFogAreas();
    history = {events: [...history.events, [{shape: 1, x: 9, fill: 0}]], pointer: 2};
    layer.pointer = 2;
    nextAction = "save";
    await openSavedFogAreas();
    assert.deepEqual(history, {events: [[{shape: 1, x: 1}]], pointer: 1});
    assert.equal(savedAreas[0].name, "Ridge");
    assert.equal(savedAreas[0].brushes[0].x, 9);
    assert.deepEqual(updates[0].sort(), [`flags.simplefog.${key}`, "flags.local-scripts.savedFogAreas"].sort());
    promptValue = "area1";
    nextAction = "show";
    await openSavedFogAreas();
    assert.equal(history.pointer, 2);
    assert.equal(history.events[1][0].fill, 0);
    history.events.push([{shape: 1, x: 100}]);
    nextAction = "hide";
    await openSavedFogAreas();
    assert.equal(history.pointer, 3);
    assert.equal(history.events[2][0].fill, 0xffffff);
    assert.equal(history.events.length, 3);
    const beforeFailure = structuredClone(history);
    const areasBeforeFailure = structuredClone(savedAreas);
    refuseWrites = true;
    nextAction = "show";
    const oldError = console.error;
    console.error = () => {};
    try {
      await openSavedFogAreas();
    } finally {
      console.error = oldError;
    }
    assert.match(errors.pop(), /Write refused/);
    assert.deepEqual(history, beforeFailure);
    assert.deepEqual(savedAreas, areasBeforeFailure);
    assert.equal(layer.lock, false);
    refuseWrites = false;
    nextAction = "record";
    await openSavedFogAreas();
    nextAction = "discard";
    await openSavedFogAreas();
    assert.equal(history.pointer, 3);
    nextAction = "delete";
    await openSavedFogAreas();
    assert.deepEqual(savedAreas, []);
    assert.equal(history.pointer, 3);
    assert.deepEqual(errors, []);
  } finally {
    delete globalThis.game;
    delete globalThis.canvas;
    delete globalThis.ui;
    delete globalThis.foundry;
  }
});
