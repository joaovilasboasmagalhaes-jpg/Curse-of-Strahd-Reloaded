const MODULE = "local-scripts";
const FLAG = "savedFogAreas";
let recording = null;
let dialogOpen = false;

function historyOf(scene, layer) {
  const history = scene.getFlag("simplefog", layer.getHistoryKey()) ?? {events: [], pointer: 0};
  if (!Array.isArray(history.events) || !history.events.every(Array.isArray)
      || !Number.isInteger(history.pointer) || history.pointer < 0 || history.pointer > history.events.length) {
    throw new Error("Simple Fog history is invalid; no changes were made.");
  }
  return structuredClone(history);
}

async function commitReveal(scene, layer, brushes, Replacement) {
  if (layer.lock || layer.historyBuffer.length) throw new Error("Simple Fog is busy.");
  if (!brushes.length) throw new Error("Cannot save an empty fog change.");
  const key = layer.getHistoryKey();
  const previous = historyOf(scene, layer);
  const events = previous.events.slice(0, previous.pointer);
  events.push(structuredClone(brushes));
  const next = {...previous, events, pointer: events.length};
  layer.lock = true;
  try {
    // Replace only this level's history in one atomic update.
    const updated = await scene.update({
      [`flags.simplefog.${key}`]: Replacement.create(next)
    });
    if (!updated) throw new Error("Foundry refused to save the fog change.");
    const saved = scene.getFlag("simplefog", key);
    if (saved?.pointer !== next.pointer
        || JSON.stringify(saved.events) !== JSON.stringify(next.events)) {
      throw new Error("The saved fog history differs from the requested update. Check the map before retrying.");
    }
    layer.renderStack({history: saved, stop: saved.pointer});
    layer.updatePerception();
  } finally {
    layer.lock = false;
  }
}

function context() {
  if (!game.user.isGM) throw new Error("Only a GM can manage saved fog areas.");
  if (!canvas.ready || !canvas.scene || !canvas.level || !game.modules.get("simplefog")?.active
      || !canvas.simplefog?.maskTexture || canvas.scene.getFlag("simplefog", "visible") !== true) {
    throw new Error("Open a scene and level with Simple Fog active and visible.");
  }
  const {scene, simplefog: layer, level} = canvas;
  if (layer.lock || layer.historyBuffer.length) throw new Error("Finish the current Simple Fog stroke first.");
  if (layer.getHistoryKey() !== `levelHistory.${level.id}`) {
    throw new Error("Simple Fog is not drawing on the viewed level.");
  }
  if (!foundry.data.operators?.ForcedReplacement) throw new Error("Atomic flag replacement is unavailable.");
  return {scene, layer, level};
}

function areasOf(scene) {
  const areas = scene.getFlag(MODULE, FLAG) ?? [];
  if (!Array.isArray(areas)) throw new Error("Saved fog areas are invalid; nothing was changed.");
  return structuredClone(areas);
}

export function capturedBrushes(before, after) {
  if (after.pointer <= before.pointer
      || JSON.stringify(after.events.slice(0, before.pointer))
        !== JSON.stringify(before.events.slice(0, before.pointer))) {
    throw new Error("Fog history changed or no new strokes were drawn; cannot safely save or restore.");
  }
  const brushes = after.events.slice(before.pointer, after.pointer).flat();
  if (!brushes.length || brushes.some(brush => !brush || !Number.isInteger(brush.shape)
      || ![0, 1, 2, 3].includes(brush.shape))) {
    throw new Error("The recording contains an unsupported or empty fog stroke.");
  }
  return structuredClone(brushes);
}

export function brushesForAction(brushes, action) {
  if (!Array.isArray(brushes) || !brushes.length || !["show", "hide"].includes(action)) {
    throw new Error("The saved area or requested action is invalid.");
  }
  return brushes.map(brush => ({...structuredClone(brush), fill: action === "show" ? 0x000000 : 0xffffff, alpha: 1}));
}

function recordingContext() {
  const current = context();
  if (!recording || current.scene.id !== recording.sceneId || current.level.id !== recording.levelId
      || current.layer.getHistoryKey() !== recording.key) {
    throw new Error("Return to the scene and level where recording began.");
  }
  return current;
}

export async function beginRecording() {
  if (recording) throw new Error("Finish or cancel the current recording first.");
  const {scene, layer, level} = context();
  const confirmed = await foundry.applications.api.DialogV2.confirm({
    window: {title: "Record a fog area"},
    content: `<p>Draw the area using Simple Fog, then open Saved Fog Areas again to save it.</p>
      <p><strong>Drawing changes real fog immediately and can be seen by connected players.</strong>
      Record while players are disconnected. Avoid undo, scene changes and other GMs' fog edits during recording.</p>
      <p>Saving restores the fog to its state before recording. Reloading before saving loses the recording.</p>`,
    rejectClose: false
  });
  if (!confirmed) return;
  const current = context();
  if (current.scene !== scene || current.layer !== layer || current.level.id !== level.id) {
    throw new Error("The viewed scene or level changed.");
  }
  recording = {sceneId: scene.id, levelId: level.id, key: layer.getHistoryKey(), before: historyOf(scene, layer)};
  layer.activate();
  ui.notifications.info("Recording fog strokes. Open Saved Fog Areas again when finished.");
}

async function finishRecording(save) {
  const {scene, layer, level} = recordingContext();
  let name;
  if (save) {
    name = await foundry.applications.api.DialogV2.prompt({
      window: {title: "Save fog area"},
      content: `<p>Save the recorded strokes and restore the fog from before recording.</p>
        <div class="form-group"><label>Name</label><input name="name" maxlength="100" required></div>`,
      ok: {label: "Save and restore fog", callback: (_event, button) => button.form.elements.name.value.trim()},
      rejectClose: false
    });
    if (name === null) return;
    if (!name) throw new Error("Enter a name for the saved area.");
  }
  const current = recordingContext();
  if (current.scene !== scene || current.layer !== layer || current.level.id !== level.id) {
    throw new Error("The viewed scene or level changed.");
  }
  const history = historyOf(scene, layer);
  if (!save && JSON.stringify(history) === JSON.stringify(recording.before)) {
    recording = null;
    ui.notifications.info("Recording discarded; no fog was changed.");
    return;
  }
  const brushes = capturedBrushes(recording.before, history);
  const areas = areasOf(scene);
  if (save && areas.some(area => area.levelId === level.id && area.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error("An area with that name already exists on this level.");
  }
  if (save) areas.push({id: foundry.utils.randomID(), name, levelId: level.id, brushes});
  const replace = foundry.data.operators.ForcedReplacement;
  const changes = {[`flags.simplefog.${recording.key}`]: replace.create(recording.before)};
  if (save) changes[`flags.${MODULE}.${FLAG}`] = replace.create(areas);
  layer.lock = true;
  try {
    const updated = await scene.update(changes);
    if (!updated) throw new Error("Foundry refused the update; the recording is still active.");
    const restored = historyOf(scene, layer);
    if (JSON.stringify(restored) !== JSON.stringify(recording.before)
        || (save && JSON.stringify(areasOf(scene)) !== JSON.stringify(areas))) {
      throw new Error("The saved data did not match the requested update. Check the fog and area list before retrying.");
    }
    recording = null;
    layer.renderStack({history: restored, start: 0, stop: restored.pointer});
    layer.updatePerception();
    ui.notifications.info(save ? `Saved "${name}" and restored the previous fog.` : "Recording discarded; previous fog restored.");
  } finally {
    layer.lock = false;
  }
}

async function chooseArea(action) {
  const {scene, layer, level} = context();
  const areas = areasOf(scene).filter(area => area.levelId === level.id);
  if (!areas.length) throw new Error("There are no saved areas on this scene and level.");
  const options = areas.map(area => `<option value="${foundry.utils.escapeHTML(area.id)}">${foundry.utils.escapeHTML(area.name)}</option>`).join("");
  const id = await foundry.applications.api.DialogV2.prompt({
    window: {title: `${action[0].toUpperCase()}${action.slice(1)} saved fog area`},
    content: `<div class="form-group"><label>Area</label><select name="area">${options}</select></div>
      <p>${action === "hide" ? "Hide covers the entire saved area, including places already explored." :
        action === "show" ? "Show reveals the entire saved area to players." : "Deleting the saved shape does not change fog."}</p>`,
    ok: {label: action[0].toUpperCase() + action.slice(1), callback: (_event, button) => button.form.elements.area.value},
    rejectClose: false
  });
  if (id === null) return;
  const current = context();
  if (current.scene !== scene || current.layer !== layer || current.level.id !== level.id) {
    throw new Error("The viewed scene or level changed.");
  }
  const all = areasOf(scene);
  const area = all.find(entry => entry.id === id && entry.levelId === level.id);
  if (!area) throw new Error("That saved area is no longer available.");
  if (action === "delete") {
    const updated = await scene.update({[`flags.${MODULE}.${FLAG}`]:
      foundry.data.operators.ForcedReplacement.create(all.filter(entry => entry.id !== id))});
    if (!updated) throw new Error("Foundry refused to delete the area.");
    ui.notifications.info(`Deleted saved area "${area.name}".`);
    return;
  }
  await commitReveal(scene, layer, brushesForAction(area.brushes, action), foundry.data.operators.ForcedReplacement);
  ui.notifications.info(`${action === "show" ? "Revealed" : "Hid"} "${area.name}". Simple Fog Undo reverses this action.`);
}

export async function openSavedFogAreas() {
  if (dialogOpen) return;
  dialogOpen = true;
  try {
    context();
    if (recording) recordingContext();
    const buttons = recording ? [
      {action: "save", label: "Save and restore fog"},
      {action: "discard", label: "Discard and restore fog"}
    ] : [
      {action: "record", label: "Record new area"},
      {action: "show", label: "Show area"},
      {action: "hide", label: "Hide area"},
      {action: "delete", label: "Delete area"}
    ];
    const action = await foundry.applications.api.DialogV2.wait({
      window: {title: "Saved Fog Areas"},
      content: recording
        ? "<p>Recording is active. Draw with Simple Fog, then save or discard and restore the previous fog.</p>"
        : "<p>Record Simple Fog strokes as reusable areas for this scene and level.</p>",
      buttons, rejectClose: false
    });
    if (action === "record") await beginRecording();
    else if (action === "save") await finishRecording(true);
    else if (action === "discard") await finishRecording(false);
    else if (["show", "hide", "delete"].includes(action)) await chooseArea(action);
  } catch (error) {
    console.error("Saved Fog Areas:", error);
    ui.notifications.error(`Saved Fog Areas: ${error.message}`, {permanent: true});
  } finally {
    dialogOpen = false;
  }
}

export function registerSavedFogControls() {
  Hooks.on("getSceneControlButtons", controls => {
    if (!game.user.isGM || !controls.simplefog) return;
    controls.simplefog.tools.savedFogAreas = {
      name: "savedFogAreas", title: "Saved Fog Areas", icon: "fa-solid fa-bookmark",
      order: 99, button: true, onChange: () => openSavedFogAreas()
    };
  });
}
