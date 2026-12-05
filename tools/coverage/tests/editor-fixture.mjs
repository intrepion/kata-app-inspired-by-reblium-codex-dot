import fs from "node:fs";
import { JSDOM } from "jsdom";

export function editor(noWebGL = false) {
  const { window } = new JSDOM(fs.readFileSync(new URL("../../../index.html", import.meta.url), "utf8"), {
    url: "http://127.0.0.1/",
  });
  const restore = new Map();
  const globals = {
    window, document: window.document, localStorage: window.localStorage,
    devicePixelRatio: 1.5, ResizeObserver: class { observe() {} },
    strandloomFixture: { noWebGL, lastFrame: null },
  };
  for (const [key, value] of Object.entries(globals)) {
    restore.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  const q = (selector) => window.document.querySelector(selector);
  const click = (selector) => q(selector).click();
  const canvas = q("#canvas"), dialog = q("#dialog");
  const box = () => ({ x: 0, y: 0, left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600 });
  canvas.parentElement.getBoundingClientRect = box;
  canvas.getBoundingClientRect = box;
  canvas.setPointerCapture = () => {};
  canvas.toDataURL = () => "data:image/png;base64,AA==";
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = (value) => {
    dialog.returnValue = value;
    dialog.open = false;
    dialog.dispatchEvent(new window.Event("close"));
  };
  const event = (selector, type) => q(selector).dispatchEvent(new window.Event(type, { bubbles: true }));
  const pointer = (type, x, y, { id = 1, button = 0, altKey = false, shiftKey = false } = {}) => {
    const mouse = new window.MouseEvent(type, { clientX: x, clientY: y, button, altKey, shiftKey, bubbles: true, cancelable: true });
    Object.defineProperty(mouse, "pointerId", { value: id });
    return canvas.dispatchEvent(mouse);
  };
  const key = (target, value, options = {}) =>
    target.dispatchEvent(new window.KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true, ...options }));
  const finishDialog = async (value, input) => {
    if (input !== undefined) q("#dialog-input").value = input;
    dialog.close(value);
    await Promise.resolve();
    await Promise.resolve();
  };
  const project = () => JSON.parse(window.localStorage.getItem("kata-strandloom-v1"));
  const change = (selector, value, type = "change") => { q(selector).value = value; event(selector, type); };
  return { window, q, click, canvas, dialog, event, pointer, key, finishDialog, project, change,
    close() {
      window.close();
      for (const [name, descriptor] of restore) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else delete globalThis[name];
      }
    },
  };
}
