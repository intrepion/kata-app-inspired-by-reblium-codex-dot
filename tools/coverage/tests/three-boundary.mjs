export * from "../../../vendor/three.module.min.js";

export class WebGLRenderer {
  constructor({ canvas }) {
    if (globalThis.strandloomFixture.noWebGL) throw new Error("WebGL unavailable");
    this.canvas = canvas;
  }
  setPixelRatio() {}
  setClearColor() {}
  setSize(width, height) { this.canvas.width = width; this.canvas.height = height; }
  render(scene, camera) { globalThis.strandloomFixture.lastFrame = { scene, camera }; }
}
