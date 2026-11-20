import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source=fs.readFileSync('src/app.js','utf8');
const start=source.indexOf(' function apply(c,'),end=source.indexOf(' useEffect(',start);
assert.ok(start>=0&&end>start);
const calls=[];
const initial={paint:'original',wheels:'original',bodyColor:'original',headlights:true,preset:'studio',environment:'dark',brightness:.85,color:'#ffffff',direction:0};
const engine=new Proxy({},{get:(_target,name)=>(...args)=>calls.push([name,...args])});
const context={audio:{current:null},engine:{current:engine},stage:{current:{dataset:{}}},state:{current:initial},saved:{current:false},setConfig(){},document:{body:{classList:{toggle(){}}}}};
vm.createContext(context);vm.runInContext(source.slice(start,end)+';globalThis.change=update;',context);
context.change('wheels','#a5a7a8');assert.ok(calls.some(c=>c[0]==='cameraPreset'&&c[1]==='wheel'));
assert.ok(!calls.some(c=>c[0]==='setEnvironment'),'wheel color must not reset studio lighting');
calls.length=0;context.change('paint','#a70810');assert.ok(calls.some(c=>c[0]==='cameraPreset'&&c[1]==='overview'));
calls.length=0;context.change('bodyColor','#15374b');assert.ok(calls.some(c=>c[0]==='setBodyColor'&&c[1]==='#15374b'));assert.ok(calls.some(c=>c[0]==='cameraPreset'&&c[1]==='overview'));
assert.ok(!calls.some(c=>c[0]==='setPaint'||c[0]==='setWheels'),'body color must not reset accent colors');
for(const mode of ['light','night','dark']){calls.length=0;context.change('environment',mode);assert.deepEqual(calls,[['setEnvironment',mode]])}
console.log('PASS: configuration camera return, wheel focus, independent colors and all three environment buttons');
