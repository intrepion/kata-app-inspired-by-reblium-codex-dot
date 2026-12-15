import test from 'node:test';
import assert from 'node:assert/strict';
import {editor} from './editor-fixture.mjs';

test('first launch is editable with no autosave and respects layer count limits',async()=>{
 const u=editor();
 try{
  const {q,click,change,project}=u;
  assert.equal(project(),null);
  await import('../../../src/app.js');
  assert.equal(document.body.dataset.ready,'true');
  assert.doesNotMatch(q('#status').textContent,/Restored|Could not restore/);
  change('#density','200');
  assert.equal(q('#delete-layer').disabled,true);
  for(let i=0;i<7;i++)click('#add-layer');
  assert.equal(project().layers.length,8);
  assert.equal(q('#add-layer').disabled,true);
  click('[data-tool="orbit"]');
  assert.match(q('#tool-hint').textContent,/Drag to orbit/);
 }finally{u.close();}
});
