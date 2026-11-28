import {mkdir,copyFile,cp} from 'node:fs/promises';
await mkdir('dist/src',{recursive:true});await mkdir('dist/vendor',{recursive:true});
for(const f of ['index.html','styles.css','favicon.svg','app.json','LICENSE'])await copyFile(f,'dist/'+f);
for(const f of ['src/app.js','src/groom.js','src/view.js','vendor/README.md','vendor/THREE-LICENSE.txt','vendor/three.core.min.js','vendor/three.module.min.js'])await copyFile(f,'dist/'+f);
await cp('docs/screenshots','dist/docs/screenshots',{recursive:true});
console.log('Built static app in dist. No network or build dependencies.');
