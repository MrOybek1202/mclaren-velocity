// One lazy audio context; no downloads, animation loop or per-frame audio work.
export function createSoundscape({getVideo=()=>null,onState=()=>{},AudioContextClass=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
 let context=null,master=null,noise=null,enabled=false,hidden=false,disposed=false,lastMotion=-Infinity,lastTap=-Infinity,motions=0;
 const voices=new Set();
 const getState=()=>({enabled,context:context?.state??'idle',voices:voices.size,motions});
 const report=()=>onState(getState());
 function stopVoices(){for(const voice of [...voices])voice.release()}
 function initialize(){
  if(context||!AudioContextClass||disposed)return;
  context=new AudioContextClass();master=context.createGain();master.gain.value=0;master.connect(context.destination);
  noise=context.createBuffer(1,Math.ceil(context.sampleRate*2),context.sampleRate);
  const samples=noise.getChannelData(0);let previous=0;
  for(let i=0;i<samples.length;i++){previous=previous*.94+(Math.random()*2-1)*.06;samples[i]=previous*3}
  context.onstatechange=report;
 }
 function synchronize(){
  const audible=enabled&&!hidden&&!disposed,video=getVideo();if(video)video.muted=!audible;
  if(master){master.gain.cancelScheduledValues(context.currentTime);master.gain.setValueAtTime(audible?.22:0,context.currentTime)}
  report();
 }
 function setEnabled(value){
  if(disposed)return false;enabled=!!value;
  if(enabled){try{initialize();if(!hidden&&context?.state==='suspended')context.resume().catch(()=>{})}catch{/* Video sound remains available without Web Audio. */}}
  else stopVoices();
  synchronize();return enabled;
 }
 function voice(sources,nodes,duration){
  let released=false;
  const value={release(){if(released)return;released=true;for(const source of sources){source.onended=null;try{source.stop()}catch{}}for(const node of [...sources,...nodes])node.disconnect();voices.delete(value);report()}};
  voices.add(value);sources[0].onended=value.release;
  for(const source of sources){source.start(context.currentTime);source.stop(context.currentTime+duration)}
  report();
 }
 function motion(direction=1,duration=1.2){
  if(!enabled||hidden||disposed||context?.state!=='running'||voices.size>=3)return;
  const now=context.currentTime;if(now-lastMotion<.12)return;lastMotion=now;
  duration=Math.max(.35,Math.min(1.8,duration));
  const source=context.createBufferSource(),filter=context.createBiquadFilter(),envelope=context.createGain(),low=context.createOscillator(),lowGain=context.createGain();
  source.buffer=noise;filter.type='bandpass';filter.Q.value=.65;
  filter.frequency.setValueAtTime(450,now);filter.frequency.exponentialRampToValueAtTime(1900,now+duration*.45);filter.frequency.exponentialRampToValueAtTime(320,now+duration);
  envelope.gain.setValueAtTime(0,now);envelope.gain.linearRampToValueAtTime(.32,now+duration*.35);envelope.gain.linearRampToValueAtTime(0,now+duration);
  source.connect(filter);filter.connect(envelope);
  const pan=context.createStereoPanner?.();if(pan){envelope.connect(pan);pan.connect(master);pan.pan.setValueAtTime(direction>0?-.25:.25,now);pan.pan.linearRampToValueAtTime(direction>0?.25:-.25,now+duration)}else envelope.connect(master);
  low.type='sine';low.frequency.setValueAtTime(direction>0?85:65,now);low.frequency.exponentialRampToValueAtTime(42,now+duration);
  lowGain.gain.setValueAtTime(0,now);lowGain.gain.linearRampToValueAtTime(.055,now+duration*.3);lowGain.gain.linearRampToValueAtTime(0,now+duration);low.connect(lowGain);lowGain.connect(master);
  motions++;voice([source,low],[filter,envelope,lowGain,...(pan?[pan]:[])],duration);
 }
 function tap(){
  if(!enabled||hidden||disposed||context?.state!=='running'||voices.size>=3)return;
  const now=context.currentTime;if(now-lastTap<.09)return;lastTap=now;
  const source=context.createOscillator(),envelope=context.createGain();source.type='sine';source.frequency.setValueAtTime(740,now);source.frequency.exponentialRampToValueAtTime(480,now+.06);
  envelope.gain.setValueAtTime(0,now);envelope.gain.linearRampToValueAtTime(.075,now+.007);envelope.gain.linearRampToValueAtTime(0,now+.065);source.connect(envelope);envelope.connect(master);voice([source],[envelope],.07);
 }
 function setHidden(value){hidden=!!value;if(hidden){stopVoices();context?.suspend().catch(()=>{})}else if(enabled&&context?.state==='suspended')context.resume().catch(()=>{});synchronize()}
 function dispose(){disposed=true;enabled=false;stopVoices();synchronize();if(context){context.onstatechange=null;context.close().catch(()=>{})}}
 report();return{setEnabled,motion,tap,setHidden,getState,dispose};
}
