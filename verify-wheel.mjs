import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

// Exercise the actual pager, including its animation lock and completion callback.
const source=fs.readFileSync('src/app.js','utf8');
const start=source.indexOf('  let index=0,locked=false,'),end=source.indexOf('  pager.current=',start);
assert.ok(start>=0&&end>start);
function pager(){
 let now=0,scrollY=0;const animations=[],chapters=[];
 const context={audio:{current:null},performance:{now:()=>now},ownership:{current:false},innerHeight:900,reduced:false,
  progress:{current:0},engine:{current:{cinematic(){}}},contents:[],setChapter:i=>chapters.push(i),
  window:{scrollTo:(_x,y)=>scrollY=y},document:{querySelector:()=>null},
  gsap:{to:(driver,options)=>{animations.push({driver,options});return{kill(){}}}}};
 Object.defineProperty(context.window,'scrollY',{get:()=>scrollY});
 vm.createContext(context);
 vm.runInContext(source.slice(start,end)+';globalThis.pager={wheel,go,syncScroll,index:()=>index,pending:()=>pending};',context);
 return{context,chapters,index:()=>context.pager.index(),pending:()=>context.pager.pending(),scroll:()=>scrollY,
  wheel(t,y,x=0,mode=0,ctrlKey=false){now=t;context.pager.wheel({deltaY:y,deltaX:x,deltaMode:mode,ctrlKey,preventDefault(){}})},
  nativeScroll(y){scrollY=y;context.pager.syncScroll()},
  finish(){const a=animations.shift();assert.ok(a,'an animation must be active');a.driver.p=a.options.p;a.options.onComplete()}};
}
let p=pager();for(const [t,y] of [[0,0],[8,2],[16,3],[24,5],[32,10],[40,8],[48,4]])p.wheel(t,y);
assert.deepEqual(p.chapters,[1]);p.finish();assert.equal(p.scroll(),900);
p=pager();p.wheel(0,100);p.wheel(20,60);p.wheel(40,25);assert.equal(p.pending(),null);
p.wheel(300,50);assert.equal(p.pending(),2);p.finish();assert.deepEqual(p.chapters,[1,2]);p.finish();assert.equal(p.scroll(),1800);
p=pager();p.wheel(0,100);for(const t of [10,20,30])p.wheel(t,-10);
assert.equal(p.pending(),0,'reverse gesture accepted during forward animation without waiting for silence');p.finish();p.finish();assert.equal(p.scroll(),0);
p=pager();p.wheel(0,-100);p.wheel(10,100);assert.equal(p.index(),1,'boundary does not trap the reverse direction');
p=pager();p.wheel(0,0,10);p.wheel(10,0,12);assert.equal(p.index(),1);
p=pager();p.wheel(0,2,0,1);assert.equal(p.index(),1);
p=pager();p.wheel(0,100,0,0,true);p.context.ownership.current=true;p.wheel(300,100);assert.equal(p.index(),0);
p=pager();p.wheel(0,100);for(const t of [200,400,600])p.wheel(t,100);
assert.equal(p.pending(),2,'queue is bounded to one additional page');p.finish();p.finish();assert.equal(p.scroll(),1800);
p=pager();p.wheel(0,100);p.finish();p.wheel(300,-100);p.finish();assert.equal(p.scroll(),0,'completed page can scroll back');
p=pager();p.nativeScroll(135);assert.equal(p.scroll(),0,'native focus scroll cannot strand a chapter');
p.context.ownership.current=true;p.nativeScroll(135);assert.equal(p.scroll(),135,'configuration retains scroll ownership');
p.context.ownership.current=false;p.wheel(0,100);p.finish();p.nativeScroll(1035);assert.equal(p.scroll(),900);
console.log('PASS: 10 pager cases (trackpad, reversal, queued input, bounds, units, ownership, exact page endpoints, focus scroll)');
