'use strict';
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec4 P;
layout(location=1) in vec4 Q;
layout(location=2) in vec4 C;
layout(location=3) in vec4 V;
uniform vec3 E,R,U,F,A,B;
uniform vec4 clockData,energy;
uniform vec2 lens;
out vec3 rgb;
out vec2 uv;
flat out vec4 meta;
vec3 camera(vec3 p){vec3 d=p-E;return vec3(dot(d,R),dot(d,U),dot(d,F));}
vec4 project(vec3 p){return vec4(p.xy*lens,p.z*1.0008-.08003,p.z);}
void main(){
 float time=clockData.x, beat=clockData.y,power=clockData.z,drop=clockData.w;
 int k=int(P.w),id=gl_VertexID%6;
 vec2 v=vec2(id==1||id==2||id==4?1.:-1.,id==2||id==4||id==5?1.:-1.);
 vec3 p=camera(P.xyz),q=camera(Q.xyz),c=C.rgb;
 float w=Q.w;
 uv=v;meta=vec4(P.w,C.a,0.,0.);
 if(k==0){
 int axis=gl_VertexID/12;vec3 d=vec3(v,gl_VertexID%12<6?1.:-1.);
 vec3 pos=P.xyz+Q.xyz*(axis==0?d.zxy:axis==1?d.yzx:d)*.5;
 p=camera(pos);
 vec3 n=axis==0?vec3(d.z,0,0):axis==1?vec3(0,d.z,0):vec3(0,0,d.z);
 vec3 viewDir=normalize(E-pos);
 vec3 reflection=reflect(-viewDir,n);
 float fresnel=pow(1.-clamp(dot(viewDir,n),0.,1.),5.);
 vec3 l=normalize(vec3(5.*sin(beat*.33),7.,4.)-pos);
 float spec=pow(max(0.,dot(l,reflection)),34.);
 c+=(A*.7+B*.25)*power*(.035*fresnel+.41*spec+.021*max(0.,dot(l,n)));
 c*=axis==1?1.:(axis==0?.58:.76);
 }else if(k==1||k==4){
 vec2 a=p.xy/max(.04,p.z),b=q.xy/max(.04,q.z);
 float L=length(b-a);
 vec2 d=L>.00001?(b-a)/L:vec2(1.,0.);
 float l=(v.x+1.)*.5;
 p=mix(p,q,l);
 float r=max(w,p.z*.00068);
 p.xy+=r*(v.x*d+v.y*vec2(-d.y,d.x));
 meta.z=L*max(.001,(camera(P.xyz).z+q.z)*.5)/r;
 uv.x=l*meta.z+v.x;
 p.z-=r*.52;
 }else if(k==2){
 p.xy+=v*max(w,.003*p.z);
 }else if(k==3){
 float h=.5+.5*v.y;vec3 side=cross(q-p,-p);side/=max(.0001,length(side));
 p=mix(p,q,h)+side*v.x*mix(.027,w,h);uv.y=h;
 }else if(k==7){
 vec3 a=camera(V.xyz);
 vec3 normal=normalize(cross(q-p,a-p)+vec3(.000001));
 vec3 ref=reflect(normalize(p),normal);
 float edge=pow(1.-abs(dot(normal,normalize(p))),3.);
 c*=.052+edge*.86+.41*pow(.5+.5*sin(ref.x*9.+ref.y*5.+time*2.),5.);
 c+=vec3(.43,.69,1.)*pow(max(0.,dot(ref,normalize(vec3(.4,.51,-1.)))),15.);
 p=id%3==0?p:id%3==1?q:a;
 }else if(k==5){
 float i=Q.z;
 vec3 offset=i>5.5?vec3(-v.x*Q.x,0.,v.y*Q.y):vec3(v.x*Q.x*sign(E.z-P.z),v.y*Q.y,0.);
 p=camera(P.xyz+.5*offset);meta.y=i;meta.z=time*3.+i;meta.w=w;
 }else{
 float ph=Q.x;
 float b=beat*6.2831853+ph*.31+P.z*.071;
 p.xy+=vec2(.45*v.x,.93*v.y-.24+pow(.5+.5*cos(b),2.)*Q.y*(.04+drop*.27));
 meta.y=ph;meta.z=Q.z;meta.w=p.z;
 }
 gl_Position=project(p);
 if(k!=2&&k!=3&&k!=6)c=mix(c,(A*.105+B*.08+vec3(.024))*power,1.-exp(-.034*max(0.,p.z)));
 rgb=c;
}`;
const fs=`#version 300 es
precision highp float;
uniform vec3 A,B;
uniform vec4 clockData,energy;
uniform sampler2D ink;
in vec3 rgb;in vec2 uv;flat in vec4 meta;out vec4 frag;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/max(dot(d,d),.00001),0.,1.));}
void main(){
 int k=int(meta.x);vec3 c=rgb;
 float beat=clockData.y,power=clockData.z,drop=clockData.w,low=energy.x;
 if(k==1||k==4){
 vec2 r=vec2(uv.x-clamp(uv.x,0.,meta.z),uv.y);
 float d=dot(r,r);if(d>1.)discard;
 float n=sqrt(1.-d);
 if(k==1)c+=(A*.7+B*.25)*meta.y*power*(pow(1.-n,2.)+.17*max(0.,r.y));
 else c=c*(.37+.53*n+.35*r.y)+A*.39*pow(1.-n,2.)+vec3(1.7*pow(max(0.,dot(vec3(r,n),vec3(-.38,.48,.79))),53.));
 }else if(k==2){
 float d=dot(uv,uv);
 c*=max(0.,1.-d)*(.009/(d+.002)+.085/(1.+12.*d)+.21/(1.+uv.y*uv.y*42000.+uv.x*uv.x*15.));
 }else if(k==3){
 float a=1.-uv.x*uv.x;
 float smoke=.86+.14*sin(uv.y*44.+clockData.x*1.7+sin(uv.x*3.+uv.y*11.));
 c*=(.73*a*a*a+.65*exp(-uv.x*uv.x*110.))*smoke*exp(-uv.y*2.5)*(1.-smoothstep(.68,1.,uv.y));
 }else if(k==5){
 float wave=uv.x*4.5+uv.y*.6-meta.z;
 vec2 st=uv*vec2(.5,-.5)+.5;st.y+=meta.w*.37*sin(wave);
 if(st.y<0.||st.y>1.)discard;
 float m=texture(ink,vec2(st.x,(meta.y+.004+st.y*.992)/7.)).r;
 c=meta.y>5.5?mix(c*(.9+.08*cos(uv.y*169.)+.25*sin(uv.x*3.+meta.z)),vec3(.018),m):mix(c,vec3(1.23,1.2,1.06),m)*(.83+.18*sin(wave));
 }else if(k==6){
 float ph=meta.y;
 vec2 p=uv*vec2(.45,.93);p.y-=.24;
 p.x-=sin(beat*3.14159+ph)*(.065+.08*drop)*clamp(p.y+1.,0.,1.);
 float h=length(p*vec2(1.,.79))/.11;
 float d=min(h,length((p+vec2(0.,.51))*vec2(4.44,2.4)));
 c=h<1.?rgb*.05:rgb*.2;
 for(int i=0;i<2;i++){
 float side=float(i)*2.-1.,s=ph+side*2.7;
 float lift=smoothstep(-.1,.12,.17+.52*drop+.145*sin(s+beat*1.57)-fract(s*7.31));
 vec2 a=vec2(.17*side,-.21),b=a+vec2(.125*sin(beat*3.14159+s),-.61+1.24*lift);
 float l=seg(p,a,b)/.05;
 if(l<d)c=vec3(.057,.039,.037);
 d=min(d,l);
 if(length(p-b)<.044&&meta.z<.14)c=vec3(.95);
 }
 if(d>1.)discard;
 vec3 tint=mix(A,B,.5+.48*sin(ph+beat*.4));
 c=mix((c+tint*(.16+.38*low)*pow(d,5.))*power,(A*.105+B*.08+vec3(.024))*power,1.-exp(-.034*meta.w));
 }
 frag=vec4(c,1.);
}`;
const postV=`#version 300 es
out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
const postF=`#version 300 es
precision highp float;
uniform sampler2D frame;
uniform highp sampler2D depthTex;
uniform float fade;
uniform vec3 E,R,U,F,A,B;
uniform vec4 clockData,energy;
uniform vec2 lens;
in vec2 uv;out vec4 frag;
float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float mist(vec2 p){
 vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
void main(){
 float t=clockData.x,power=clockData.z,beat=clockData.y;
 vec2 p=uv-.5;
 float grain=hash(gl_FragCoord.xy+floor(t*48.));
 float z=.040015/(1.0004-texture(depthTex,uv).r);
 vec3 dir=F+R*(2.*p.x/lens.x)+U*(2.*p.y/lens.y);
 vec3 c=textureLod(frame,uv,0.).rgb;
 float chase=smoothstep(15.,22.,t)*(1.-smoothstep(27.,30.,t))+smoothstep(164.6,164.9,t)*(1.-smoothstep(165.,167.,t));
 vec2 delta=p*(.0011+.008*chase);
 c=c*.64+.18*(textureLod(frame,uv+delta,0.).rgb+textureLod(frame,uv-delta,0.).rgb);
 vec3 halo=.25*textureLod(frame,uv,2.).rgb+.36*textureLod(frame,uv,4.).rgb+.28*textureLod(frame,uv,5.).rgb;
 // Stratified volume integration terminates at the closest opaque surface.
 float travel=min(z,48.),haze=0.,rays=0.;
 if(t<221.5){
 for(int i=0;i<8;i++){
 float d=(float(i)+grain)*travel*.125;
 vec3 q=E+dir*d;
 float fog=mist(vec2(q.x*.28+q.z*.135+.24*t,q.y*.46-.09*t+q.z*.07));
 float density=(.11+fog*fog)*exp(-.039*d)*smoothstep(.2,3.8,q.y)*(1.-smoothstep(10.,19.,q.y));
 float run=abs(q.z+2.);
 float offset=q.x+.3*run*sin(beat*.384);
 float shaft=abs(fract(offset/(2.34+.084*run))-.5);
 float height=q.y-4.25-run*(.22+.16*cos(q.x*.24+t));
 rays+=density*exp(-shaft*shaft*165.-height*height*.225);
 haze+=density;
 }}
 vec3 fogCol=mix(A,B,.5+.42*sin(t*.71+p.x*4.));
 float end=1.-smoothstep(209.27,221.,t);
 vec3 veil=(fogCol*.004*haze+mix(A,vec3(1),.6)*.116*rays)*travel*.125*power;
 c=(c+halo)*(.82+.44*mist(uv*5.+vec2(.17*t,.12*t))*end+.14*(1.-end))+veil;
 c*=1.24-.86*dot(p,p);
 c*=1.+.06*energy.x;
 c*=1.-smoothstep(217.,221.4,t)*(1.-smoothstep(221.45,222.,t))*.93;
 c=max(c,vec3(0));
 vec3 base=1.-exp(-c*1.17);
 vec3 grade=pow(base,vec3(.99,.97,.94));
 grade=mix(grade,vec3(1.),.3*smoothstep(.86,1.,max(max(base.r,base.g),base.b)));
 grade+=(grain-.5)*.021*smoothstep(.002,.13,length(grade));
 frag=vec4(grade*fade,1.);
}
`;
const atlas=new Image();atlas.crossOrigin='anonymous';atlas.src='ink.png';
function renderer(g){
 function program(v,f){
  let p=g.createProgram();
  for(let [type,src] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
   let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
   g.attachShader(p,s)
  }
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p
 }
 let scene=program(vs,fs),post=program(postV,postF),loc={},fadeLoc=g.getUniformLocation(post,'fade');
 let pl={};for(let key of ['E','R','U','F','A','B','clockData','energy','lens']){loc[key]=g.getUniformLocation(scene,key);pl[key]=g.getUniformLocation(post,key)}
 g.useProgram(post);g.uniform1i(g.getUniformLocation(post,"depthTex"),1);
 const va=g.createVertexArray(),ab=g.ARRAY_BUFFER,tex=g.TEXTURE_2D,fb=g.FRAMEBUFFER,rb=g.RENDERBUFFER;
 g.bindVertexArray(va);g.bindBuffer(ab,g.createBuffer());
 for(let i=0;i<4;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,64,i*16);g.vertexAttribDivisor(i,1)}
 function texture(){let t=g.createTexture();g.bindTexture(tex,t);
 for(let v of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(tex,v,g.CLAMP_TO_EDGE);
 g.texParameteri(tex,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);return t}
 let frame=g.createFramebuffer(),depth=g.createTexture(),color=texture(),ink=texture(),ready=false;
 g.texImage2D(tex,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));
 let hdr=!!(g.getExtension('EXT_color_buffer_float')&&g.getExtension('OES_texture_float_linear')),w=0,h=0;
 return function(o){
 g.bindFramebuffer(fb,frame);
 if(w!==canvas.width||h!==canvas.height){
 w=canvas.width;h=canvas.height;g.viewport(0,0,w,h);
 g.bindTexture(tex,depth);g.texParameteri(tex,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(tex,g.TEXTURE_MAG_FILTER,g.NEAREST);
 g.texImage2D(tex,0,g.DEPTH_COMPONENT24,w,h,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);
 g.framebufferTexture2D(fb,g.DEPTH_ATTACHMENT,tex,depth,0);g.bindTexture(tex,color);
 g.texImage2D(tex,0,hdr?g.RGBA16F:g.RGBA8,w,h,0,g.RGBA,hdr?g.HALF_FLOAT:g.UNSIGNED_BYTE,null);
 g.framebufferTexture2D(fb,g.COLOR_ATTACHMENT0,tex,color,0);
 if(g.checkFramebufferStatus(fb)!==g.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer unavailable')
 }
 g.bindTexture(tex,ink);
 if(!ready&&atlas.naturalWidth){g.texImage2D(tex,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,atlas);g.generateMipmap(tex);ready=true}
 g.useProgram(scene);g.bindVertexArray(va);g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);
 g.clearColor(...mul(add(o.A,o.B),.046*o.power),1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.uniform3fv(loc.E,o.eye);for(let k of ['R','U','F','A','B'])g.uniform3fv(loc[k],o[k]);
 g.uniform4f(loc.clockData,o.t,o.beat,o.power,o.drop);g.uniform4f(loc.energy,o.low,o.mid,o.high,o.air);g.uniform2f(loc.lens,o.fx,o.fy);
 for(let l of [boxes,solids,light]){
 if(!l.n)continue;
 if(l===light){g.depthMask(false);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE)}
 g.bufferData(ab,l.buf,g.STREAM_DRAW,0,l.n*16);g.drawArraysInstanced(g.TRIANGLES,0,l===boxes?36:6,l.n)
 }
 g.disable(g.BLEND);g.disable(g.DEPTH_TEST);g.bindFramebuffer(fb,null);g.bindTexture(tex,color);g.generateMipmap(tex);
 g.useProgram(post);g.activeTexture(g.TEXTURE1);g.bindTexture(tex,depth);g.activeTexture(g.TEXTURE0);
 g.uniform3fv(pl.E,o.eye);for(let k of ['R','U','F','A','B'])g.uniform3fv(pl[k],o[k]);
 g.uniform4f(pl.clockData,o.t,o.beat,o.power,o.drop);g.uniform4f(pl.energy,o.low,o.mid,o.high,o.air);g.uniform2f(pl.lens,o.fx,o.fy);
 g.uniform1f(fadeLoc,o.fade);g.bindVertexArray(null);g.drawArrays(g.TRIANGLES,0,3)
 }
}
// Lightweight painter for browsers with hardware acceleration disabled.
function painter(ctx){
 let sprites=new Map();
 function sprite(color){
 if(sprites.has(color))return sprites.get(color);
 let s=document.createElement('canvas');s.width=s.height=64;let c=s.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'white');g.addColorStop(.13,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,0,64,64);sprites.set(color,s);return s
 }
 return function(o){
 let W=canvas.width,H=canvas.height,L=W*o.fx*.5,{eye:E,R,U,F}=o;
 function proj(x,y,z){x-=E[0];y-=E[1];z-=E[2];let d=x*F[0]+y*F[1]+z*F[2],k=L/max(.06,d);return [W/2+k*(x*R[0]+y*R[1]+z*R[2]),H/2-k*(x*U[0]+y*U[1]+z*U[2]),d,k]}
 function rgb(c,f){return 'rgb('+c.map(a=>min(255,roundColor(a*f))).join(',')+')'}
 function roundColor(x){return 8*Math.round(32*Math.sqrt(max(0,x)))}
 function poly(p,c){ctx.fillStyle=c;ctx.beginPath();for(let v of p)ctx.lineTo(v[0],v[1]);ctx.closePath();ctx.fill()}
 function stroke(x,y,u,v,r,c){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=max(.55,r);ctx.strokeStyle=c;ctx.stroke()}
 let bg=ctx.createRadialGradient(W/2,H*.43,0,W/2,H*.43,W*.7);bg.addColorStop(0,rgb(o.A,.22*o.power));bg.addColorStop(.52,rgb(o.B,.041*o.power));bg.addColorStop(1,'#040412');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 let items=[],rays=new Map();ctx.globalCompositeOperation='lighter';
 for(let l of [light,boxes,solids]){
 let a=l.buf;
 for(let i=0;i<l.n*16;i+=16){
 let P=a.subarray(i,i+3),id=a[i+3],Q=a.subarray(i+4,i+7),w=a[i+7],p=proj(...P),[x,y,d,k]=p;
 if(id===3){
 let q=proj(...Q);if(d<.1&&q[2]<.1)continue;
 if(d<.1)p=proj(...mix(P,Q,(.1-d)/(q[2]-d)));if(q[2]<.1)q=proj(...mix(P,Q,(.1-d)/(q[2]-d)));
 if(i%32&&w>.3)continue;
 let c=rgb(Array.from(a.subarray(i+8,i+11),v=>Math.round(v*6)/6),2);
 if(!rays.has(c))rays.set(c,new Path2D());
 let path=rays.get(c),dx=q[0]-p[0],dy=q[1]-p[1],n=1;
 if(abs(p[0]-W/2)<W&&abs(p[1]-H/2)<H)n=min(1,2*max(W,H)/max(abs(dx),abs(dy)));
 path.moveTo(p[0],p[1]);path.lineTo(p[0]+dx*n,p[1]+dy*n);continue
 }
 if(d<.085||id===0&&Q[0]>20||id===6&&(x<-k||x>W+k||y<-k||y>H+2*k))continue;
 let priority=id===0&&Q[0]>4?2:id===0&&Q[0]>.4?.38:0;
 items.push([d+priority,id,x,y,k,P,Q,w,i,a])
 }}
 for(let [c,path] of rays){ctx.strokeStyle=c;ctx.globalAlpha=.115;ctx.lineWidth=7;ctx.stroke(path);ctx.globalAlpha=.5;ctx.lineWidth=.85;ctx.stroke(path)}
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 items.sort((a,b)=>b[0]-a[0]);ctx.lineCap='round';
 let crowd=rgb(o.A,.034*o.power),rim=rgb(o.B,.14*o.power);
 for(let [d,id,x,y,k,P,Q,w,i,a] of items){
 if(id===6){
 y-=k*(.5+.5*cos(o.beat*T+Q[0]*.31+P[2]*.071))**2*Q[1]*(.04+o.drop*.27);
 x+=k*.07*sin(o.beat*PI+Q[0]);
 ctx.fillStyle=Q[2]<.16?crowd:'#080c1a';
 if(k<28){ctx.fillRect(x-k*.13,y-k*.14,k*.26,k*.3);ctx.fillRect(x-k*.22,y+.09*k,k*.44,k*.95);if(Q[1]<.3*o.drop){ctx.fillStyle=rim;ctx.fillRect(x-k*.23,y-.42*k,k*.07,k*.62)}continue}
 ctx.beginPath();ctx.ellipse(x,y,k*.108,k*.14,0,0,T);ctx.fill();ctx.strokeStyle=rim;ctx.lineWidth=max(.36,k*.007);ctx.stroke();
 ctx.fillRect(x-k*.19,y+.105*k,k*.38,k*1.1);
 if(Q[1]<.14+.52*o.drop)stroke(x-.15*k,y+.22*k,x+(.15*sin(o.beat*PI+Q[0])-.28)*k,y-.46*k,.082*k,'#101426');
 continue
 }
 let c=Array.from(a.subarray(i+8,i+11)),color=rgb(c,1),r=w*k;
 if(id===1){let q=proj(...Q);if(q[2]>.1)stroke(x,y,q[0],q[1],2*r,color)}
 if(id===2){if(x<-r||y<-r||x>W+r||y>H+r)continue;
 ctx.globalAlpha=.7;ctx.drawImage(sprite(rgb(c.map(f=>Math.round(min(1,f)*3)/3),1)),x-r,y-r,2*r,2*r);ctx.globalAlpha=1}
 if(id===4){let g=ctx.createRadialGradient(x-.35*r,y-.5*r,0,x,y,r);g.addColorStop(0,'white');g.addColorStop(.26,color);g.addColorStop(1,'#151931');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,T);ctx.fill()}
 if(id===0){
 let face=(j,h)=>proj(P[0]+j*Q[0]/2,P[1]+Q[1]/2,P[2]+h*Q[2]/2),s=E[2]>P[2]?1:-1;
 if(Q[1]>.03)poly([face(-1,s),face(1,s),...[1,-1].map(j=>proj(P[0]+j*Q[0]/2,P[1]-Q[1]/2,P[2]+s*Q[2]/2))],rgb(c,.42));
 poly([face(-1,-1),face(1,-1),face(1,1),face(-1,1)],color)
 }
 if(id===5){
 let j=Q[2],s=E[2]>P[2]?1:-1,pt=(a,b)=>proj(P[0]+(j===6?-1:s)*a*Q[0]/2,P[1]+(j===6?0:b*Q[1]/2),P[2]+(j===6?b*Q[1]/2:0)),u=pt(-1,1),v=pt(1,1),z=pt(-1,-1);
 ctx.save();ctx.transform(v[0]-u[0],v[1]-u[1],z[0]-u[0],z[1]-u[1],u[0],u[1]);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
 ctx.globalCompositeOperation=j===6?'difference':'screen';if(atlas.naturalWidth)ctx.drawImage(atlas,0,j*512,1024,512,0,0,1,1);ctx.restore()
 }
 }
 ctx.globalAlpha=sat(1-o.fade);ctx.fillStyle='black';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1
 }
}
