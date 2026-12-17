'use strict';
// The same music clock drives the moving truss, phone wave, facets and camera.
function direct(t,eye,yaw,pitch,roll,lens,hit){
 let aim=(pos,target,bank,l)=>{
 let [x,y,z]=add(target,mul(pos,-1));return [pos,atan2(x,-z),atan2(y,hypot(x,z)),bank,l]};
 if(t<15.2){
 let u=sm((t-1.6)/13.6),a=sin(PI*u);
 return aim([.19*sin(t*1.1)-1.4*a,1.64+1.23*u+.13*a*sin(t*1.57),31-5.8*a],[.18*sin(t*.71),4.75+2.7*a,-1.7],.019*cos(t*1.37)-.056*a,.66-.078*a)}
 if(t>=149.73&&t<168.35){
 let u=sm((t-149.73)/14.88),v=max(0,t-164.61),a=1.35*sin(PI*u),z=34-19*u+6*sm(v/3.74);
 return aim([12*sin(a)-4*sm(v/3),4.2+6*sin(PI*u)+1.4*u-2*sm(v/3),z],[0,9.3-4*sm(v/3),1.2],.11*sin(u*T)-.19*sin(v*1.5)*exp(-v),.64+.038*u-.25*(1-exp(-v*5)))}
 if(t>=209.27){
 let u=sm((t-209.27)/11.9),v=sm((t-209.87)/5.8),z=-1.05+32.05*u,y=3.2+3.1*sin(PI*u)-1.56*u;
 return [[-2.25*sin(u*T),y,z],PI*(1-v),-.27+.37*sm((t-212)/9),.019*u+.087*sin(u*T),.47+.19*u]}
 return [eye,yaw,pitch+.002*hit.kick,roll,lens-.006*hit.kick]
}
function vault(o){
 let {t,A,B,power,beat,snare,lead,hat,gpu}=o;
 let open=sm((t-134.81)/7)*(1-sm((t-164.61)/4)),end=1-sm((t-209.27)/11);
 if(!gpu)return;
 if(t<15.2){
 for(let j=0;j<8;j++){
 let p=[(j-3.5)*2.34,6.8,-1.85];
 glow(p,2,white,2.4*power);
 for(let i=-5;i<=5;i++){
 let h=i*.079+.13*sin(t*.71+j*.27);
 ray(p,[h+(j-3.5)*.11,.38+.085*cos(i*.88+t*1.1+j*.37),1],.71,mix(ice,white,.66),power*(.52+.45*lead))
 }}}

 for(let j=0;j<12;j++){
 let z=j*4.65-4.8,c=j%2?A:B,b=.09+.46*sat(cos(beat*.785-j*.62))**8;
 for(let s of [-1,1]){
 let a=[s*(17+open*12),8+open*19,z],q=[s*(8+open*14),14+open*23,z],p=[s*open*14,15+open*25,z];
 for(let h of [0,.38]){rod(add(a,[0,h,0]),add(q,[0,h,0]),.071,dark,1);rod(add(q,[0,h,0]),add(p,[0,h,0]),.066,dark,.72)}
 for(let i=0;i<12;i++)rod(add(mix(a,q,i/12),[0,i%2*.38,0]),add(mix(a,q,(i+1)/12),[0,(i+1)%2*.38,0]),.028,ice,.13);
 rod(a,q,.02,c,b*end*power);
 glow(q,.47,c,(.24+snare*1.7)*end*power)
 }}
 if(open>0){
 seed=338;
 for(let i=0;i<1350;i++){
 let p=[(rand()-.5)*70,4+rand()*39,rand()*54-21];
 glow(p,.06+.18*rand(),mix(ice,lilac,rand()),open*(.37+lead*.63)*(.13+.87*sin(i+t)**2))
 }}
 if(t<134.81||t>=168.35){
 for(let side of [-1,1])for(let i=0;i<7;i++){
 let a=i*.19-.54+side*.52*sin(beat*.39),c=side<0?A:B;
 ray([side*5.7,4.7,-1.45],[sin(a),.28+.087*i+.25*cos(t+i*.19),.9],.5+.2*hat,mix(c,white,.49),(.18+.64*lead)*power*end)
 }}
}
function fracture(o){
 let {t,beat,lead,snare,hat,gpu}=o;
 let u=t-149.73,v=max(0,t-164.61),scale=sm(u/3.1)*(1-sm(v/3.74));
 let a=u*.37+.75*sm(u/13)+v*1.6,rad=3.4*scale*(1+.055*lead),y=8.9+.43*sin(t*1.6);
 let point=(j,r,h)=>[rad*r*cos(j*PI/6+a),rad*h,rad*r*sin(j*PI/6+a)];
 let anchor=[0,y,1.2];seed=707;
 for(let i=0;i<12;i++){
 let p=point(i,1,.29),q=point(i+1,1,.29),b=point(i+.5,.57,.84),k=point(i+1.5,.57,.84);
 for(let tri of [[p,q,[0,-1.27*rad,0]],[p,b,q],[q,b,k],[b,k,[0,.86*rad,0]]]){
 let out=mul(add(add(tri[0],tri[1]),tri[2]),.333),speed=(1-exp(-v*1.64))*(1.9+rand()*4),
 center=add(anchor,add(mul(out,1+speed),[(rand()-.5)*speed,speed*(rand()-.27)-v*v*.69,rand()*speed*1.42]));
 let c=mix(i%2?cyan:lilac,white,.18+.66*sat(cos(i*7+u*3.1))**6);
 let pts=tri.map(p=>add(center,mul(add(p,mul(out,-1)),.98-.5*sm(v))));
 for(let j=0;j<3;j++){
 let p=pts[j],q=pts[(j+1)%3];rod(p,q,.019*scale,c,1.7*scale);
 if(gpu)for(let l=0;l<10;l++)glow(mix(p,q,l/10),.12*scale,c,(.63+hat)*scale)
 }
 if(gpu)put(solids,7,pts[0],pts[1],c,0,1,0,...pts[2]);
 glow(center,.64,c,(.25+lead)*scale);
 if(v>0)ray(center,[out[0]*.15,out[1]*.11,1],.21,c,(1.6+snare)*scale)
 }}
 glow(anchor,6,ice,scale*(.29+lead*.38+exp(-abs(t-164.61)*8)*6))
}
function finale(o){
 let {t,lead,gpu}=o,u=t-209.27;
 seed=51;
 for(let i=0;i<(gpu?850:110);i++){
 let x=rand()*28-14,z=rand()*32,y=rand()*12+3-u*(.5+.4*rand());
 if(y<1.6)continue;
 let a=[x+.62*sin(i+t),y,z];
 rod(a,add(a,[.045*sin(i+t*3),.045*cos(i+t*3),.025]),.012,i%4?ice:amber,(.53+lead)*(1-sm((u-7)/6)))
 }
 glow([0,4.75,-1.7],1.25+lead*1.45,ice,1.9*(1-sm((u-14)/1.8)));
 let g=sm((u-15.5)/1.5);if(!g)return;
 // Simple single-stroke signature in world space.
 let paths=['0046|0640','062046|1434','06004640','062046|1434','06003041453606','000416364540'];
 for(let i=0;i<6;i++)for(let str of paths[i].split('|')){
 let p=n=>[(i*6+Number(str[n])-17)*.38,4.75+(3-Number(str[n+1]))*.38,-1.7];
 for(let j=2;j<str.length;j+=2)rod(p(j-2),p(j),.043,ice,g*4.15)
 }
}
