'use strict';
// Stable cast, all movement evaluated on the music clock for deterministic seeks.
const complexions=[[.22,.11,.075],[.45,.24,.155],[.3,.16,.11],[.145,.077,.06],[.35,.20,.145]],
 hairTones=[[.029,.021,.028],[.049,.029,.026],[.15,.058,.035],[.28,.19,.095],[.023,.022,.035],[.065,.044,.035]],
 shirts=[[.16,.024,.048],[.064,.04,.13],[.026,.092,.096],[.12,.13,.14],[.04,.05,.077]];
function closeDancer(o,p,s,c,d,idx){
 const {A,B,t,beat,power,air,drop,snare=0,kick=0,hat=0}=o,[ph,en,st]=s,[x,y,z]=p;
 const skin=complexions[idx%5],hair=hairTones[floor(ph*9)%6],shirt=idx%7<2?shirts[floor(st*5)]:c;
 const wave=.055*z+.022*abs(x),b=beat*T+.31*ph+wave,
    build=max(sm((t-25.1-wave)/3.7)*(1-sm((t-30.18)/.5)),sm((t-158.3-wave)/4)*(1-sm((t-164.61)/.5))),
    jump=(.5+.5*cos(b))**2*en*(.045+drop*.26+.026*kick),
    sway=sin(beat*PI+ph),lean=(.064+.07*drop)*sway,
    angle=.33*sin(ph*11)+.16*sin(.77*beat+ph),cs=cos(angle),ss=sin(angle),
    bright=power*(.127+.36*sat(cos(x*.6+z*.35-beat*1.51))**8+.035*snare);
 // A few shoulder riders. The seat tracks the carrier's clavicle.
 const rider=idx%83===0&&abs(x)>1.25&&d<8.95,
   seat=rider?.77*sm((9-d)/1.35):0,h=y+jump+seat,w=.146+.031*en;
 function at(a,b,c){return [x+lean+a*cs-c*ss,h+b,z+c*cs+a*ss]}
 if(rider&&seat>.02){
   const H=at(0,-seat,-.05);
   rod(H,at(0,-seat+.047,-.053),.105,dark,bright,.16);
   rod(at(0,-seat-.22,0),[x,.57,z],.18,dark,bright,.17);
   for(let j of [-1,1]){
    let knee=at(j*.174,-seat-.20,-.26);
    rod(at(j*.107,-seat-.17,.13),knee,.071,shirt,bright,.15);
    rod(knee,at(j*.19,-seat-.59,-.193),.055,skin,bright,.12)
   }
 }
 const neck=at(0,-.185,0),chin=at(0,-.053,-.017),head=at(0,.01,-.024);
 rod(at(0,-.315,0),rider?at(0,-seat-.1,.13):[x,.54,z],w*.94,shirt,bright,.15);
 rod(at(-w*.86,-.24,0),at(w*.86,-.24,0),.089,shirt,bright,.18);
 rod(neck,chin,.058,skin,bright,.13);
 rod(chin,head,.094,skin,bright,.17);
 // Hair length, buns, peaks, loose locks and the occasional cap.
 const tail=st<.29;
 rod(at(0,.045,-.007),at(tail?-.041*sway:0,tail?-.24-.2*en:.013,.054),.101+.011*en,hair,bright,.215);
 if(st>.93){
   rod(at(-.071,.048,-.103),at(.071,.048,-.103),.029,shirt,bright,.15)
 }else if(st>.81){
   rod(at(0,.115,.05),at(.019,.147,.06),.052,hair,bright,.18)
 }else if(tail&&d<5.5){
   rod(at(.075,.023,-.01),at(.10-.049*sway,-.23,-.025),.034,hair,bright,.13)
 }
 if(d<4.2&&o.eye[2]<z){
   rod(at(0,-.006,-.104),at(.002,-.04,-.117),.015,skin,bright,.032);
   for(let j of [-1,1])rod(at(j*.022,.002,-.111),at(j*.05,.005,-.1),.007,dark,bright,.01)
 }
 for(let u of [-1,1]){
   const a=ph+u*2.7,phone=u===1&&(st<.049||(o.drones&&st>.58)),
     chance=.23+.47*drop+.24*air+.53*build+.14*sin(a+beat*1.57)+.045*snare,
     lift=phone?.91:sm((chance-(a*7.31-floor(a*7.31)))*4),
     swing=sin(beat*PI+a),curl=sin(beat*PI*.5+ph+u),
     theta=-1.24+2.55*lift+.11*curl,
     reach=.282*cos(theta),sx=u*(w+reach*.49),sy=-.231+.282*sin(theta),sz=-reach*.87,
     phi=-.82+2.14*lift+.142*swing,
     shoulder=at(w*u,-.226,0),elbow=at(sx,sy,sz),
     wrist=at(sx+.078*swing*lift,sy+.267*sin(phi),sz-.267*cos(phi)),
     hand=(a,b,c)=>[wrist[0]+u*a+b*.18*swing,wrist[1]+b*sin(phi)+c*cos(phi),wrist[2]-b*cos(phi)+c*sin(phi)];
   rod(shoulder,elbow,.053,st<.37?skin:shirt,bright,.145);
   rod(elbow,wrist,.039,skin,bright,.166);
   rod(wrist,hand(0,.072,0),.038,skin,bright,.136);
   if(st>.71||phone)rod(hand(0,-.029,0),hand(0,-.019,0),.043,u>0?A:B,.39+.42*hat);
   if(phone){
     let center=hand(-.017,.12,-.015);
     box(center,[.077,.151,.013],dark,.28);
     box(add(center,[0,0,.008]),[.067,.132,.003],ice,.72+.26*kick);
     glow(add(center,[0,.047,-.011]),.26,ice,.63)
   }else if(lift>.54&&d<5.4){
     // Index pointing, V signs, or open hands, with thumb on the inside.
     rod(hand(-.022,.031,0),hand(-.067,.068,-.014),.012,skin,bright,.113);
     for(let f=0;f<4;f++){
       const folded=(st>.4&&f>0&&st<.62)||(st>=.62&&f>1);
       rod(hand((f-1.5)*.016,.07,0),hand((f-1.5)*(folded?.017:.029),folded?.091:.151-.012*abs(f-1),folded?-.031:-.009),.0095,skin,bright,.129)
     }
   }
 }
}
