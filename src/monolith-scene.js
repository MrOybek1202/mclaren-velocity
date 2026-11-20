import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

import { createArchitecture } from './architecture.js';

function createStudio(renderer,scene){
  RectAreaLightUniformsLib.init();
  scene.background=new THREE.Color('#101113');
  scene.fog=new THREE.Fog('#101113',185,290);
  const floorY=-.006;
  // Keep the charcoal floor independent of softboxes and headlights: direct
  // illumination must not turn the studio white at another viewing angle.
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200),new THREE.MeshBasicMaterial({color:'#101216',toneMapped:false}));
  floor.rotation.x=-Math.PI/2;floor.position.y=floorY;floor.position.y=-.055;scene.add(floor);
  const contactShadow=new THREE.Mesh(floor.geometry,new THREE.ShadowMaterial({color:'#000000',opacity:.45,depthWrite:false}));
  contactShadow.rotation.copy(floor.rotation);contactShadow.position.y=floorY+.001;contactShadow.receiveShadow=true;scene.add(contactShadow);
  const sideSpecs=[{p:[-4,3,.2],w:1.5,h:5,intensity:5,color:'#e2eaff'},{p:[4,3,-1],w:1.6,h:5,intensity:6,color:'#ffffff'},{p:[0,4,-3],w:4.5,h:1.2,intensity:4,color:'#e4eaff'}];
  const sideLights=sideSpecs.map(d=>{const light=new THREE.RectAreaLight(d.color,d.intensity,d.w,d.h);light.position.fromArray(d.p);light.lookAt(0,.5,0);scene.add(light);return light});
  floor.visible=false;contactShadow.visible=false;
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=512;
  const shadowContext=shadowCanvas.getContext('2d');
  function shadowPatch(x,z,rx,rz,alpha){shadowContext.save();shadowContext.translate(256+x*64,256+z*64);shadowContext.scale(rx*64,rz*64);const g=shadowContext.createRadialGradient(0,0,.12,0,0,1);g.addColorStop(0,'rgba(0,0,0,'+alpha+')');g.addColorStop(.55,'rgba(0,0,0,'+(alpha*.65)+')');g.addColorStop(1,'rgba(0,0,0,0)');shadowContext.fillStyle=g;shadowContext.fillRect(-1,-1,2,2);shadowContext.restore()}
  shadowPatch(0,0,1.65,2.9,.65);for(const x of [-1.1,1.1])for(const z of [-1.85,1.85])shadowPatch(x,z,.45,.68,.8);
  const shadowTexture=new THREE.CanvasTexture(shadowCanvas),contact=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,toneMapped:false}));contact.rotation.x=-Math.PI/2;contact.position.y=-.022;scene.add(contact);
  let sideStrength=1,headlights=true,headlightPower=1,lampMaterial;
  const lamps=[],glows=[];
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
  const context=glowCanvas.getContext('2d');const gradient=context.createRadialGradient(64,64,0,64,64,64);gradient.addColorStop(0,'rgba(225,248,255,1)');gradient.addColorStop(.12,'rgba(130,210,255,.65)');gradient.addColorStop(.45,'rgba(70,150,255,.14)');gradient.addColorStop(1,'rgba(50,120,255,0)');context.fillStyle=gradient;context.fillRect(0,0,128,128);
  const glowTexture=new THREE.CanvasTexture(glowCanvas);glowTexture.colorSpace=THREE.SRGBColorSpace;
  let front=new THREE.Vector3(0,0,1),lampCenter=new THREE.Vector3();
  function attachVehicle(root,materials){
    lampMaterial=[...materials].find(m=>m.name==='headlights');
    root.updateMatrixWorld(true);
    const bounds=[new THREE.Box3(),new THREE.Box3()],rear=new THREE.Box3(),point=new THREE.Vector3();
    root.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];if(ms.some(m=>m.name==='rear_lights'))rear.expandByObject(o);if(!ms.includes(lampMaterial))return;const vertices=o.geometry.attributes.position;for(let i=0;i<vertices.count;i++){point.fromBufferAttribute(vertices,i).applyMatrix4(o.matrixWorld);bounds[point.x<0?0:1].expandByPoint(point)}});
    const valid=bounds.filter(b=>!b.isEmpty());if(!valid.length)return;
    lampCenter.copy(valid[0].getCenter(new THREE.Vector3()));if(valid.length===2)lampCenter.add(valid[1].getCenter(new THREE.Vector3())).multiplyScalar(.5);
    if(!rear.isEmpty())front.subVectors(lampCenter,rear.getCenter(new THREE.Vector3())).setY(0).normalize();
    for(const box of valid){const center=box.getCenter(new THREE.Vector3()),light=new THREE.SpotLight('#cceeff',5,12,.3,.75,2);light.position.copy(center).addScaledVector(front,.035);light.target.position.copy(center).addScaledVector(front,6);light.target.position.y=.02;scene.add(light,light.target);lamps.push(light);
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color:'#ccefff',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));sprite.position.copy(light.position).addScaledVector(front,.015);sprite.scale.set(.3,.3,1);scene.add(sprite);glows.push(sprite);
    }
    setHeadlights(true);
  }
  function setHeadlights(on){headlights=on;if(lampMaterial){lampMaterial.emissiveIntensity=on?18*headlightPower:0;lampMaterial.color.setScalar(on?1:.12)}lamps.forEach(l=>l.visible=on);glows.forEach(g=>g.visible=on)}
  function lighting(config,reveal){const angle=THREE.MathUtils.degToRad(config.direction);sideLights.forEach((l,i)=>{l.position.fromArray(sideSpecs[i].p).applyAxisAngle(new THREE.Vector3(0,1,0),angle);l.lookAt(0,.5,0);l.color.set(sideSpecs[i].color).multiply(new THREE.Color(config.color));l.intensity=sideSpecs[i].intensity*sideStrength*config.brightness*reveal});lamps.forEach(l=>l.intensity=5*headlightPower*reveal);if(lampMaterial)lampMaterial.emissiveIntensity=headlights?18*headlightPower*reveal:0;}
  function prepare(camera){const toCamera=new THREE.Vector3().subVectors(camera.position,lampCenter).normalize();const facing=THREE.MathUtils.smoothstep(front.dot(toCamera),.05,.85);glows.forEach(g=>g.material.opacity=.65*facing)}
  const ready=new THREE.TextureLoader().loadAsync('assets/studio-contact.png').then(texture=>{contact.material.map=texture;contact.material.needsUpdate=true;shadowTexture.dispose()}).catch(()=>{});
  return{ready,setGround(y){contact.position.y=y+.0015},attachVehicle,lighting,prepare,setHeadlights,setEnvironment(name){const light=name==='light';scene.background.set(light?'#9d9b96':name==='night'?'#070c14':'#101113');scene.fog.color.copy(scene.background);floor.material.color.set(light?'#888782':name==='night'?'#080d16':'#101216');contactShadow.material.opacity=light?.34:.45},setHeadlightPower(value){headlightPower=THREE.MathUtils.clamp(value,.1,2)},setSideStrength(value){sideStrength=THREE.MathUtils.clamp(value,0,2)},getSettings(){return{headlights,headlightPower,sideStrength}},dispose(){contact.geometry.dispose();contact.material.dispose();shadowTexture.dispose();floor.geometry.dispose();floor.material.dispose();contactShadow.material.dispose();glowTexture.dispose();glows.forEach(g=>g.material.dispose())}};
}

const LIGHTS = [
  { p: [-3.8,5,-.8], q: [.5707299,-.2669495,-.7033943,-.3290011], w:.45,h:5.5,power:300 },
  { p: [3.5,3,-1], q: [.5751377,-.1784827,.7624773,.2366197], w:.45,h:5,power:220 },
  { p: [0,4,-4], q: [0,0,.9361027,.3517267], w:3,h:1.3,power:187 },
  { p: [1,2.2,5], q: [.9735938,-.1928374,.1198549,.0237394], w:3,h:2,power:39.6 },
];
const VIEWS = {
  signature:{p:[-8.5,5.2,10],t:[0,.45,-.15],w:6.7},
  beauty:{p:[-8,2.7,10],t:[0,.5,0],w:6.7},
  headOn:{p:[0,2.8,12],t:[0,.5,0],w:6.7},
  showcase:{p:[12,2.8,3.4],t:[0,.5,0],w:7.2},
  profile:{p:[-12,2.3,.6],t:[0,.55,-.15],w:7.5},
  front:{p:[-5.5,3.2,10],t:[0,.5,.1],w:7.1},
  rear:{p:[7,3.8,-10],t:[0,.6,-.25],w:7.5},
  material:{p:[-4,2.1,2.3],t:[-.35,.55,.2],w:2.4},
  cockpit:{p:[-2.8,2.8,3.3],t:[0,.78,.65],w:2.6},
  closer:{p:[-1.5,2.0,2.3],t:[0,.8,.7],w:1.8},
  inspection:{p:[0,4.5,2.2],t:[0,.75,.45],w:3.2},
};
const PAGE_VIEWS=['showcase','profile','front','material','cockpit','signature'];
// Keep orthographic eye positions well behind the complete image plane.
// At a low angle a close orthographic eye clips the foreground floor at near=0.1.
for(const pose of Object.values(VIEWS)){const eye=new THREE.Vector3().fromArray(pose.p),target=new THREE.Vector3().fromArray(pose.t);eye.sub(target).normalize().multiplyScalar(160).add(target);pose.p=eye.toArray()}
const CONFIGURATION_VIEW={p:[2.6,1.5,8],t:[0,.6,0],w:7,zoom:1,distance:9.5};
const ENVIRONMENT_LIGHT={dark:{environment:.34,key:1},light:{environment:.54,key:1.2},night:{environment:.16,key:.55}};
const initialLight=()=>({brightness:.75,direction:0,exposure:-.45,color:'#ffffff'});

export async function createVehicleScene({container,modelUrl,onProgress=()=>{},reducedMotion=false,onCameraMove=()=>{}}) {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);renderer.toneMapping=THREE.AgXToneMapping;
  renderer.transmissionResolutionScale=.6;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const mobile=matchMedia('(max-width:700px)').matches;let quality='high',adaptiveScale=mobile?.85:1,slowWindows=0,fastWindows=0,lastQualityChange=0;let pixelRatio=Math.min(mobile?1:1.25,devicePixelRatio||1);renderer.setPixelRatio(pixelRatio);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.03,500);
  const startedAt=performance.now();container.dataset.loadingStage='Loading assets';
  const vehiclePromise=new GLTFLoader().loadAsync(modelUrl,e=>onProgress(.55*(e.total?e.loaded/e.total:Math.min(.9,e.loaded/11000000))));
  const studio=createStudio(renderer,scene);studio.setSideStrength(0);
  const architecture=await createArchitecture(scene);architecture.setVisible(true);onProgress(.7);
  let framing={shift:0,lift:0},environmentName='dark',cinematicProgress=0,sceneReady=false;
  container.prepend(renderer.domElement);renderer.domElement.setAttribute('aria-label','Interactive vehicle. Drag to rotate; plus and minus to zoom.');renderer.domElement.tabIndex=-1;
  const controls=new OrbitControls(camera,renderer.domElement);controls.enablePan=false;controls.enableDamping=true;controls.dampingFactor=.12;controls.enableZoom=false;controls.enabled=false;controls.minZoom=.65;controls.maxZoom=2.5;controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI;
  let chapter=-1,savedStudio;let journey=null,focusedPreset=null;let pose=structuredClone(VIEWS.signature),width=pose.w;camera.position.fromArray(pose.p);controls.target.fromArray(pose.t);controls.update();
  let frameId=null,inFrame=false,dirty=true,active=false,interactive=false,transition=false,reveal=1,hiddenAt=null;
  const stats={meshes:0,triangles:0,drawnFrames:0,idle:true,quality,pixelRatio,transmissionScale:1,renderMode:'sharp-rest'};
  renderer.info.autoReset=false;
  const frameSamples=[],cpuSamples=[];let sampleAt=0,lastActiveFrame=0;
  function measureFrame(now,cpuStart){
    const gap=now-lastActiveFrame;lastActiveFrame=now;if(gap>0&&gap<1000){frameSamples.push(gap);if(frameSamples.length>120)frameSamples.shift()}
    cpuSamples.push(performance.now()-cpuStart);if(cpuSamples.length>120)cpuSamples.shift();
    if(now-sampleAt<800)return;sampleAt=now;
    const sorted=[...frameSamples].sort((a,b)=>a-b),mean=frameSamples.reduce((a,b)=>a+b,0)/Math.max(1,frameSamples.length);
    const report={samples:frameSamples.length,fps:mean?+(1000/mean).toFixed(1):null,frameMs:+mean.toFixed(1),p95Ms:sorted.length?+sorted[Math.floor((sorted.length-1)*.95)].toFixed(1):null,cpuMs:+(cpuSamples.reduce((a,b)=>a+b,0)/cpuSamples.length).toFixed(1),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,dpr:pixelRatio,transmissionScale:renderer.transmissionResolutionScale,quality,gpuMs:null};
    if(frameSamples.length>=8&&now-lastQualityChange>6000){if(mean>27){slowWindows++;fastWindows=0}else if(mean<18){fastWindows++;slowWindows=0}else{slowWindows=0;fastWindows=0}if(slowWindows>=1){quality='performance';adaptiveScale=Math.max(.65,adaptiveScale-.15);lastQualityChange=now;slowWindows=0;renderer.shadowMap.needsUpdate=true}else if(fastWindows>=8&&quality==='performance'){quality='high';adaptiveScale=Math.min(1,adaptiveScale+.1);lastQualityChange=now;fastWindows=0}}
    stats.performance=report;container.dataset.performance=JSON.stringify(report);
  }
  const config=initialLight();
  const pmrem=new THREE.PMREMGenerator(renderer);let environment,colorTimer;
  const studioHDR=await new RGBELoader().loadAsync('assets/studio-v1-light.hdr');
  environment=pmrem.fromEquirectangular(studioHDR);studioHDR.dispose();scene.environment=environment.texture;onProgress(.8);
  function rebuildEnvironment(){invalidate()}
  const sweep=new THREE.RectAreaLight('#ffffff',0,.12,7);sweep.position.set(-4,2,0);sweep.lookAt(0,.5,0);scene.add(sweep);
  const key=new THREE.DirectionalLight(0xffffff,.45);key.castShadow=true;key.shadow.mapSize.set(mobile?512:1024,mobile?512:1024);key.shadow.radius=4;key.shadow.blurSamples=8;Object.assign(key.shadow.camera,{left:-4.2,right:4.2,top:4.2,bottom:-4.2,near:.1,far:30});key.shadow.normalBias=.003;key.shadow.bias=-.00005;key.target.position.set(0,.4,0);scene.add(key,key.target);
  function lighting(){const angle=THREE.MathUtils.degToRad(config.direction-60*(1-reveal));scene.environmentRotation.y=Math.PI/2+THREE.MathUtils.degToRad(config.direction);scene.environmentIntensity=ENVIRONMENT_LIGHT[environmentName].environment*config.brightness*reveal;renderer.toneMappingExposure=2**config.exposure;key.position.set(-3.8,6,3.2).applyAxisAngle(new THREE.Vector3(0,1,0),angle);key.intensity=.45*ENVIRONMENT_LIGHT[environmentName].key*config.brightness*reveal;key.color.set(config.color);studio.lighting({...config,brightness:config.brightness*(chapter===4?.72:1)},reveal);sweep.intensity=reveal>0&&reveal<1?30*Math.sin(Math.PI*reveal):0;sweep.position.x=THREE.MathUtils.lerp(-4,4,reveal);sweep.lookAt(0,.5,0)}
  function projection(){const w=container.clientWidth,h=Math.max(1,container.clientHeight);camera.aspect=w/h;camera.setViewOffset(w,h,framing.shift*w,framing.lift*h,w,h);camera.updateProjectionMatrix()}
  function resize(){renderer.setSize(container.clientWidth,container.clientHeight);if(sceneReady&&!interactive)cinematic(cinematicProgress);else projection();invalidate()}
  const observer=new ResizeObserver(resize);observer.observe(container);resize();
  const gltf=await vehiclePromise;container.dataset.loadingStage='Preparing materials';onProgress(.9);
  const physicalNames=new Set(['body_1','body_2','sm_152_T','carbon_1','carbon_int','carbon_steer']),physicalCache=new Map();
  function physical(m){if(!physicalNames.has(m.name)||m.isMeshPhysicalMaterial)return m;if(!physicalCache.has(m)){const next=new THREE.MeshPhysicalMaterial();THREE.MeshStandardMaterial.prototype.copy.call(next,m);next.defines={STANDARD:'',PHYSICAL:''};next.name=m.name;physicalCache.set(m,next)}return physicalCache.get(m)}
  gltf.scene.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(physical):physical(o.material)});
  const mats=new Set();gltf.scene.traverse(o=>{if(o.isMesh){stats.meshes++;stats.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;o.castShadow=true;o.receiveShadow=false;for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)}});
  for(const m of mats)for(const t of Object.values(m))if(t?.isTexture){t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.needsUpdate=true}
  gltf.scene.updateMatrixWorld(true);
  const tyreBounds=new THREE.Box3();gltf.scene.traverse(o=>{if(o.isMesh&&(Array.isArray(o.material)?o.material:[o.material]).some(m=>m.name==='EXT_WHEEL'))tyreBounds.expandByObject(o)});
  const beforeY=tyreBounds.min.y,floorY=architecture.floorY;
  if(!tyreBounds.isEmpty())gltf.scene.position.y+=floorY-beforeY;
  gltf.scene.updateMatrixWorld(true);
  container.dataset.tyreGapBeforeMm=((beforeY-floorY)*1000).toFixed(2);container.dataset.tyreGapMm=((beforeY+gltf.scene.position.y-floorY)*1000).toFixed(2);
  // Locate the front-right tyre once; camera framing follows the actual GLB.
  const wheelBounds=new THREE.Box3(),wheelVertex=new THREE.Vector3();
  gltf.scene.traverse(o=>{
    if(!o.isMesh||!(Array.isArray(o.material)?o.material:[o.material]).some(m=>m.name==='EXT_WHEEL'))return;
    const positions=o.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      wheelVertex.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld);
      if(wheelVertex.x>0&&wheelVertex.z>0)wheelBounds.expandByPoint(wheelVertex);
    }
  });
  const wheelTarget=wheelBounds.isEmpty()?new THREE.Vector3(1.1,.45,1.4):wheelBounds.getCenter(new THREE.Vector3());
  studio.setGround(floorY);
  scene.add(gltf.scene);
  studio.attachVehicle(gltf.scene,mats);
  const cockpitNames=new Set(['INT_DISPLAY','INT_DISPLAY_AT','INT_DISPLAY_BLEND','INT_DISPLAY_RPM']);
  const cockpitMaterials=[...mats].filter(m=>cockpitNames.has(m.name));
  const originalCockpit=cockpitMaterials.map(m=>({m,transparent:m.transparent,alphaTest:m.alphaTest,depthWrite:m.depthWrite,alphaToCoverage:m.alphaToCoverage}));
  function setCockpitFix(enabled){
    for(const original of originalCockpit){const m=original.m;m.transparent=enabled?false:original.transparent;m.alphaTest=enabled?(m.name==='INT_DISPLAY'?0:.05):original.alphaTest;m.depthWrite=enabled?true:original.depthWrite;m.alphaToCoverage=enabled?true:original.alphaToCoverage;m.needsUpdate=true}
    stats.cockpitFix=enabled;stats.cockpitMaterials=cockpitMaterials.map(m=>m.name);invalidate();
  }
  setCockpitFix(true);
  const glassMaterial=[...mats].find(m=>m.name==='glass');
  if(glassMaterial){
    // A clean, thin canopy: keep physical Fresnel reflections and transmission,
    // but do not run the cockpit through the rough-glass bicubic/mip blur.
    glassMaterial.color.setRGB(.55,.63,.68);
    glassMaterial.roughness=.006;
    glassMaterial.ior=1.46;
    glassMaterial.thickness=0;
    glassMaterial.transmission=0;glassMaterial.transparent=true;glassMaterial.depthWrite=false;glassMaterial.side=THREE.FrontSide;
    glassMaterial.opacity=.28;
    glassMaterial.envMapIntensity=1;
    glassMaterial.specularIntensity=1;
    glassMaterial.needsUpdate=true;
  }
  const bodyTint={value:new THREE.Color('#ffffff')},bodyTintEnabled={value:0};
  // Pigment above the dark carbon albedo, retaining its weave and normal maps.
  // Uniform changes need neither a texture reload nor another shader compilation.
  function bodyShader(shader){
    shader.uniforms.velocityBodyColor=bodyTint;shader.uniforms.velocityBodyTint=bodyTintEnabled;
    shader.fragmentShader='uniform vec3 velocityBodyColor;\nuniform float velocityBodyTint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float bodyWeave = clamp(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * 12.0, 0.0, 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, velocityBodyColor * (0.7 + 0.3 * bodyWeave), velocityBodyTint);`);
  }
  // Keep the original weave/UVs; separate its subtle relief from the clear coat.
  for(const m of mats){
    if(['carbon_1','body_1'].includes(m.name)){
      m.color.setRGB(.28,.28,.28);m.roughness=.27;m.clearcoat=.35;m.clearcoatRoughness=.1;m.envMapIntensity=.85;m.specularIntensity=.65;
      m.onBeforeCompile=bodyShader;m.customProgramCacheKey=()=> 'velocity-body-pigment-v1';
      m.normalScale?.set(.08,.08);m.needsUpdate=true;
    }
    if(['body_2','sm_152_T'].includes(m.name)){m.color.setRGB(.045,.055,.07);m.metalness=.85;m.roughness=.23;m.clearcoat=.3;m.clearcoatRoughness=.08;m.needsUpdate=true}
    if(m.name==='EXT_WHEEL')m.roughness=.84;
    if(m.name==='EXT_BRAKEDISC'){m.metalness=.85;m.roughness=.32}
    if(m.name==='metall1')m.roughness=.18;
    if(['carbon_int','carbon_steer'].includes(m.name)){
      m.roughness=.4;m.clearcoat=.12;m.clearcoatRoughness=.14;m.needsUpdate=true;
    }
    // Preserve coloured LED segments instead of washing them out at strength 10.
    if(['INT_DISPLAY_BLEND','INT_DISPLAY_RPM'].includes(m.name))m.emissiveIntensity=2;
  }
  // A transparent canopy must not cast a solid opaque shadow onto the floor.
  gltf.scene.traverse(o=>{if(o.isMesh){const materials=Array.isArray(o.material)?o.material:[o.material];if(materials.every(m=>m===glassMaterial||m.name==='win_int'))o.castShadow=false}});
  const rearMaterial=[...mats].find(m=>m.name==='rear_lights'),rearEmission=rearMaterial?.emissiveIntensity??0;
  stats.materials=mats.size;stats.glassTransmission=[...mats].find(m=>m.name==='glass')?.transmission;
  stats.revision='STUDIO V1 GROUNDED HDR';stats.canopySampling='native physical transmission';
  stats.normalMaps=[...mats].filter(m=>['carbon_1','body_1','carbon_int','carbon_steer'].includes(m.name)&&m.normalMap).length;
  await studio.ready;container.dataset.loadingStage='Compiling shaders';onProgress(.98);lighting();renderer.shadowMap.needsUpdate=true;await renderer.compileAsync(scene,camera);renderer.render(scene,camera);container.dataset.loadMs=String(Math.round(performance.now()-startedAt));container.dataset.loadingStage='Ready';container.classList.add('live');
  // Invalidation owns the render loop. A settled frame schedules no more animation frames.
  function invalidate(){dirty=true;if(active&&!document.hidden&&frameId===null&&!inFrame){stats.idle=false;frameId=requestAnimationFrame(render)}}
  function render(now){const cpuStart=performance.now();frameId=null;if(!active||document.hidden){stats.idle=true;return}inFrame=true;dirty=false;let moving=false;
    if(transition){
      if(!journey)journey={startedAt:now,target:controls.target.clone(),direction:camera.position.clone().sub(controls.target).normalize(),distance:camera.position.distanceTo(controls.target),width,zoom:camera.zoom};
      const t=reducedMotion?1:Math.min(1,(now-journey.startedAt)/3200),ease=t*t*t*(t*(t*6-15)+10);
      const target=new THREE.Vector3().fromArray(pose.t),direction=new THREE.Vector3().fromArray(pose.p).sub(target).normalize();
      const rotation=new THREE.Quaternion().setFromUnitVectors(journey.direction,direction),partial=new THREE.Quaternion().slerp(rotation,ease);
      controls.target.copy(journey.target).lerp(target,ease);const distance=pose.distance??8;camera.position.copy(controls.target).addScaledVector(journey.direction.clone().applyQuaternion(partial),THREE.MathUtils.lerp(journey.distance??160,distance,ease));
      width=THREE.MathUtils.lerp(journey.width,pose.w,ease)*(1-.08*Math.sin(Math.PI*t));camera.zoom=THREE.MathUtils.lerp(journey.zoom,pose.zoom??1,ease);projection();
      moving=t<1;transition=moving;if(!moving){journey=null;container.dataset.cameraPosition=JSON.stringify(camera.position.toArray());container.dataset.cameraTarget=JSON.stringify(controls.target.toArray())}
    }
    controls.enableDamping=!transition;const changed=controls.update();
    // A low-cost interaction must never leave the settled image permanently blurred.
    if(interactive){camera.position.x=THREE.MathUtils.clamp(camera.position.x,-2.85,2.85);camera.position.y=THREE.MathUtils.clamp(camera.position.y,.18,2.8);camera.lookAt(controls.target)}
    const interaction=moving||changed;
    const desiredRatio=Math.min(devicePixelRatio||1,(quality==='high'?(mobile?1:1.25):(mobile?.8:1))*adaptiveScale);
    const transmissionScale=quality==='high'?.6:.3;
    if(Math.abs(pixelRatio-desiredRatio)>.01){pixelRatio=desiredRatio;renderer.setPixelRatio(pixelRatio);renderer.setSize(container.clientWidth,container.clientHeight);stats.pixelRatio=pixelRatio}
    renderer.transmissionResolutionScale=transmissionScale;stats.transmissionScale=transmissionScale;stats.renderMode=interaction?'interactive':'sharp-rest';
    lighting();camera.updateMatrixWorld();studio.prepare(camera,interaction,quality);renderer.info.reset();renderer.render(scene,camera);stats.drawnFrames++;measureFrame(now,cpuStart);
    inFrame=false;if(moving||changed||dirty)invalidate();else stats.idle=true;
  }
  controls.addEventListener('change',invalidate);controls.addEventListener('start',()=>{transition=false;focusedPreset=null;invalidate()});controls.addEventListener('end',invalidate);
  renderer.domElement.addEventListener('wheel',e=>{controls.enableZoom=interactive},{capture:true,passive:true});
  renderer.domElement.addEventListener('pointerdown',e=>{if(interactive&&e.pointerType==='touch')controls.enableZoom=true},{capture:true});
  function view(name){journey=null;pose={...structuredClone(VIEWS[name]??VIEWS.signature),zoom:1};transition=true;invalidate()}
  function setLight(values){const colorChanged=values.color&&values.color!==config.color,angleChanged=values.direction!==undefined&&values.direction!==config.direction;Object.assign(config,values);if(colorChanged){clearTimeout(colorTimer);colorTimer=setTimeout(rebuildEnvironment,180)}if(angleChanged)renderer.shadowMap.needsUpdate=true;lighting();invalidate();return{...config}}
  
  function setChapter(index){
    if(chapter===0&&index!==0)savedStudio={p:camera.position.toArray(),t:controls.target.toArray(),w:width,zoom:camera.zoom};
    chapter=index;active=true;interactive=index===0;controls.enabled=interactive;controls.enableZoom=false;
    container.classList.toggle('interactive',interactive);renderer.domElement.tabIndex=interactive?0:-1;
    if(interactive&&savedStudio){journey=null;pose=structuredClone(savedStudio);transition=true;invalidate()}else view(PAGE_VIEWS[index]);
  }
  function setQuality(value){if(value!=='auto')quality=value;stats.quality=value;invalidate()}
  function zoom(factor){transition=false;journey=null;camera.zoom=THREE.MathUtils.clamp(camera.zoom*factor,.65,2.5);projection();invalidate()}
  const originalColors=new Map([...mats].map(m=>[m.name,m.color?.clone()]));
  const paths=[
 {p:[2.385,1.175,7.8],t:[0,.65,0],shift:-.1,lift:0,fov:32},
 {p:[2.75,1.2,.8],t:[0,.55,0],shift:-.1,lift:0,fov:72},
 {p:[-2.45,1.25,2.65],t:[-.45,.65,1.3],shift:-.17,lift:0,fov:32},
 {p:[0,1.02,.45],t:[0,.78,1.02],shift:-.12,lift:0,fov:32},
 {p:[2.65,1.6,-7.8],t:[0,.6,0],shift:-.1,lift:0,fov:38},
 {p:[0,.9,7.5],t:[0,.62,0],shift:0,lift:-.07,fov:32},
  ];
  function applyPose(v){transition=false;journey=null;camera.zoom=1;camera.position.fromArray(v.p);controls.target.fromArray(v.t);framing.shift=container.clientWidth<701?0:v.shift;framing.lift=container.clientWidth<701?(v.lift||0)-.08:v.lift||0;camera.fov=container.clientWidth<701?Math.max(70,v.fov||32):(v.fov||32);projection();controls.update();active=true;invalidate()}
  function cinematic(progress){cinematicProgress=THREE.MathUtils.clamp(progress,0,1);if(interactive)return;const n=cinematicProgress*(paths.length-1),i=Math.min(paths.length-2,Math.floor(n)),v=n-i,e=v,a=paths[i],b=paths[i+1],mobile=container.clientWidth<701,ap=mobile&&a.fov===72?[2.7,1.25,6.5]:a.p,bp=mobile&&b.fov===72?[2.7,1.25,6.5]:b.p;applyPose({p:ap.map((x,k)=>THREE.MathUtils.lerp(x,bp[k],e)),t:a.t.map((x,k)=>THREE.MathUtils.lerp(x,b.t[k],e)),fov:THREE.MathUtils.lerp(a.fov,b.fov,e),shift:THREE.MathUtils.lerp(a.shift,b.shift,e),lift:THREE.MathUtils.lerp(a.lift,b.lift,e)});stats.progress=cinematicProgress;renderer.domElement.dataset.progress=cinematicProgress.toFixed(4)}
  function setInteractive(on){focusedPreset=null;interactive=on;controls.enabled=on;controls.minPolarAngle=on?.15:0;controls.maxPolarAngle=on?Math.PI/2-.025:Math.PI;controls.enableZoom=on;controls.enableDamping=on;container.classList.toggle('interactive',on);renderer.domElement.tabIndex=on?0:-1;if(on){pose=structuredClone(CONFIGURATION_VIEW);framing.shift=container.clientWidth<701?0:.17;framing.lift=container.clientWidth<701?-.16:0;viewConfiguration()}else{const fromP=camera.position.clone(),fromT=controls.target.clone();cinematic(cinematicProgress);pose={p:camera.position.toArray(),t:controls.target.toArray(),distance:camera.position.distanceTo(controls.target),w:7,zoom:1};camera.position.copy(fromP);controls.target.copy(fromT);viewConfiguration()}invalidate()}
  function viewConfiguration(){journey=null;transition=true;projection();onCameraMove();invalidate()}
  function cameraPreset(name){const presets={overview:CONFIGURATION_VIEW,front:{p:[0,1.3,8],t:[0,.6,0],distance:9},side:{p:[-2.75,1.4,0],t:[0,.55,0],distance:9},rear:{p:[2.65,1.6,-7],t:[0,.65,0],distance:8.6},cockpit:{p:[0,1.1,.35],t:[0,.78,1.02],distance:.75},wheel:{p:wheelTarget.clone().add(new THREE.Vector3(1.25,.4,1.3)).toArray(),t:wheelTarget.toArray(),distance:1.85}};if(!presets[name]||focusedPreset===name)return;focusedPreset=name;container.dataset.cameraPreset=name;pose={...presets[name],w:7,zoom:1};viewConfiguration()}
  function setEnvironment(name){if(!ENVIRONMENT_LIGHT[name])return;environmentName=name;studio.setEnvironment(name);architecture.setEnvironment(name);architecture.setVisible(true);architecture.setStrength(1);container.dataset.environment=name;container.dataset.studioMaterials=JSON.stringify(architecture.getSettings());lighting();renderer.shadowMap.needsUpdate=true;invalidate()}
  function setPaint(hex){for(const m of mats)if(['body_2','sm_152_T'].includes(m.name)){if(hex==='original')m.color.copy(originalColors.get(m.name));else m.color.set(hex)}invalidate()}
  function setWheels(hex){const m=[...mats].find(m=>m.name==='color_rims');if(m){if(hex==='original')m.color.copy(originalColors.get(m.name));else m.color.set(hex)}invalidate()}
  function setBodyColor(hex){bodyTintEnabled.value=hex==='original'?0:1;if(hex!=='original')bodyTint.value.set(hex);invalidate()}
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();container.dispatchEvent(new CustomEvent('scene-error',{detail:'Graphics context lost. Reload to restore the studio.'}));active=false});
  renderer.domElement.addEventListener('webglcontextrestored',()=>{active=true;renderer.shadowMap.needsUpdate=true;invalidate()});
  const visibility=()=>{if(document.hidden){hiddenAt=performance.now();if(frameId!==null)cancelAnimationFrame(frameId);frameId=null;stats.idle=true}else{if(journey&&hiddenAt!==null)journey.startedAt+=performance.now()-hiddenAt;hiddenAt=null;invalidate()}};document.addEventListener('visibilitychange',visibility);
  renderer.domElement.addEventListener('keydown',e=>{if(!interactive)return;if(['+','=','-','r','R'].includes(e.key)){e.preventDefault();if(e.key==='-')zoom(1/1.12);else if(e.key.toLowerCase()==='r')view('signature');else zoom(1.12)}});
  sceneReady=true;
  return{stats,filmPose(shift=0){const t=Math.min(1,Math.max(0,-shift/.17));applyPose({p:[2.635,1.525,8.2],t:[0,.65,0],shift,lift:0})},cinematic,setInteractive,cameraPreset,setEnvironment,setPaint,setWheels,setBodyColor,transitionPose(value){applyPose(value)},setChapter,view,setLight,setQuality,zoom,setCockpitFix,setHeadlightPower(value){studio.setHeadlightPower(value);invalidate()},setHeadlights(on){studio.setHeadlights(on);invalidate()},setSideStrength(value){studio.setSideStrength(value);invalidate()},setGlassVisible(on){if(glassMaterial){glassMaterial.visible=on;invalidate()}},setRearLights(on){if(rearMaterial){rearMaterial.emissiveIntensity=on?rearEmission:0;invalidate()}},lightPreset(name){return setLight(name==='soft'?{...initialLight(),brightness:.95,direction:25}:name==='contrast'?{...initialLight(),brightness:.5,direction:-30,exposure:-.4}:initialLight())},setReveal(v){if(v===0){journey=null;camera.position.fromArray(VIEWS.profile.p);controls.target.fromArray(VIEWS.profile.t);pose={...structuredClone(VIEWS.showcase),zoom:1};width=pose.w*1.22;transition=true;}reveal=v;active=true;renderer.shadowMap.needsUpdate=true;invalidate()},getSettings(){return{light:{...config},studio:studio.getSettings(),camera:{position:camera.position.toArray(),target:controls.target.toArray(),zoom:camera.zoom},quality}},dispose(){active=false;if(frameId!==null)cancelAnimationFrame(frameId);clearTimeout(colorTimer);document.removeEventListener('visibilitychange',visibility);observer.disconnect();controls.dispose();architecture.dispose();studio.dispose();environment?.dispose();pmrem.dispose();renderer.dispose()}};
}




