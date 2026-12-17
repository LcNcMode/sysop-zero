'use strict';
const {sin,cos,hypot,PI,exp,min,max,floor,abs,atan2}=Math,T=2*PI,$=i=>document.getElementById(i),sat=x=>max(0,min(1,x)),sm=x=>sat(x)**2*(3-2*sat(x)),mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,m)=>a.map(v=>v*m);
let canvas=$('view');
const ice=[.49,.77,1],white=[1,1,1],cyan=[.025,.8,1],blue=[.075,.18,1],pink=[1,.035,.36],mint=[.04,1,.56],lilac=[.54,.15,1],amber=[1,.4,.06],dark=[.034,.052,.082],zero=[0,0,0];
let seed=1234567;function rand(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296}
function list(cap){return {buf:new Float32Array(16*cap),n:0}}
const boxes=list(2300),solids=list(48000),light=list(12000);
function put(list,id,p,q,c,w,b=1,x=0,y=0,z=0,last=0){
 let d=list.buf,i=list.n++*16;
 d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];d[i+3]=id;
 d[i+4]=q[0];d[i+5]=q[1];d[i+6]=q[2];d[i+7]=w;
 d[i+8]=c[0]*b;d[i+9]=c[1]*b;d[i+10]=c[2]*b;d[i+11]=x;
 d[i+12]=y;d[i+13]=z;d[i+14]=last;
}
const box=(p,s,c,b=.65)=>put(boxes,0,p,s,c,0,b),
 rod=(p,q,w,c,b=.6,r=.05)=>put(solids,1,p,q,c,w,b,r),
 glow=(p,w,c,b=1)=>put(light,2,p,zero,c,w,b),
 ray=(p,d,w,c,b=1)=>put(light,3,p,add(p,mul(d,52)),c,w,b),
 ball=(p,w,c,b=.55)=>put(solids,4,p,p,c,w,b),
 label=(id,p,w,h,c,wave=0)=>put(solids,5,p,[w,h,id],c,wave);
const dancers=[];
for(let i=0;i<85;i++)for(let j=-34;j<=34;j++){
 let x=j*.53+.38*(rand()-.5),z=3.23+i*.53+.48*(rand()-.5);
 if(z>29&&z<32&&abs(x)<.68)continue;
 dancers.push([[x,1.48+.31*rand(),z],[rand()*T,rand(),rand()],rand()<.16?mul(ice,.59):[.045,.051,.08]])
}
function world(t,mode=0,pan=0,tilt=0,menu=false,gpu=true){
 boxes.n=solids.n=light.n=0;
 let i=min(t*24,5516.99),k=floor(i),a=score.subarray(k*23,k*23+23),b=score.subarray(k*23+23,k*23+46);
 let [x,y,z,yaw,pitch,roll,lens,ar,ag,ab,br,bg,bb,beat,pulse,power,low,mid,high,drop,air,burst,fade]=mix(Array.from(a),b,cuts.some(c=>c*24>k&&c*24<=k+1)?0:i-k);
 let A=[ar,ag,ab],B=[br,bg,bb],eye=[x,y,z],drones=t>=134.81&&t<157.17;
 let hit=instruments(t);
 if(!mode&&!menu)[eye,yaw,pitch,roll,lens]=direct(t,eye,yaw,pitch,roll,lens,hit);
 if(!menu){
 if(t>=149.73&&t<168.35){drones=false;A=ice;B=lilac;power=.3+.45*hit.lead+1.8*exp(-abs(t-164.61)*5)}
 if(t>=209.27){A=ice;B=amber;power*=1-sm((t-209.27)/12);fade=1-sm((t-227.7)/2)}
 power*=.97+.16*hit.kick+.09*hit.snare;
 }
 if(t>221.45&&!menu){[eye,yaw,pitch,roll,lens]=direct(t,eye,yaw,pitch,roll,lens,hit);pan=tilt=mode=0}
 if(mode===1){eye=[0,3.2,-1.06];yaw=PI;pitch=-.19;roll=0;lens=.46}
 if(mode===2){eye=[.05,1.89+.08*sin(beat*PI),31];yaw=0;pitch=.12;roll=0;lens=.64}
 if(mode===3){eye=[10*sin(t*.24),5.4+2.2*sin(t*.41),21+14*cos(t*.24)];yaw=atan2(-eye[0],eye[2]+2);pitch=atan2(4-eye[1],eye[2]+2);roll=.12*sin(t*.24);lens=.51}
 if(menu){eye=[.3,2.44,25];yaw=.01;pitch=.04;roll=0;lens=.67;power=1.16;fade=1;A=ice;B=cyan}
 yaw+=pan;pitch+=tilt;
 let F=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],r=[cos(yaw),0,sin(yaw)],up=[-sin(yaw)*sin(pitch),cos(pitch),cos(yaw)*sin(pitch)];
 let R=add(mul(r,cos(roll)),mul(up,-sin(roll))),U=add(mul(up,cos(roll)),mul(r,sin(roll)));
 let aspect=canvas.width/canvas.height,fx=2*lens*min(1.23,max(.79,1.7778/aspect));
 let o={...hit,F,R,U,eye,fx,fy:fx*aspect,A,B,t,low,mid,high,pulse,power,beat,drop,air,burst,fade,drones,gpu};
 if(drones&&mode===0)power*=.3;
 let idx=0;
 for(let [p,s,c] of dancers){
 idx++;
 let dx=p[0]-eye[0],dy=p[1]-eye[1],dz=p[2]-eye[2],d=dx*F[0]+dy*F[1]+dz*F[2];
 if(t>221.45)break;
 if(d<.17||abs(dx*R[0]+dy*R[1]+dz*R[2])>d/fx+1.1||abs(dx*U[0]+dy*U[1]+dz*U[2])>d/o.fy+1.5)continue;
 if(!gpu&&d>9&&s[2]>.49)continue;
 if(d<9&&gpu){closeDancer(o,p,s,c,d,idx);
 }else put(solids,6,p,s,c,0);
 let phones=sm((t-134.81-p[2]*.115)/4)*(1-sm((t-164.61)/1.55));
 if((d>=9||!gpu)&&s[2]<.052+phones*.52&&d>2)glow([p[0],p[1]+.28+.07*sin(beat+s[0]),p[2]],.33,ice,(.7+phones*.55)*(1-sm((t-211)/9)));
 }
 if(t>221.45)return finale(o),o;
 deck(o);festival(o);vault(o);
 if(t>=209.27){finale(o);return o}
 if(t>=149.73&&t<168.35){fracture(o);return o}
 if(drones)swarm(o);else rig(o);
 return o
}
function deck({A,B,pulse,t,low,eye}){
 box([0,.66,-2.31],[22,1.35,7.63],[.037,.046,.069]);
 box([0,1.89,0],[4.6,1.04,.89],[.018,.027,.049]);
 box([0,2.407,0],[4.72,.05,.96],[.088,.114,.145]);
 if(eye[2]>.41)for(let i=-72;i<=72;i++)box([i*.03,1.94,.45],[.013,.044+(.08+.5*low)*(.5+.5*sin(i*.28+t*6)*cos(t*3+i*.06))**3,.01],A,1.9);
 for(let s of [-1,1]){
 for(let j=0;j<10;j++)box([s*6.8,4.2+j*.41,-.95],[.86,.39,.62],[.027,.023,.04]);
 for(let j=0;j<4;j++){box([s*(3.25+j*1.13),1.69,.68],[1.06,.61,.8],[.039,.044,.065]);glow([s*(3.25+j*1.13),2.04,.68],.7,amber)}
 }
 if(eye[2]>5)return;
 for(let s of [-1,1]){
 let x=.585*s;box([x,2.47,0],[.49,.085,.67],dark);
 for(let i=0;i<72;i++){
 let fn=(k,r,y)=>[x+cos(k*T/72)*r,y,-.092+sin(k*T/72)*r];
 rod(fn(i,.144,2.52),fn(i,.144,2.558),.007,ice,i%2?.15:.37);
 rod(fn(i,.128,2.559),fn(i+1,.128,2.559),.003,(i+floor(t*48))%72<10?white:cyan,1.5);
 rod(fn(i,.051,2.557),fn(i+1,.051,2.557),.002,A,.67)}
 box([x,2.524,.199],[.27,.022,.177],[.006,.012,.02]);
 for(let i=-32;i<=32;i++)box([x+i*.0037,2.537,.2],[.002,.003,.012+.08*abs(sin(i*17+t*8)*cos(i*.2+t*3))],i<0?cyan:amber,1);
 for(let i=0;i<8;i++)box([x-.14+i*.04,2.519,-.28],[.029,.008,.021],i%3?cyan:amber,1.3);
 for(let i=0;i<12;i++)rod([x+.19,2.51,i*.045-.27],[x+.19,2.54,i*.045-.27],.013,ice,.15)}
 box([0,2.47,0],[.62,.09,.69],dark);
 for(let l=-4;l<=4;l++){
 let x=l*.061;
 for(let k=0;k<6;k++){
 let z=k*.058-.031;rod([x,2.52,z],[x,2.57,z],.019,[.11,.14,.18],.27);
 box([x,2.571,z],[.004,.003,.02],ice,.72)}
 box([x,2.519,-.17],[.01,.006,.162],zero);
 box([x,2.534,-.18+.061*sin(l*13)],[.048,.022,.023],ice,.36);
 for(let k=0;k<19;k++)box([x+.026,2.52,k*.009-.21],[.006,.004,.005],k<13?mint:amber,k<9+7*low+3*sin(l)?1.5:.04)}
 label(6,[0,2.527,-.303],.432,.076,[.49,.54,.61]);
}
function festival({t,beat,eye}){
 [[-4.4,10],[4.8,13],[-3.4,19],[5,24]].forEach(([x,z],i)=>{
 let k=beat*1.35+i*7.9,s=i%2?1:-1,y=4+.15*sin(k);x+=.29*sin(k*.57);
 rod([x,1.59,z],[x,y,z],.017,ice,.32);
 label(i,[x+s*.97,y-.52,z],1.96,1.04,[[.54,.015,.11],[.012,.12,.43],[.014,.29,.21],[.52,.13,.01]][i],.14)});
 for(let i=0;i<2;i++)for(let start of [55.8,115.2,126.6,193.5]){
 if(start===55.8&&i||start===126.6&&!i)continue;
 let u=t-start-i*.28,lift=sm(u/.77)*(1-sm((u-4.5)/.68));if(!lift)continue;
 let k=beat*1.37+i*2.4,p=[(i?-1.48:1.48)+.083*sin(k),.61+1.75*lift+.052*cos(k),2.77+i*.04];
 label(i+4,p,2.59,.745,i?[.04,.017,.19]:[.47,.014,.073],.054);
 for(let a of [-1.25,1.25]){let h=add(p,[a,.31,-.047]);rod(h,add(h,[0,-.8,.34]),.058,[.31,.16,.12]);ball(h,.066,[.28,.17,.13])}}
 for(let i=0;i<4;i++){
 let dt=t-30.18-i*.41;if(dt<0||t>209)continue;
 let period=1.48+.109*i,r=.425+.026*i,n=dt/period,q=floor(n),v=n-q;
 let path=j=>[14.6*sin(j*(.41+i*.031)+i*1.571+.68),2.06+r+4.9*period**2*v*(1-v),24.3-19.4*cos(j*(.309+i*.027)+i*1.41)];
 ball(mix(path(q),path(q+1),v),r,[white,pink,cyan,amber][i])}
}
function swarm({t,beat}){
 let u=t-134.81,f=sm((u-2.2)/3.7),g=sm((u-8.3)/3.8),scatter=sm((u-17)/5);
 const V=[[-3,1,0],[-1.8,2.4,0],[1.8,2.4,0],[3,1,0],[0,-2.7,0],[-1.26,1,0],[1.26,1,0],[0,2.4,0]],edges=[[0,1],[1,2],[2,3],[3,4],[4,0],[0,5],[5,6],[6,3],[1,5],[5,4],[4,6],[6,2],[5,7],[7,6]];
 seed=8391;
 for(let i=0;i<392;i++){
 let s=i/392,theta=T*s*3+u*.88,rad=1+3.1*s,[a,b]=edges[floor(i/28)],j=mix(V[a],V[b],i%28/28),turn=.5*sin(.93*u);
 let l=floor(i/2)%28/27,k=floor(i/56)/6;
 let p=mix([rad*cos(theta),rad*sin(theta)*.78,1.2*sin(T*s*2+u)],[j[0]*cos(turn),j[1],j[0]*sin(turn)],f);
 p=mix(p,[(i%2?1:-1)*(.14+l*(6.25-k*2.9)),.6-2.8*k+l*(2.25+.53*sin(u*2.6))-.72*sin(l*5.7),1.2*l*sin(u*2.6)],g);
 p=mix(p,[(rand()-.5)*34,rand()*9-3,rand()*14-4],scatter);
 let h=sat(cos(s*T*4-beat*1.57))**5;
 glow(add(p,[0,7,-2.4]),.22+.12*h,mix(floor(i/56)%2?cyan:lilac,white,.21+.79*h),1.3*(1-sm((u-20)/2.3)))}
}
function rig({A,B,beat,t,low,power,drop,pulse,mid,high,burst,air,F,gpu}){
 let top=[0,6.45+.35*sin(t*1.72),-4.1],r=2.2+.65*low+.48*mid;
 for(let i=0;i<12;i++){
 let at=k=>add(top,[r*cos(k*PI/6+beat*.12),r*.21,r*sin(k*PI/6+beat*.12)]),p=at(i);
 rod(p,at(i+1),.023,A,1.4);
 for(let y of [1.51,-1.27])rod(p,add(top,[0,y*r,0]),.021,mix(A,B,i%2),1.55);
 glow(p,.96,A,.44+high)}
 for(let j=0;j<4;j++)for(let i=0;i<64;i++){
 if(i%16>11)continue;let at=k=>add(top,[(4.6+j*.61)*cos(k*PI/32+t*.19+j*.6),(4.6+j*.61)*sin(k*PI/32+t*.19+j*.6),-j*.36]);
 rod(at(i),at(i+1),.036,j%2?A:B,.24+.7*pulse)}
 for(let j=0;j<13;j++)for(let s of [-1,1]){
 let z=j*3.79,chase=(.5+.5*cos(j*.8-beat*1.57))**4,c=j%2?A:B,p=[s*16.5,6,z],q=[s*10.4,11.8,z];
 rod(p,q,.049,c,(.12+chase)*power);rod(q,[s*4,11.8,z],.05,c,(.12+chase)*power);
 rod(p,[s*16.5,0,z],.097,[.043,.05,.07],.18);
 glow(q,1.5,c,power);glow(p,.89,amber,power*.71);
 if(drop>.4&&chase>.35)ray(q,[-.57*s,-.59,.29*sin(beat*.8+j)],1.2,c,.37*power);
 for(let k=0;k<3;k++)ray(p,[-s*.83,.08+.16*sin(t*3+j+k*.4),-.48+k*.19+.32*cos(t*2+j)],.66,j%3?B:A,.18*power)}
 for(let j=-4;j<4;j++)for(let row=0;row<2;row++){
 let p=[(j+.5)*2.34,4.38+row*2.35,-2];
 for(let k=-4;k<=4;k++){
 let a=k*(.08+.066*mid)+.48*sin(beat*.66+j*.48+row)+.03*j;
 let e=.24+row*.34+.26*cos(beat*.785+j*.61+k*.63)+.12*sin(beat*1.57+k)+.14*pulse;
 let dir=[sin(a)*cos(e),sin(e),cos(a)*cos(e)],h=.49+.46*cos(k*132+j*67+t*3);
 ray(p,dir,1.26+.5*sin(k*31+j),row?A:B,(.41*h+.052)*power);
 if(gpu)ray(p,dir,.25,mix(A,white,.55),.53*h*power)}
 glow(p,2.05,mix(A,white,.61),power*2)}
 for(let j=-9;j<=9;j++){
 let p=[j*1.87,5.5+.9*cos(j*.52),47],c=j%3?A:B;
 for(let k=-2;k<=2;k++)ray(p,[sin(.31*sin(t*1.7+j*.39)+k*.14),.06+.155*cos(t*2+j*.45+k*.49),-1],.78,c,(.29+.21*pulse)*power);
 glow(p,2.6,c,power*1.5)}
 let dir=F[2]>0?-1:1,base=dir<0?46:-1.6,level=power*(drop+.63*air);
 if(level>.01){
 let mode=floor((beat+.15)/8)%4;
 if(mode===2||t>164.6&&t<168.35){
 for(let j=0;j<12;j++){
 let at=i=>[6.39*cos(i*PI/4+j*.094+beat*.143),6.54+3.45*sin(i*PI/4+j*.094+beat*.143),base+dir*(2+3.55*j)];
 for(let i=0;i<8;i++){
 let c=j%3?cyan:pink,b=(.22+sat(cos(beat*1.57-j*.83))**4*1.5)*level;
 rod(at(i),at(i+1),.015,c,b);glow(at(i),.55,c,b)}
 }}else for(let s of [-1,1])for(let j=-19;j<=19;j++){
 let q=j/19,c=s>0?mode===3?pink:mint:cyan;
 let p=mode===1?[q*10,5.3+1.3*sin(q*PI*2-beat*.78),base]:[s*8.15,5.25,base];
 ray(p,[-s*.28+q*.69,.09+.12*sin(beat*.785)*s+(mode===3?.24*cos(beat*.78):.035)*q,dir],.095,c,level*(.51+.65*sat(cos(q*6-beat*1.57))**8))}
 }
 seed=9321;
 if(burst<7)for(let i=0;i<(gpu?2200:450);i++){
 let age=burst-rand()*.68,x=(i%2?1:-1)*(3.1+(rand()-.55)*12*(1-exp(-age))),z=1.6+(2+17*rand())*(1-exp(-age*.64)),y=1.56+(5+6*rand())*(1-exp(-age*2.35))-age*1.61;
 if(age>0&&y>1.6){let p=[x+.23*sin(i+t*2),y,z];
 if(i<1100)rod(p,add(p,[.052*cos(i+t*8),.052*sin(i+t*8),.02]),.012,i%3?amber:white,.32+1.6*sat(sin(i+t*9)));
 else glow(p,.12,i%3?amber:white,.81)}}
}
