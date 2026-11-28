import * as T from '../vendor/three.module.min.js';
import { SEGMENTS } from './groom.js';
export class Studio {
    constructor(canvas) { this.canvas = canvas; this.renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.setClearColor(0x242b29); this.renderer.outputColorSpace = T.SRGBColorSpace; this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.25; this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(34, 1, .05, 50); this.yaw = .32; this.pitch = .12; this.distance = 5.8; this.target = new T.Vector3(0, 1.28, 0); this.scene.add(new T.HemisphereLight(0xe9f4f4, 0x5c5141, 2.1)); for (const [c, i, x, y, z] of [[0xffeddb, 3, -3, 5, 4], [0xc9e5ff, 2, 4, 3, -2], [0xe6ecbd, 1, 0, 3, 5]]) {
        let l = new T.DirectionalLight(c, i);
        l.position.set(x, y, z);
        this.scene.add(l);
    } this.buildHead(); this.updateCamera(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement); this.resize(); }
    buildHead() { let mat = new T.MeshStandardMaterial({ color: 0xbabbb3, roughness: .68, metalness: .04 }); this.head = new T.Group(); const mesh = (geo, pos, scale, material = mat) => { let o = new T.Mesh(geo, material); o.position.set(...pos); o.scale.set(...scale); this.head.add(o); return o; }; let g = new T.SphereGeometry(1, 64, 48), p = g.attributes.position; for (let i = 0; i < p.count; i++) {
        let y = p.getY(i);
        p.setX(i, p.getX(i) * (y < -.25 ? 1 - (-y - .25) * .25 : 1));
    } g.computeVertexNormals(); mesh(g, [0, 1.38, 0], [.638, .843, .593]); mesh(new T.CylinderGeometry(.22, .3, .65, 48), [0, .57, -.035], [1, 1, 1]); mesh(new T.SphereGeometry(1, 48, 24), [0, .16, -.03], [.91, .32, .42]); for (const s of [-1, 1]) {
        mesh(new T.SphereGeometry(1, 24, 18), [s * .635, 1.32, .005], [.09, .17, .10]);
        mesh(new T.SphereGeometry(1, 32, 16), [s * .25, 1.5, .53], [.14, .057, .06]);
    } mesh(new T.SphereGeometry(1, 24, 24), [0, 1.39, .566], [.065, .17, .09]); mesh(new T.SphereGeometry(1, 24, 16), [0, 1.29, .625], [.085, .065, .08]); mesh(new T.SphereGeometry(1, 32, 16), [0, 1.115, .532], [.16, .033, .05]); mesh(new T.SphereGeometry(1, 32, 16), [0, 1.07, .535], [.13, .029, .043]); this.scene.add(this.head); let floor = new T.Mesh(new T.CylinderGeometry(.78, .81, .035, 80), new T.MeshStandardMaterial({ color: 0x343c36, roughness: 1 })); floor.position.y = -.16; this.scene.add(floor); }
    resize() { let r = this.canvas.parentElement.getBoundingClientRect(); this.width = r.width; this.height = r.height; this.renderer.setSize(r.width, r.height, false); this.camera.aspect = r.width / r.height; this.camera.updateProjectionMatrix(); this.draw(); }
    updateCamera() { this.camera.position.set(Math.sin(this.yaw) * Math.cos(this.pitch) * this.distance, this.target.y + Math.sin(this.pitch) * this.distance, Math.cos(this.yaw) * Math.cos(this.pitch) * this.distance); this.camera.lookAt(this.target); this.camera.updateMatrixWorld(); this.draw(); }
    frame(view) { if (view === 'front') {
        this.yaw = 0;
        this.pitch = 0;
    } if (view === 'side') {
        this.yaw = Math.PI / 2;
        this.pitch = .06;
    } if (view === 'back') {
        this.yaw = Math.PI;
        this.pitch = .05;
    } if (view === 'hero') {
        this.yaw = .32;
        this.pitch = .12;
    } this.distance = 5.8; this.updateCamera(); }
    update(p, strands) {
        this.strands = strands;
        this.project = p;
        this.updateScalp(p);
        if (this.hair) {
            this.scene.remove(this.hair);
            this.hair.geometry.dispose();
            this.hair.material.dispose();
        }
        const positions = [], colors = [], indices = [], root = new T.Color(p.root), tip = new T.Color(p.tip), a = new T.Vector3(), b = new T.Vector3(), dir = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), up = new T.Vector3(0, 1, 0);
        let ix = 0;
        for (let si = 0; si < strands.length; si++) {
            let s = strands[si], variation = .77 + ((si * 23) % 41) / 100;
            for (let j = 0; j < s.length; j++) {
                a.fromArray(s[j]);
                b.fromArray(s[Math.min(j + 1, SEGMENTS)]);
                if (j === SEGMENTS)
                    dir.copy(a).sub(new T.Vector3().fromArray(s[j - 1]));
                else
                    dir.copy(b).sub(a);
                dir.normalize();
                if (Math.abs(dir.y) > .95)
                    up.set(1, 0, 0);
                else
                    up.set(0, 1, 0);
                u.crossVectors(dir, up).normalize();
                v.crossVectors(dir, u).normalize();
                let radius = p.width * (1 - .82 * j / SEGMENTS), c = root.clone().lerp(tip, j / SEGMENTS).multiplyScalar(variation);
                for (let k = 0; k < 4; k++) {
                    let angle = k * Math.PI / 2;
                    positions.push(a.x + radius * (u.x * Math.cos(angle) + v.x * Math.sin(angle)), a.y + radius * (u.y * Math.cos(angle) + v.y * Math.sin(angle)), a.z + radius * (u.z * Math.cos(angle) + v.z * Math.sin(angle)));
                    colors.push(c.r, c.g, c.b);
                }
                if (j < SEGMENTS)
                    for (let k = 0; k < 4; k++) {
                        let n = (k + 1) % 4;
                        indices.push(ix + k, ix + n, ix + k + 4, ix + n, ix + n + 4, ix + k + 4);
                    }
                ix += 4;
            }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
        g.setIndex(indices);
        g.computeVertexNormals();
        this.hair = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .37, metalness: .08, side: T.DoubleSide }));
        this.scene.add(this.hair);
        this.draw();
    }
    updateScalp(p) { if (this.scalp) {
        this.scene.remove(this.scalp);
        this.scalp.geometry.dispose();
        this.scalp.material.dispose();
    } const vertices = [], indices = [], rows = 24, cols = 80; for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
            let theta = i / cols * Math.PI * 2, front = Math.cos(theta), max = front > 0 ? 1.1 + (1 - front) * .55 : 1.65 - front * .23, phi = j / rows * max;
            vertices.push(.647 * Math.sin(phi) * Math.sin(theta), 1.38 + .851 * Math.cos(phi), .602 * Math.sin(phi) * Math.cos(theta));
            if (j < rows && i < cols) {
                let a = j * (cols + 1) + i, b = a + cols + 1;
                indices.push(a, b, a + 1, b, b + 1, a + 1);
            }
        } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3)); g.setIndex(indices); g.computeVertexNormals(); this.scalp = new T.Mesh(g, new T.MeshStandardMaterial({ color: p.root, roughness: .92, side: T.DoubleSide })); this.scene.add(this.scalp); }
    draw() { if (this.renderer && this.camera)
        this.renderer.render(this.scene, this.camera); }
    hits(x, y, radius, lock) { const hits = [], tmp = new T.Vector3(), normal = new T.Vector3(), toCamera = new T.Vector3(); for (let i = 0; i < this.strands.length; i++) {
        const s = this.strands[i], root = s[0];
        normal.set(root[0] / (.653 * .653), (root[1] - 1.38) / (.858 * .858), root[2] / (.608 * .608));
        toCamera.copy(this.camera.position).sub(new T.Vector3(...root));
        if (normal.dot(toCamera) < 0)
            continue;
        let dist = Infinity;
        for (let j = Math.max(1, Math.ceil(lock * SEGMENTS)); j <= SEGMENTS; j++) {
            tmp.fromArray(s[j]).project(this.camera);
            let px = (tmp.x + 1) * this.width / 2, py = (1 - tmp.y) * this.height / 2;
            dist = Math.min(dist, Math.hypot(px - x, py - y));
        }
        if (dist < radius)
            hits.push({ index: i, weight: (1 - dist / radius) ** 1.5 });
    } return hits; }
    screenDelta(dx, dy) { let right = new T.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion), scale = 2 * this.distance * Math.tan(17 * Math.PI / 180) / this.height; return right.multiplyScalar(dx * scale).add(up.multiplyScalar(-dy * scale)).toArray(); }
    png() { this.draw(); return this.canvas.toDataURL('image/png'); }
}
