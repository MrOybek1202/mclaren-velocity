import {copyFile,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.dirname(fileURLToPath(import.meta.url));
const output=path.resolve(root,'dist');
if(path.dirname(output)!==root||path.basename(output)!=='dist')throw new Error('Invalid build directory');
await rm(output,{recursive:true,force:true});
const files=['monolith.html','src/app.js','src/sound.js','src/monolith-scene.js','src/architecture.js','src/monolith.css',
 'vendor/react.mjs','vendor/react-dom.mjs','vendor/gsap.min.js','vendor/ScrollTrigger.min.js',
 'assets/mclaren.glb','assets/intro.mp4','assets/studio-v1.glb','assets/studio-v1-light.hdr','assets/studio-contact.png'];
for(const name of files){const target=path.join(root,'dist',name);await mkdir(path.dirname(target),{recursive:true});await copyFile(path.join(root,name),target)}
await writeFile(path.join(root,'dist','index.html'),await readFile(path.join(root,'monolith.html')));
await writeFile(path.join(root,'dist','.nojekyll'),'');
console.log(`Built dist: ${files.length+2} files, original car, studio and video included.`);
