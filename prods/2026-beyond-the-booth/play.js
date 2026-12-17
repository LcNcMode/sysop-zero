'use strict';
let gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'}),draw;
let dust=null;
function fallback(){
 if(gl){const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;gl=null}
 draw=painter(canvas.getContext('2d'));$('quality').hidden=true
}
try{if(gl)draw=renderer(gl);else fallback()}catch(e){console.warn(e);fallback()}
const engineName=()=>gl?(dust&&!$('foil').hidden&&$('quality').selectedIndex!==1?'WebGL 2 + WebGPU':'WebGL 2'):'Canvas 2D · simplified';
$('engine').textContent=engineName();
if(gl&&navigator.gpu)initParticles($('foil')).then(f=>{dust=f;$('engine').textContent=engineName()}).catch(e=>console.info(e.message));
let movie=$('movie');
$('watch').onclick=()=>{$('trailer').hidden=false;movie.currentTime=0;movie.play().catch(()=>{})};
$('close').onclick=movie.onended=()=>{movie.pause();$('trailer').hidden=true};
if(!gl){$('watch').className='primary';$('full').className='';$('watch').textContent='▶ Trailer · 40s'}

const audio=$('track'),bar=$('bar'),meter=$('meter'),seek=$('seek'),angle=$('angle');
let menu=true,testing=false,pan=0,tilt=0,drag=null,scale=1,last=-1000,dirty=true,idle=0,epoch=0,n=0,fps=0,total=0,elapsed=0,prev=0;
function wake(){bar.classList.remove('idle');idle=performance.now()+3300;dirty=true}
function size(){
 let preset=$('quality').selectedIndex,limit=gl?[matchMedia('(pointer:coarse)').matches?1366:1920,960,2560][preset]:800;
 let r=min(devicePixelRatio*(preset===2?1.4:1),2.5,limit/max(innerWidth,innerHeight))*scale;
 canvas.width=max(1,Math.round(innerWidth*r));canvas.height=max(1,Math.round(innerHeight*r));dirty=true
}
$('quality').onchange=()=>{scale=1;$('foil').style.display=$('quality').selectedIndex===1?'none':'';size();wake()};
size();addEventListener('resize',size);
function reset(){pan=tilt=0;wake()}
function resume(){audio.play().catch(e=>{if(e.name!=='AbortError'){finish();meter.hidden=false;meter.textContent=e.message}})}
function start(test){
 testing=test;menu=false;angle.selectedIndex=0;reset();epoch=prev=performance.now();n=total=elapsed=fps=0;
 $('intro').hidden=true;bar.hidden=false;meter.hidden=!test;meter.textContent='';seek.min=test?12.5:0;seek.max=test?42.5:229.92;seek.disabled=test;$('jump').hidden=test;
 audio.currentTime=+seek.min;resume()
}
function finish(){
 if(menu)return;
 audio.pause();menu=true;$('intro').hidden=false;bar.hidden=true;meter.hidden=true;
 if(testing&&elapsed>0)$('test').textContent='Retest · '+(total*1000/elapsed).toFixed(1)+' FPS';
 testing=false;reset()
}
$('test').onclick=()=>start(true);$('full').onclick=()=>start(false);$('exit').onclick=finish;audio.onended=finish;
$('pause').onclick=()=>audio.paused?resume():audio.pause();
audio.onpause=()=>{$('pause').textContent='Play';wake()};
audio.onplaying=()=>{$('pause').textContent='Pause';prev=epoch=performance.now();n=0;wake()};
seek.oninput=()=>{audio.currentTime=+seek.value;wake()};audio.onseeked=wake;
angle.onchange=reset;
$('jump').onchange=e=>{if(e.target.value==='')return;audio.currentTime=+e.target.value;angle.selectedIndex=0;e.target.selectedIndex=0;reset()};$('stats').onclick=()=>{meter.hidden=!meter.hidden;wake()};
$('wide').hidden=!document.documentElement.requestFullscreen;
$('wide').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
bar.onpointerdown=wake;bar.onpointermove=wake;
canvas.onpointerdown=e=>{if(menu)return;wake();drag=[e.clientX,e.clientY,pan,tilt];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(!drag)return;pan=drag[2]+(drag[0]-e.clientX)*3/innerWidth;tilt=max(-1.25,min(1.25,drag[3]+(e.clientY-drag[1])*2/innerHeight));wake()};
canvas.onlostpointercapture=()=>drag=null;canvas.ondblclick=reset;
addEventListener('keydown',e=>{if(!$('trailer').hidden&&e.key==='Escape')$('close').click();if(menu||e.target.matches('select,input'))return;if(e.code==='Space'){e.preventDefault();$('pause').click()}if(e.key==='r')reset();if(e.key==='Escape')finish()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();audio.pause()});canvas.addEventListener('webglcontextrestored',()=>{draw=renderer(gl);wake()});
function loop(now){
 requestAnimationFrame(loop);
 if(menu||audio.paused&&!dirty)return;
 last=now;dirty=false;
 let t=audio.currentTime;
 if(testing&&t>=42.5){finish();return}
 let o=world(t,angle.selectedIndex,pan,tilt,false,!!gl);
 draw(o);
 if(dust&&$('quality').selectedIndex!==1){try{dust(o,canvas.width,canvas.height)}catch(e){dust=null;$('foil').hidden=true}}
 if(menu)return;
 if(now>idle&&!audio.paused)bar.classList.add('idle');
 seek.value=t;$('clock').textContent=floor(t/60)+':'+String(floor(t%60)).padStart(2,'0');
 if(!audio.paused){
 if(now>prev){elapsed+=now-prev;total++;n++}prev=now;
 if(now-epoch>=1050){
 fps=n*1000/(now-epoch);epoch=now;n=0;
 if(!$('quality').selectedIndex&&(gl||scale>.7)&&((fps<28&&scale>.52)||(fps>52&&scale<1))){scale=max(.52,min(1,scale*(fps<28?.82:1.08)));size()}
 }}
 if(!meter.hidden)meter.textContent=engineName()+' · '+canvas.width+'×'+canvas.height+' · '+fps.toFixed(1)+' FPS'+(testing?'\nFlight test · '+max(0,42.5-t).toFixed(1)+' s':'')
}
requestAnimationFrame(loop);
