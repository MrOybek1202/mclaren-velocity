import React,{useEffect,useRef,useState} from '../vendor/react.mjs';
import {createRoot} from '../vendor/react-dom.mjs';
import {createVehicleScene} from './monolith-scene.js';
import {createSoundscape} from './sound.js';
const h=React.createElement,gsap=window.gsap,ScrollTrigger=window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const defaults={paint:'original',wheels:'original',bodyColor:'original',headlights:true,preset:'studio',environment:'dark',brightness:.85,color:'#ffffff',direction:0};
function loadConfig(){try{const v=JSON.parse(localStorage.getItem('velocity.configuration')||'null');if(v&&['original',...['#a70810','#e1e0d9','#15374b','#9d672d']].includes(v.paint))return{...defaults,...v,bodyColor:/^#[0-9a-f]{6}$/i.test(v.bodyColor)?v.bodyColor:'original'}}catch{}return{...defaults}}
const chapters=[['hero','BEYOND\nTHE ORDINARY','McLaren Ultimate Vision GT'],['air','SCULPTED\nBY AIR','Every line has a purpose.'],['detail','DETAIL IN\nEVERY\nREFLECTION','Precision in every surface.'],['cockpit','A DIFFERENT\nPERSPECTIVE','Designed around the driver.'],['return','RETURN TO\nFULL VIEW',''],['signature','VELOCITY','McLaren Ultimate Vision GT']];
const paintOptions=[['original','Original graphite','#272c31'],['#a70810','Vermilion','#a70810'],['#e1e0d9','Pearl','#e1e0d9'],['#15374b','Deep blue','#15374b'],['#9d672d','Bronze','#9d672d']];
function App(){
 const audio=useRef(null),phaseRef=useRef('loading'),resumeFilm=useRef(false);
 const [soundEnabled,setSoundEnabled]=useState(false);
 const stage=useRef(),engine=useRef(),video=useRef(),panel=useRef(),trigger=useRef(),timeline=useRef(),cameraAnimation=useRef(),progress=useRef(0),ownership=useRef(false),position=useRef(0),started=useRef(false),finished=useRef(false),saved=useRef(false),entry=useRef(),pager=useRef(null),videoStarted=useRef(false);
 const [ready,setReady]=useState(false),[load,setLoad]=useState(0),[phase,setPhase]=useState('loading'),[error,setError]=useState(''),[config,setConfig]=useState(loadConfig),[open,setOpen]=useState(false),[menu,setMenu]=useState(false),[chapter,setChapter]=useState(0),[blocked,setBlocked]=useState(false);
 const state=useRef(config);state.current=config;phaseRef.current=phase;
 function apply(c,previous={}){const e=engine.current;if(!e)return;if(c.paint!==previous.paint)e.setPaint(c.paint);if(c.wheels!==previous.wheels)e.setWheels(c.wheels);if(c.bodyColor!==previous.bodyColor)e.setBodyColor(c.bodyColor);if(c.headlights!==previous.headlights)e.setHeadlights(c.headlights);if(c.preset!==previous.preset)e.lightPreset(c.preset);if(['preset','brightness','color','direction'].some(key=>c[key]!==previous[key]))e.setLight({brightness:c.brightness,color:c.color,direction:c.direction});if(c.environment!==previous.environment)e.setEnvironment(c.environment);stage.current.dataset.paint=c.paint;stage.current.dataset.wheels=c.wheels;stage.current.dataset.bodyColor=c.bodyColor;stage.current.dataset.headlights=String(c.headlights);document.body.classList.toggle('light-environment',c.environment==='light')}
 function update(key,value){const previous=state.current,next={...previous,[key]:value};if(key==='preset')Object.assign(next,value==='soft'?{brightness:.95,direction:25}:value==='contrast'?{brightness:.5,direction:-30}:{brightness:.85,direction:0});apply(next,previous);state.current=next;setConfig(next);saved.current=false;if(['paint','wheels','bodyColor','headlights','preset','environment'].includes(key))audio.current?.tap();if(key==='wheels')engine.current?.cameraPreset('wheel');else if(key==='paint'||key==='bodyColor')engine.current?.cameraPreset('overview')}
 function toggleSound(){const next=!soundEnabled;audio.current?.setEnabled(next);setSoundEnabled(next);if(next){audio.current?.tap();const v=video.current;if(v){v.volume=.58;if(phase==='intro'&&v.paused&&!v.ended)v.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true))}}}
 useEffect(()=>{
  const bus=createSoundscape({getVideo:()=>video.current,onState:s=>{if(stage.current)stage.current.dataset.sound=JSON.stringify(s)}});audio.current=bus;
  function visibility(){const v=video.current;if(document.hidden){resumeFilm.current=phaseRef.current==='intro'&&v&&!v.paused&&!v.ended;if(resumeFilm.current)v.pause()}bus.setHidden(document.hidden);if(!document.hidden&&resumeFilm.current){resumeFilm.current=false;if(phaseRef.current==='intro')v.play().catch(()=>setBlocked(true))}}
  document.addEventListener('visibilitychange',visibility);
  return()=>{document.removeEventListener('visibilitychange',visibility);bus.dispose();video.current?.pause();gsap.killTweensOf(video.current);audio.current=null};
 },[]);
 useEffect(()=>{
  let cancelled=false;setPhase('intro');document.documentElement.style.overflow='hidden';
  const onError=e=>setError(e.detail);stage.current.addEventListener('scene-error',onError);
  createVehicleScene({container:stage.current,modelUrl:'assets/mclaren.glb',reducedMotion:reduced,onCameraMove:()=>audio.current?.motion(1,1.4),onProgress:v=>setLoad(previous=>Math.max(previous,Math.min(99,Math.round(v*100))))}).then(e=>{if(cancelled){e.dispose();return}engine.current=e;e.setQuality('auto');e.setInteractive(false);e.filmPose(0);e.setReveal(1);e.setEnvironment('dark');setLoad(100);setReady(true);window.velocityDiagnostics={scene:e.stats,getSettings:e.getSettings,getConfig:()=>({...state.current}),getOwnership:()=>ownership.current?'configuration':'cinematic',getSceneCount:()=>document.querySelectorAll('#stage > canvas').length};}).catch(e=>{console.error(e);setError('The 3D studio could not start: '+e.message)});
  return()=>{cancelled=true;engine.current?.dispose();stage.current?.removeEventListener('scene-error',onError);trigger.current?.kill();timeline.current?.kill();cameraAnimation.current?.kill();document.documentElement.style.overflow=''}
 },[]);
 useEffect(()=>{if(phase==='intro'&&video.current&&!videoStarted.current){videoStarted.current=true;video.current.volume=.58;video.current.muted=!soundEnabled;video.current.play().catch(()=>setBlocked(true))}},[phase]);
 useEffect(()=>{
  if(phase!=='experience')return;
  document.documentElement.style.overflow='hidden';
  const contents=[...document.querySelectorAll('.chapter-content')];
  let index=0,locked=false,pending=null,lastWheel=-Infinity,wheelSum=0,wheelConsumed=false,wheelDirection=0,wheelThreshold=20,touchStart=null,tween=null;
  const driver={p:0};
  function render(){
   progress.current=driver.p;engine.current?.cinematic(driver.p);
   window.scrollTo(0,driver.p*5*innerHeight);
   contents.forEach((el,i)=>{el.style.opacity=String(Math.max(0,1-Math.abs(driver.p*5-i)*2));el.style.transform='none'});
   const bar=document.querySelector('.progress-fill');if(bar)bar.style.left=driver.p*95+'%';
  }
  function go(next){
   if(ownership.current)return;
   next=Math.max(0,Math.min(5,next));
   if(locked){pending=next===index?null:next;return}
   if(next===index)return;
   audio.current?.motion(Math.sign(next-index),1.6);locked=true;index=next;setChapter(index);
   tween=gsap.to(driver,{p:index/5,duration:reduced?.25:2.6,ease:'power2.inOut',onUpdate:render,onComplete:()=>{driver.p=index/5;render();locked=false;const next=pending;pending=null;if(next!==null)go(next)}});
  }
  function wheel(e){
   if(ownership.current||e.ctrlKey)return;
   const raw=Math.abs(e.deltaY)>=Math.abs(e.deltaX||0)?e.deltaY:e.deltaX;
   if(!Number.isFinite(raw)||Math.abs(raw)<.01)return;
   e.preventDefault();const now=performance.now(),quiet=now-lastWheel;lastWheel=now;
   const delta=raw*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
   const direction=Math.sign(delta);
   // A real reversal is a new gesture even while the previous gesture has inertia.
   // Require more travel for a reversal so tiny trackpad bounce cannot navigate.
   if(quiet>140||direction!==wheelDirection){wheelSum=0;wheelConsumed=false;wheelThreshold=quiet>140?20:30;wheelDirection=direction}
   if(wheelConsumed)return;
   wheelSum+=delta;
   if(Math.abs(wheelSum)>=wheelThreshold){wheelConsumed=true;go(index+Math.sign(wheelSum));wheelSum=0}
  }
  function key(e){if(ownership.current||e.target.closest('input,textarea,button,summary'))return;const steps={ArrowDown:1,PageDown:1,' ':1,ArrowUp:-1,PageUp:-1};if(e.key in steps){e.preventDefault();if(!e.repeat)go(index+steps[e.key])}else if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:5)}}
  function down(e){if(!ownership.current)touchStart=e.touches[0].clientY}
  function move(e){if(!ownership.current)e.preventDefault()}
  function up(e){if(touchStart===null||ownership.current)return;const dy=touchStart-e.changedTouches[0].clientY;touchStart=null;if(Math.abs(dy)>25)go(index+Math.sign(dy))}
  function resize(){if(!locked)render()}
  // Focus restoration/native scrolling must not leave the page between chapters.
  function syncScroll(){if(!ownership.current&&Math.abs(window.scrollY-driver.p*5*innerHeight)>1)window.scrollTo(0,driver.p*5*innerHeight)}
  pager.current={go,isMoving:()=>locked,getIndex:()=>index};render();
  window.addEventListener('wheel',wheel,{passive:false});window.addEventListener('keydown',key);window.addEventListener('touchstart',down,{passive:true});window.addEventListener('touchmove',move,{passive:false});window.addEventListener('touchend',up);window.addEventListener('resize',resize);window.addEventListener('scroll',syncScroll,{passive:true});
  return()=>{tween?.kill();pager.current=null;window.removeEventListener('wheel',wheel);window.removeEventListener('keydown',key);window.removeEventListener('touchstart',down);window.removeEventListener('touchmove',move);window.removeEventListener('touchend',up);window.removeEventListener('resize',resize);window.removeEventListener('scroll',syncScroll)};
 },[phase]);
 function finishIntro(){if(finished.current)return;if(!engine.current){const v=video.current;if(v){v.pause();/* Keep the ended frame; seeking backwards can retrigger playback events. */}setPhase('waiting');return;}finished.current=true;setBlocked(false);setPhase('transition');audio.current?.motion(1,.8);if(video.current)gsap.to(video.current,{volume:0,duration:reduced?.15:.65,ease:'power1.out'});const e=engine.current;e.cinematic(0);apply(state.current);gsap.to('.intro',{opacity:0,duration:reduced?.15:1,ease:'power1.inOut',onComplete:()=>{video.current?.pause();setPhase('experience');document.documentElement.style.overflow='hidden';window.scrollTo(0,0)}})}

 useEffect(()=>{if(ready&&phase==='waiting')finishIntro()},[ready,phase]);
 function openPanel(){if(open||phase!=='experience'||chapter!==0||pager.current?.isMoving())return;position.current=window.scrollY;ownership.current=true;setMenu(false);setOpen(true);document.documentElement.style.overflow='hidden';engine.current.setInteractive(true);requestAnimationFrame(()=>{gsap.fromTo('.config-panel',{x:reduced?0:'100%',opacity:0},{x:0,opacity:1,duration:reduced?0:.55,ease:'power3.out'});panel.current?.querySelector('button')?.focus()})}
 function closePanel(save=false){if(save){try{localStorage.setItem('velocity.configuration',JSON.stringify(state.current));saved.current=true}catch{setError('Your configuration remains active for this visit; browser storage is unavailable.')}}gsap.to('.config-panel',{x:reduced?0:'100%',opacity:0,duration:reduced?0:.4,onComplete:()=>{setOpen(false);document.documentElement.style.overflow='hidden';window.scrollTo(0,position.current);ownership.current=false;engine.current.setInteractive(false);trigger.current?.update();entry.current?.focus({preventScroll:true})}})}
 useEffect(()=>{function key(e){if(e.key==='Escape'){if(open)closePanel();else setMenu(false)}if(e.key==='Tab'&&open){const items=[...(panel.current?.querySelectorAll('button,input,summary,[href]')??[]),document.getElementById('sound-control')].filter(Boolean);if(!items.length)return;e.preventDefault();const current=items.indexOf(document.activeElement);items[(current+(e.shiftKey?-1:1)+items.length)%items.length].focus()}}document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[open]);
 useEffect(()=>{document.body.classList.toggle('configuration-mode',open)},[open]);
 function navigate(i){setMenu(false);pager.current?.go(i)}
 function segments(key,values){return h('div',{className:'segments'},values.map(([value,label])=>h('button',{key:value,type:'button',className:config[key]===value?'selected':'','aria-pressed':config[key]===value,onClick:()=>update(key,value)},label)))}
 function swatches(key,values){return h('div',{className:'swatches'},values.map(([value,label,color])=>h('button',{key:value,type:'button',className:'swatch '+(config[key]===value?'selected':''),style:{'--swatch':color},title:label,'aria-label':label,'aria-pressed':config[key]===value,onClick:()=>update(key,value)})))}
 return h(React.Fragment,null,
  h('div',{id:'stage',ref:stage,'aria-label':'McLaren Ultimate Vision GT studio'}),
  h('button',{id:'sound-control',className:'sound-button',type:'button','aria-label':soundEnabled?'Turn sound off':'Turn sound on','aria-pressed':soundEnabled,onClick:toggleSound},h('svg',{viewBox:'0 0 24 24','aria-hidden':true},h('path',{d:'M11 4 6 8H3v8h3l5 4V4Z'}),h('path',{d:soundEnabled?'M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14':'m16 9 5 6m0-6-5 6'})),h('span',null,soundEnabled?'SOUND ON':'SOUND OFF')),
  h('header',{className:'site-header',style:{visibility:phase==='experience'?'visible':'hidden'}},h('a',{href:'#hero',className:'wordmark',onClick:e=>{e.preventDefault();navigate(0)}},'VELOCITY'),h('div',{className:'header-right'},h('span',{className:'counter'},String(chapter+1).padStart(2,'0')+' / 06'),h('button',{className:'menu-button','aria-label':'Open chapter navigation','aria-expanded':menu,onClick:()=>setMenu(!menu)},h('span'),h('span'),h('span')))),
  menu&&h('nav',{className:'navigation','aria-label':'Chapters'},chapters.map(([id,title],i)=>h('a',{key:id,href:'#'+id,onClick:e=>{e.preventDefault();navigate(i)}},String(i+1).padStart(2,'0')+' / '+title.replaceAll('\n',' ')))),
  h('main',{'aria-hidden':phase!=='experience'||open},chapters.map(([id,title,description],i)=>h('section',{key:id,id,className:'chapter '+(i===5?'signature':''),'aria-label':title.replaceAll('\n',' ')},h('div',{className:'chapter-content'},i===0&&h('div',{className:'eyebrow'},'VELOCITY'),h(i===0?'h1':'h2',null,title.split('\n').map((s,j)=>h(React.Fragment,{key:j},s,j<title.split('\n').length-1&&h('br')))),i===5&&h('h3',null,'BEYOND THE ORDINARY'),description&&h('p',{className:i===0||i===5?'model-name':'description'},description),h('span',{className:'accent-rule'}),i===0&&h(React.Fragment,null,h('p',{className:'customize-caption'},'Customize your vision.'),h('button',{ref:entry,className:'configuration-entry',onClick:openPanel},'CHANGE CONFIGURATION'),h('p',{className:'config-note',style:{color:'#d6d4cf',letterSpacing:'.22em',marginTop:24}},'CINEMATIC EXPERIENCE'))),i===5&&h('footer',{className:'credits'},h('div',null,h('a',{href:'https://sketchfab.com/3d-models/mclaren-ultimate-vision-gt-ffaaeb3b72ac4f12a35a4753bd9cc51b',target:'_blank',rel:'noreferrer'},'Model by VTX'),' / ',h('a',{href:'https://creativecommons.org/licenses/by-nc-sa/4.0/',target:'_blank',rel:'noreferrer'},'CC BY-NC-SA 4.0'),' · Materials & lighting modified'),h('a',{href:'#hero',onClick:e=>{e.preventDefault();navigate(0)}},'Back to top ↑'))))),
  phase==='experience'&&h(React.Fragment,null,!open&&h('div',{className:'scroll-cue'},chapter===5?'THE EXTRAORDINARY, REVEALED':'SCROLL TO EXPLORE ↓'),h('div',{className:'progress-track'},h('div',{className:'progress-fill'}))),

  h('div',{key:'persistent-intro',className:'intro',style:{display:phase==='intro'||phase==='transition'||phase==='waiting'?'block':'none'}},h('video',{key:'persistent-film',ref:video,loop:false,src:'assets/intro.mp4',preload:'auto',playsInline:true,muted:!soundEnabled,onEnded:finishIntro,onError:()=>{setError('The supplied film is unavailable. You can continue to the 3D experience.');setBlocked(true)},'aria-label':'Original McLaren cinematic film'}),h('div',{className:'intro-progress',role:'status'},ready?'READY':(load<70?'LOADING ASSETS':load<95?'PREPARING STUDIO':'PREPARING GPU')+' · '+load+'%'),h('div',{className:'intro-actions'},blocked&&h('button',{onClick:()=>video.current.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true))},'PLAY INTRO'),h('button',{onClick:finishIntro},'SKIP INTRO'))),
  h('div',{className:'transition-veil'}),
  open&&h(React.Fragment,null,h('div',{className:'interaction-hint'},'DRAG TO ROTATE · PINCH OR SCROLL TO ZOOM'),h('aside',{ref:panel,className:'config-panel',role:'dialog','aria-modal':true,'aria-labelledby':'panel-title','aria-owns':'sound-control'},h('div',{className:'panel-heading'},h('h2',{id:'panel-title'},'YOUR VISION'),h('button',{className:'close-panel','aria-label':'Close configuration; retain current changes',onClick:()=>closePanel()},'×')),
   h('div',{className:'config-group',onPointerDown:()=>engine.current?.cameraPreset('overview'),onFocus:()=>engine.current?.cameraPreset('overview')},h('h3',null,'Accent color'),swatches('paint',paintOptions)),
   h('div',{className:'config-group'},h('h3',null,'Wheel accent finish'),swatches('wheels',[['original','Original red','#891b16'],['#a5a7a8','Silver','#a5a7a8'],['#9d772f','Champagne','#9d772f'],['#111111','Graphite','#111111']]),h('p',{className:'config-note'},'Original wheel geometry. Material finishes only.')),
   h('div',{className:'config-group',onPointerDown:()=>engine.current?.cameraPreset('overview'),onFocus:()=>engine.current?.cameraPreset('overview')},h('h3',null,'Body color'),swatches('bodyColor',paintOptions.map(([value,label,color])=>[value,'Body '+label,color])),h('label',{htmlFor:'body-color'},'Custom body color'),h('input',{id:'body-color',type:'color',value:config.bodyColor==='original'?'#272c31':config.bodyColor,onChange:e=>update('bodyColor',e.target.value)}),h('p',{className:'config-note'},'Exterior panels. Carbon texture remains visible.')),
   h('div',{className:'config-group toggle-row'},h('label',{htmlFor:'headlights'},'Headlights'),h('input',{id:'headlights',className:'toggle',type:'checkbox',checked:config.headlights,onChange:e=>update('headlights',e.target.checked)})),
   h('div',{className:'config-group'},h('h3',null,'Lighting'),segments('preset',[['studio','Studio'],['soft','Soft'],['contrast','Contrast']])),
   h('div',{className:'config-group'},h('h3',null,'Environment'),segments('environment',[['dark','Dark Studio'],['light','Light Studio'],['night','Night']])),
   h('div',{className:'config-group'},h('h3',null,'Camera'),h('div',{className:'segments'},['front','side','rear','cockpit','wheel'].map(name=>h('button',{key:name,onClick:()=>engine.current.cameraPreset(name)},name[0].toUpperCase()+name.slice(1))))),
   h('div',{className:'config-group'},h('details',null,h('summary',null,'Customize light +'),h('label',{htmlFor:'intensity'},'Intensity · '+Number(config.brightness).toFixed(2)),h('input',{id:'intensity',type:'range',min:.2,max:1.8,step:.05,value:config.brightness,onChange:e=>update('brightness',+e.target.value)}),h('label',{htmlFor:'light-color'},'Light color'),h('input',{id:'light-color',type:'color',value:config.color,onChange:e=>update('color',e.target.value)}),h('label',{htmlFor:'direction'},'Direction · '+config.direction+'°'),h('input',{id:'direction',type:'range',min:-180,max:180,step:1,value:config.direction,onChange:e=>update('direction',+e.target.value)}))),
   h('button',{className:'save-button',onClick:()=>closePanel(true)},'SAVE CONFIGURATION'),h('p',{className:'panel-foot'},'Your changes stay with the vehicle throughout the experience. Closing this panel also keeps your current draft.'))),
  error&&h('div',{className:'error-banner',role:'alert'},error,h('button',{onClick:()=>location.reload()},'Reload'),ready&&h('button',{onClick:()=>{setError('');finishIntro()}},'Continue'))
 );
}
createRoot(document.getElementById('root')).render(h(App));


