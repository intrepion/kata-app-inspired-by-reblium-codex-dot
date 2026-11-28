import { PRESETS, createProject, generate, compose, applyBrush, validate, exportOBJ, History, clamp } from './groom.js';
import { Studio } from './view.js';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], KEY = 'kata-strandloom-v1';
let project = createProject(), base, cur, studio, tool = 'orbit', drag = null, history = new History(), bootNotice = '';
try {
    const saved = localStorage.getItem(KEY);
    if (saved) {
        project = validate(JSON.parse(saved));
        bootNotice = 'Restored your last local groom.';
    }
}
catch {
    bootNotice = 'Could not restore local data. Open a saved project backup.';
}
const status = (t) => $('#status').textContent = t;
function saveLocal() { try {
    localStorage.setItem(KEY, JSON.stringify(project));
    $('#save-status').textContent = 'Saved in this browser';
}
catch {
    $('#save-status').textContent = 'Autosave unavailable';
    status('Browser storage is unavailable or full. Save a project backup.');
} }
function snapshot() { return structuredClone(project); }
function record(old) { history.push(old); saveLocal(); syncHistory(); }
function syncHistory() { $('#undo').disabled = !history.past.length; $('#redo').disabled = !history.future.length; }
function rebuild() { base = generate(project); render(); }
function render() { cur = compose(project, base); studio?.update(project, cur); syncUI(); }
function syncUI() {
    $('#project-name').value = project.name;
    $('#style-name').textContent = PRESETS[project.style].name;
    $('#strand-count').textContent = `${project.density.toLocaleString()} STRANDS · ${project.layers.filter(l => l.visible).length} LAYERS`;
    $$('.preset').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.style === project.style)));
    for (const k of ['length', 'volume', 'curl', 'density', 'width']) {
        const el = $(`#${k}`);
        if (el) {
            el.value = String(project[k]);
            $(`#${k}-out`).textContent = format(k, project[k]);
        }
    }
    $('#root').value = project.root;
    $('#tip').value = project.tip;
    $('#layers').replaceChildren();
    for (const l of project.layers) {
        let row = document.createElement('div');
        row.className = 'layer-row' + (l.id === project.activeLayer ? ' active' : '');
        let check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = l.visible;
        check.setAttribute('aria-label', `Show ${l.name}`);
        check.onchange = () => { let old = snapshot(); l.visible = check.checked; record(old); render(); };
        let button = document.createElement('button');
        button.textContent = l.name;
        button.setAttribute('aria-pressed', String(l.id === project.activeLayer));
        button.onclick = () => { project.activeLayer = l.id; saveLocal(); syncUI(); };
        let count = document.createElement('small');
        count.textContent = Object.keys(l.offsets).length + ' edited';
        row.append(check, button, count);
        $('#layers').append(row);
    }
    $('#add-layer').disabled = project.layers.length >= 8;
    $('#delete-layer').disabled = project.layers.length < 2;
    syncHistory();
}
function format(k, v) { return k === 'density' ? String(v) : k === 'width' ? `${Math.round(v * 10000) / 10}` : k === 'length' ? `${Number(v).toFixed(2)}×` : `${Math.round(v * 100)}%`; }
function modal(title, text, { input, ok = 'Continue', cancel = true, html = false } = {}) { return new Promise(resolve => { if ($('#dialog').open) {
    resolve(null);
    return;
} $('#dialog-content').replaceChildren(); let h = document.createElement('h2'); h.textContent = title; let p = document.createElement('div'); if (html)
    p.innerHTML = text;
else {
    let para = document.createElement('p');
    para.textContent = text;
    p.append(para);
} $('#dialog-content').append(h, p); if (input !== undefined) {
    let field = document.createElement('input');
    field.id = 'dialog-input';
    field.value = input;
    field.maxLength = 40;
    field.setAttribute('aria-label', 'Layer name');
    $('#dialog-content').append(field);
} $('#confirm-dialog').textContent = ok; $('#cancel-dialog').hidden = !cancel; $('#dialog').returnValue = ''; $('#dialog').onclose = () => { resolve($('#dialog').returnValue === 'ok' ? (input !== undefined ? $('#dialog-input').value : true) : null); }; $('#dialog').showModal(); if (input !== undefined)
    $('#dialog-input').focus(); }); }
async function changeBase(changes) { const dirty = project.layers.some(l => Object.keys(l.offsets).length); if (dirty && !await modal('Rebuild the base?', 'This replaces your brush layers. The change can be undone. Save a project backup to keep a separate version.', { ok: 'Rebuild' })) {
    syncUI();
    return;
} const old = snapshot(); Object.assign(project, changes); project.layers = [{ id: 1, name: 'Finishing strokes', visible: true, offsets: {} }]; project.activeLayer = 1; record(old); rebuild(); status('Base rebuilt. Your previous groom is available with Undo.'); }
const icon = (kind) => { let hair = kind === 'bob' ? '<path d="M28 64V32C28 6 72 6 72 32V64L60 57V36Q45 34 38 27L38 58Z"/>' : kind === 'coils' ? '<path d="M25 42Q12 34 23 25Q18 9 35 12Q43 0 52 12Q70 4 74 20Q89 25 77 39L69 43Q70 23 50 26Q30 22 32 43Z"/>' : kind === 'crest' ? '<path d="M30 41Q28 11 43 6L48 15L55 3L63 12L67 6Q77 21 70 40L62 30Q46 30 37 35Z"/>' : '<path d="M29 41Q22 15 43 12Q66 1 76 22L67 25L72 29Q45 36 38 27L33 43Z"/>'; return `<svg viewBox="0 0 100 80" aria-hidden="true"><path d="M26 80Q28 67 43 66V57H57V66Q74 68 76 80" fill="#999d8e"/><ellipse cx="50" cy="42" rx="20" ry="26" fill="#b7b8aa"/><g fill="#d4bb8f" stroke="#b79a6d" stroke-width="1.5">${hair}</g></svg>`; };
for (const [id, p] of Object.entries(PRESETS)) {
    let b = document.createElement('button');
    b.className = 'preset';
    b.dataset.style = id;
    b.innerHTML = icon(id) + `<b>${p.name}</b>`;
    b.setAttribute('aria-label', `Load ${p.name} preset`);
    b.onclick = () => changeBase({ style: id, length: p.length, curl: p.curl, volume: p.volume });
    $('#presets').append(b);
}
for (const [id, name, min, max, step] of [['length', 'Length', .15, 1.8, .01], ['volume', 'Volume', 0, .65, .01], ['curl', 'Curl', 0, 1, .01], ['density', 'Strand count', 200, 1800, 100], ['width', 'Thickness', .001, .008, .0005]]) {
    let label = document.createElement('label');
    label.className = 'range-label';
    label.innerHTML = `${name} <output id="${id}-out"></output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" aria-label="${name}">`;
    $('#shape-controls').append(label);
    let el = $(`#${id}`);
    el.oninput = () => { $(`#${id}-out`).textContent = format(id, +el.value); };
    el.onchange = () => { if (id === 'width') {
        let old = snapshot();
        project.width = +el.value;
        record(old);
        render();
    }
    else
        changeBase({ [id]: +el.value }); };
}
for (const id of ['root', 'tip'])
    $(`#${id}`).onchange = () => { let old = snapshot(); project[id] = $(`#${id}`).value; record(old); render(); };
$$('[data-colors]').forEach(b => b.onclick = () => { let old = snapshot(); [project.root, project.tip] = b.dataset.colors.split(','); record(old); render(); });
let nameBefore = null;
$('#project-name').onfocus = () => { nameBefore = snapshot(); };
$('#project-name').oninput = () => { project.name = $('#project-name').value.trim() || 'Untitled groom'; saveLocal(); };
const finishName = () => { if (nameBefore && nameBefore.name !== project.name) {
    history.push(nameBefore);
    syncHistory();
} nameBefore = null; $('#project-name').value = project.name; };
$('#project-name').onchange = finishName;
$('#project-name').onblur = finishName;
function setPanel(id) { $$('[data-panel]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.panel === id))); $('#shape-panel').hidden = id !== 'shape'; $('#brush-panel').hidden = id !== 'brush'; }
$$('[data-panel]').forEach(b => b.onclick = () => setPanel(b.dataset.panel));
$$('[data-zoom]').forEach(b => b.onclick = () => { if (!studio)
    return; studio.distance = clamp(studio.distance + Number(b.dataset.zoom), 3.2, 8); studio.updateCamera(); });
function setTool(value) { tool = value; $$('[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === tool))); $('#tool-hint').textContent = tool === 'orbit' ? 'Drag to orbit · Scroll to zoom' : tool === 'length' ? 'Drag up to grow · Down to shorten · Alt to orbit' : 'Drag on hair · Shift to smooth · Alt to orbit'; if (tool !== 'orbit')
    setPanel('brush'); $('#brush-cursor').hidden = true; }
$$('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
$$('[data-view]').forEach(b => b.onclick = () => studio?.frame(b.dataset.view));
for (const id of ['radius', 'strength', 'lock'])
    $(`#${id}`).oninput = () => { $(`#${id}-out`).textContent = $(`#${id}`).value + (id === 'radius' ? ' px' : '%'); };
function travel(which) { project = history[which](project); saveLocal(); rebuild(); status(which === 'undo' ? 'Undid the last edit.' : 'Redid the edit.'); }
$('#undo').onclick = () => travel('undo');
$('#redo').onclick = () => travel('redo');
$('#add-layer').onclick = () => { if (project.layers.length >= 8)
    return; let old = snapshot(), id = Math.max(...project.layers.map(l => l.id)) + 1; project.layers.push({ id, name: `Groom layer ${id}`, visible: true, offsets: {} }); project.activeLayer = id; record(old); syncUI(); status('Added an empty layer. Brush strokes will go here.'); };
$('#rename-layer').onclick = async () => { let l = project.layers.find(l => l.id === project.activeLayer), name = await modal('Name this layer', 'A short label makes comparison easier.', { input: l.name, ok: 'Rename' }); if (typeof name === 'string' && name.trim()) {
    let old = snapshot();
    l.name = name.trim();
    record(old);
    syncUI();
} };
$('#clear-layer').onclick = async () => { let l = project.layers.find(l => l.id === project.activeLayer); if (!Object.keys(l.offsets).length) {
    status('This layer is already empty.');
    return;
} if (await modal('Clear this layer?', `Remove brush edits from “${l.name}”? Undo can restore them.`, { ok: 'Clear layer' })) {
    let old = snapshot();
    l.offsets = {};
    record(old);
    render();
} };
$('#delete-layer').onclick = async () => { if (project.layers.length < 2)
    return; let l = project.layers.find(l => l.id === project.activeLayer); if (await modal('Delete this layer?', `Remove “${l.name}” and its edits? Undo can restore them.`, { ok: 'Delete layer' })) {
    let old = snapshot();
    project.layers = project.layers.filter(x => x.id !== l.id);
    project.activeLayer = project.layers[0].id;
    record(old);
    render();
} };
function download(data, name, type) { let a = document.createElement('a'), url = typeof data === 'string' && data.startsWith('data:') ? data : URL.createObjectURL(new Blob([data], { type })); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); if (url.startsWith('blob:'))
    setTimeout(() => URL.revokeObjectURL(url), 60000); status('Download requested. Check your browser’s downloads.'); }
const filename = () => project.name.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'strandloom';
$('#save').onclick = () => download(JSON.stringify(project, null, 2), filename() + '.strandloom.json', 'application/json');
$('#png').onclick = () => { if (studio)
    download(studio.png(), filename() + '.png', 'image/png'); };
$('#obj').onclick = () => download(exportOBJ(project, cur), filename() + '.obj', 'text/plain');
$('#open').onclick = () => { $('#file-input').value = ''; $('#file-input').click(); };
$('#file-input').onchange = async (e) => { const f = e.target.files[0]; if (!f)
    return; try {
    if (f.size > 8 * 1024 * 1024)
        throw Error('Project limit is 8 MB.');
    const candidate = validate(JSON.parse(await f.text()));
    if (!await modal('Open this project?', `Replace the current groom with “${candidate.name}”? Undo will restore this session.`, { ok: 'Open project' }))
        return;
    let old = snapshot();
    project = candidate;
    record(old);
    rebuild();
    status('Opened project. It stays in this browser.');
}
catch (err) {
    status('Could not open project: ' + err.message);
} };
$('#about').onclick = () => modal('A small studio for strands.', `<p>Kata Strandloom is an original learning project inspired by <a href="https://app.reblium.com/web/docs/grooming.html" target="_blank" rel="noreferrer">Reblium’s grooming workflow</a>. No affiliation or copied Reblium code or assets.</p><p>This is a stylized, procedural hair study on an original mannequin. It is not a photoreal human generator, salon simulator, or production groom system. It has no MetaHuman, facial rig, hair cards, Alembic or FBX support.</p><p>Hair is editable 3D geometry. OBJ exports hair polylines only, in arbitrary units; color and the mannequin are not included. Thickness is a relative visual control, not a calibrated real-world measurement.</p><p>Browser autosave is best effort. Download project backups. Undo history does not survive reload. WebGL 2 is required for the preview.</p>`, { ok: 'Back to the studio', cancel: false, html: true });
try {
    studio = new Studio($('#canvas'));
}
catch (err) {
    $('#webgl-error').hidden = false;
    $('#png').disabled = true;
    status('WebGL preview unavailable. Project editing and backups still work.');
}
function coords(e) { let r = $('#canvas').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
$('#canvas').onpointerdown = e => { if (!studio || e.button > 0)
    return; const [x, y] = coords(e); let orbit = tool === 'orbit' || e.altKey; if (!orbit && !project.layers.find(l => l.id === project.activeLayer)?.visible) {
    status('Show the selected layer before grooming.');
    return;
} drag = { id: e.pointerId, x, y, orbit, before: snapshot(), changed: false }; $('#canvas').setPointerCapture(e.pointerId); e.preventDefault(); };
$('#canvas').onpointermove = e => { if (!studio)
    return; const [x, y] = coords(e), rad = +$('#radius').value, cursor = $('#brush-cursor'); cursor.hidden = tool === 'orbit' || e.altKey; cursor.style.width = cursor.style.height = rad * 2 + 'px'; cursor.style.left = x + 'px'; cursor.style.top = y + 'px'; if (!drag || drag.id !== e.pointerId)
    return; let dx = x - drag.x, dy = y - drag.y; if (drag.orbit) {
    studio.yaw -= dx * .009;
    studio.pitch = clamp(studio.pitch + dy * .007, -.65, .85);
    studio.updateCamera();
}
else {
    let lock = +$('#lock').value / 100, hits = studio.hits(x, y, rad, lock);
    let count = applyBrush(project, cur, hits, { tool: e.shiftKey ? 'smooth' : tool, delta: studio.screenDelta(dx, dy), strength: +$('#strength').value / 100, lock, symmetry: $('#symmetry').checked, scale: clamp(1 - dy * .012, .8, 1.2) });
    if (count) {
        drag.changed = true;
        cur = compose(project, base);
        studio.update(project, cur);
        status(`Shaping ${count} strands · ${project.layers.find(l => l.id === project.activeLayer).name}`);
    }
} drag.x = x; drag.y = y; };
function endStroke(cancel = false) { if (!drag)
    return; const d = drag; drag = null; if (cancel && d.changed) {
    project = d.before;
    render();
    status('Interrupted stroke cancelled.');
}
else if (d.changed) {
    record(d.before);
    syncUI();
    status('Groom stroke saved. Undo is available.');
} }
$('#canvas').onpointerup = () => endStroke();
$('#canvas').onpointercancel = () => endStroke(true);
$('#canvas').onlostpointercapture = () => endStroke(true);
$('#canvas').onpointerleave = () => { $('#brush-cursor').hidden = true; };
$('#canvas').addEventListener('wheel', e => { if (!studio)
    return; e.preventDefault(); studio.distance = clamp(studio.distance + e.deltaY * .004, 3.2, 8); studio.updateCamera(); }, { passive: false });
$('#canvas').onkeydown = e => { if (!studio)
    return; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '-'].includes(e.key)) {
    e.preventDefault();
    if (e.key === 'ArrowLeft')
        studio.yaw -= .12;
    if (e.key === 'ArrowRight')
        studio.yaw += .12;
    if (e.key === 'ArrowUp')
        studio.pitch = clamp(studio.pitch + .1, -.65, .85);
    if (e.key === 'ArrowDown')
        studio.pitch = clamp(studio.pitch - .1, -.65, .85);
    if (e.key === '+')
        studio.distance = clamp(studio.distance - .2, 3.2, 8);
    if (e.key === '-')
        studio.distance = clamp(studio.distance + .2, 3.2, 8);
    studio.updateCamera();
} };
window.addEventListener('keydown', e => { if ($('#dialog').open || e.target.matches('input,textarea'))
    return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    endStroke();
    travel(e.shiftKey ? 'redo' : 'undo');
} if (e.key === 'Escape')
    endStroke(true); });
window.addEventListener('blur', () => endStroke(true));
rebuild();
if (bootNotice)
    status(bootNotice);
document.body.dataset.ready = 'true';
