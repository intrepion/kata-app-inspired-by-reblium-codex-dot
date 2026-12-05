import test from "node:test";
import assert from "node:assert/strict";
import { resolveObjectURL } from "node:buffer";
import { editor } from "./editor-fixture.mjs";
import { createProject } from "../../../src/groom.js";

const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

test("without WebGL, damaged saves are recoverable and project and OBJ backups still work", async (t) => {
  const ui = editor(true);
  const timeout = globalThis.setTimeout;
  const downloads = [];
  t.mock.method(globalThis, "setTimeout", (fn, delay, ...args) => {
    const timer = timeout(fn, delay, ...args);
    return delay === 60000 ? timer.unref() : timer;
  });
  t.mock.method(ui.window.HTMLAnchorElement.prototype, "click", function () {
    downloads.push({ name: this.download, href: this.href });
  });
  try {
    localStorage.setItem("kata-strandloom-v1", "{broken");
    await import("../../../src/app.js");
    const { q, click, event, change, project, finishDialog } = ui;
    assert.equal(q("#webgl-error").hidden, false);
    assert.equal(q("#png").disabled, true);
    assert.match(q("#status").textContent, /Could not restore local data/);
    click('[data-zoom=".4"]');
    click('[data-view="front"]');
    q("#canvas").dispatchEvent(new ui.window.WheelEvent("wheel", { deltaY: -10 }));
    ui.pointer("pointerdown", 400, 200);
    ui.pointer("pointermove", 412, 201);
    ui.key(q("#canvas"), "ArrowRight");

    const file = q("#file-input");
    const upload = (fileLike) => {
      Object.defineProperty(file, "files", { configurable: true, value: fileLike ? [fileLike] : [] });
      event("#file-input", "change");
    };
    click("#open");
    upload(null);
    upload({ size: 9 * 1024 * 1024, text: async () => assert.fail("must not read oversized file") });
    await flush();
    assert.match(q("#status").textContent, /8 MB/);
    upload({ size: 2, text: async () => "{}" });
    await flush();
    assert.match(q("#status").textContent, /Could not open project/);
    const known = { ...createProject("coils"), density: 200, name: "Safe backup" };
    const knownText = JSON.stringify(known);
    upload({ size: knownText.length, text: async () => knownText });
    await flush();
    assert.equal(q("#dialog").open, true);
    await finishDialog("cancel");
    assert.equal(localStorage.getItem("kata-strandloom-v1"), "{broken");
    upload({ size: knownText.length, text: async () => knownText });
    await flush();
    await finishDialog("ok");
    assert.equal(project().style, "coils");

    click("#save");
    click("#obj");
    assert.deepEqual(downloads.map(file => file.name), ["Safe-backup.strandloom.json", "Safe-backup.obj"]);
    assert.equal(JSON.parse(await resolveObjectURL(downloads[0].href).text()).name, "Safe backup");
    assert.match(await resolveObjectURL(downloads[1].href).text(), /^v /m);
    for (const file of downloads) URL.revokeObjectURL(file.href);

    t.mock.method(ui.window.Storage.prototype, "setItem", () => { throw new Error("storage full"); });
    change("#project-name", "Temporary working name", "input");
    assert.match(q("#save-status").textContent, /Autosave unavailable/);
    assert.match(q("#status").textContent, /Save a project backup/);
    assert.equal(project().name, "Safe backup");
  } finally {
    ui.close();
  }
});
