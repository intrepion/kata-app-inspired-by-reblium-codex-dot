import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./editor-fixture.mjs";
import { createProject, generate } from "../../../src/groom.js";
import { Vector3 } from "../../../vendor/three.module.min.js";

test("keyboard, camera, brush and layer actions preserve undo and local backups", async () => {
  const ui = editor();
  try {
    localStorage.setItem("kata-strandloom-v1", JSON.stringify({ ...createProject(), density: 200 }));
    await import("../../../src/app.js");
    const { q, click, canvas, pointer, key, change, event, dialog, finishDialog, project } = ui;
    assert.equal(document.body.dataset.ready, "true");
    assert.match(q("#status").textContent, /Restored/);
    assert.equal(q("#webgl-error").hidden, true);

    const defaults = project();
    const camera = () => globalThis.strandloomFixture.lastFrame.camera;
    click('[data-view="front"]');
    assert.ok(Math.abs(camera().position.x) < 1e-8);
    click('[data-view="side"]');
    assert.ok(camera().position.x > 5);
    click('[data-view="back"]');
    assert.ok(camera().position.z < -5);
    click('[data-view="hero"]');
    click('[data-zoom="-.4"]');
    for (const k of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-", "Tab"]) key(canvas, k);
    canvas.dispatchEvent(new ui.window.WheelEvent("wheel", { deltaY: 22, cancelable: true }));
    pointer("pointermove", 400, 200, { id: 2 });
    assert.equal(q("#brush-cursor").hidden, true);
    pointer("pointerdown", 400, 200);
    pointer("pointermove", 420, 210);
    pointer("pointerup", 420, 210);
    assert.equal(project().density, defaults.density);

    click("#add-layer");
    const fresh = project().activeLayer;
    click("#rename-layer");
    assert.equal(dialog.open, true);
    click("#about");
    assert.match(q("#dialog-content").textContent, /Name this layer/);
    await finishDialog("ok", "  Detail pass  ");
    assert.equal(project().layers.find(layer => layer.id === fresh).name, "Detail pass");
    click("#clear-layer");
    assert.match(q("#status").textContent, /already empty/);
    const checkbox = q('[aria-label="Show Detail pass"]');
    checkbox.checked = false; event('[aria-label="Show Detail pass"]', "change");
    click('[data-tool="comb"]');
    pointer("pointerdown", 400, 200);
    assert.match(q("#status").textContent, /Show the selected layer/);
    q('[aria-label="Show Detail pass"]').checked = true;
    event('[aria-label="Show Detail pass"]', "change");
    change("#radius", 160, "input"); change("#strength", 95, "input"); change("#lock", 0, "input");
    q("#symmetry").checked = false;
    click('[data-view="front"]');
    const strand = generate(project()).find(sample => sample[0][2] > .35);
    const projected = new Vector3(...strand[6]).project(camera());
    const x = (projected.x + 1) * 400, y = (1 - projected.y) * 300;
    pointer("pointerdown", x, y, { button: 2 });
    pointer("pointerdown", x, y);
    pointer("pointermove", x + 8, y - 5, { id: 2 });
    pointer("pointermove", x + 12, y - 8);
    pointer("pointerup", x + 12, y - 8);
    assert.match(q("#status").textContent, /Groom stroke saved/);
    const edited = project();
    assert.ok(Object.keys(edited.layers[1].offsets).length > 0);

    click('[data-tool="length"]');
    pointer("pointerdown", x, y);
    pointer("pointermove", x + 4, y - 12);
    pointer("pointercancel", x + 4, y - 12);
    assert.match(q("#status").textContent, /Interrupted stroke cancelled/);
    assert.deepEqual(project(), edited);
    pointer("pointerdown", x, y, { altKey: true });
    pointer("pointermove", x + 4, y - 2, { altKey: true });
    pointer("lostpointercapture", x + 4, y - 2);
    pointer("pointerleave", x, y);
    assert.equal(q("#brush-cursor").hidden, true);

    click('[data-style="bob"]');
    await finishDialog("cancel");
    assert.deepEqual(project(), edited);
    click("#clear-layer");
    await finishDialog("ok");
    assert.deepEqual(project().layers[1].offsets, {});
    click("#undo");
    assert.deepEqual(project(), edited);
    key(canvas, "z", { ctrlKey: true, shiftKey: true });
    assert.deepEqual(project().layers[1].offsets, {});
    click("#delete-layer");
    await finishDialog("ok");
    assert.equal(project().layers.length, 1);

    click('[data-style="bob"]');
    assert.equal(project().style, "bob");
    for (const [name, value] of [["width", ".005"], ["volume", ".3"]]) {
      change("#" + name, value, "input");
      event("#" + name, "change");
    }
    change("#root", "#123456");
    change("#tip", "#abcdef");
    click("[data-colors]");
    assert.equal(q("#root").value, "#342827");
    const nameField = q("#project-name");
    nameField.focus();
    change("#project-name", "  Moon Garden  ", "input");
    event("#project-name", "change");
    assert.equal(project().name, "Moon Garden");
    click("#undo"); click("#redo");
    assert.equal(project().name, "Moon Garden");
    click("#about");
    assert.equal(q("#cancel-dialog").hidden, true);
    await finishDialog("ok");
  } finally {
    ui.close();
  }
});
