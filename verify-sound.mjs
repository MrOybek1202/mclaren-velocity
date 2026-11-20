import assert from 'node:assert/strict';
import {createSoundscape} from './src/sound.js';

let contexts=0,instance;
class Param{value=0;setValueAtTime(v){this.value=v}linearRampToValueAtTime(v){this.value=v}exponentialRampToValueAtTime(v){this.value=v}cancelScheduledValues(){}}
class AudioNode{gain=new Param();frequency=new Param();Q=new Param();pan=new Param();connect(){}disconnect(){this.disconnected=true}start(){this.started=true}stop(){this.stopped=true}}
class Context{
 constructor(){contexts++;instance=this;this.state='suspended';this.sampleRate=1000;this.currentTime=0;this.destination={};this.nodes=[]}
 node(){const n=new AudioNode();this.nodes.push(n);return n}
 createGain(){return this.node()}createBufferSource(){return this.node()}createBiquadFilter(){return this.node()}createOscillator(){return this.node()}createStereoPanner(){return this.node()}
 createBuffer(_channels,length){const data=new Float32Array(length);return{getChannelData:()=>data}}
 async resume(){this.state='running'}async suspend(){this.state='suspended'}async close(){this.state='closed'}
}
const video={muted:true},sound=createSoundscape({getVideo:()=>video,AudioContextClass:Context});
sound.motion();assert.equal(contexts,0,'muted visit creates no audio context');
sound.setEnabled(true);assert.equal(video.muted,false);assert.equal(contexts,1);
sound.motion(1);assert.equal(sound.getState().motions,1);sound.motion(1);assert.equal(sound.getState().motions,1,'trackpad bursts do not stack cues');
assert.ok(instance.nodes.some(n=>n.started),'motion produces audio sources');
sound.setEnabled(false);assert.equal(video.muted,true);assert.equal(sound.getState().voices,0);assert.equal(instance.nodes[0].gain.value,0,'mute closes the effects master');
sound.setEnabled(true);assert.equal(contexts,1,'toggles reuse one context');
instance.currentTime=2;sound.motion(-1);assert.equal(sound.getState().motions,2);
sound.setHidden(true);assert.equal(video.muted,true);assert.equal(instance.state,'suspended');assert.equal(sound.getState().voices,0);
sound.motion();assert.equal(sound.getState().motions,2,'hidden tab stays quiet');
sound.setHidden(false);assert.equal(video.muted,false);assert.equal(instance.state,'running');
instance.currentTime=4;sound.tap();assert.equal(sound.getState().voices,1);sound.dispose();assert.equal(instance.state,'closed');assert.equal(sound.getState().voices,0);assert.equal(video.muted,true);
assert.equal(sound.setEnabled(true),false,'disposed audio cannot restart');
console.log('PASS: lazy audio, original video mute, gesture throttle, single context, visibility pause and disposal');
