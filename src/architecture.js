import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
export async function createArchitecture(scene){
 const {scene:room}=await new GLTFLoader().loadAsync('assets/studio-v1.glb');
 const group=new THREE.Group();group.name='Studio V1';
 room.position.set(.485,-.04,-4);group.add(room);
 const floors=new Set(),walls=new Set(),strips=new Set();
 room.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=o.name==='ground';if(o.name==='ground')o.userData.reflectionFloor=true;for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(o.name==='ground')floors.add(m);else if(m.name==='Material')walls.add(m);else if(m.name==='lights')strips.add(m);for(const key of ['map','normalMap','roughnessMap','metalnessMap'])if(m[key])m[key].anisotropy=16;}}});
 RectAreaLightUniformsLib.init();const lights=[];
 for(const x of [-3.12,3.12]){const l=new THREE.RectAreaLight('#ffffff',.12,.18,20);l.position.set(x,1.5,0);l.lookAt(0,1,0);group.add(l);lights.push(l)}
 const top=new THREE.RectAreaLight('#ffffff',.08,5.8,18);top.position.set(0,2.98,0);top.lookAt(0,0,0);group.add(top);lights.push(top);
 const fill=new THREE.HemisphereLight('#ffffff','#111111',.08);group.add(fill);scene.add(group);
 const modes={dark:{wall:'#090a0a',floor:'#bfc1bf',roughness:.2,ambient:1,emission:12},light:{wall:'#b7bab7',floor:'#e0e2df',roughness:.38,ambient:1.7,emission:9},night:{wall:'#050606',floor:'#818681',roughness:.24,ambient:.3,emission:8}};
 let mode=modes.dark,strength=1;
 function updateLights(){lights.forEach((l,i)=>l.intensity=(i===2?.08:.12)*strength*mode.ambient);fill.intensity=.08*strength*mode.ambient}
 function setEnvironment(name){
  mode=modes[name]??modes.dark;
  for(const m of walls){m.color.set(mode.wall);m.roughness=mode.roughness;m.metalness=0}
  for(const m of floors){m.color.set(mode.floor);m.metalness=0;m.roughness=.5;m.normalScale?.set(.45,.45)}
  for(const m of strips){m.emissive.set('#ffffff');m.emissiveIntensity=mode.emission}
  updateLights();
 }
 setEnvironment('dark');
 room.updateMatrixWorld(true);const ground=room.getObjectByName('ground'),floorY=new THREE.Box3().setFromObject(ground).max.y;
 return{floorY,setEnvironment,getSettings(){return{wall:[...walls][0]?.color.getHexString(),floor:[...floors][0]?.color.getHexString(),emission:mode.emission}},setVisible(v){group.visible=v},setStrength(v){strength=v;updateLights()},dispose(){room.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material])){for(const k of ['map','normalMap','roughnessMap','metalnessMap'])m[k]?.dispose();m.dispose()}});scene.remove(group)}};
}


