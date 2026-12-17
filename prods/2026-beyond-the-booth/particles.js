'use strict';
// Analytic particle trajectories are evaluated at audio time. Seeking or
// dropping frames changes neither the launch pattern nor the final fall.
async function initParticles(overlayCanvas) {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw new Error('No WebGPU adapter');
  const device = await adapter.requestDevice();
  const context = overlayCanvas.getContext('webgpu');
  if (!context) { device.destroy(); throw new Error('No WebGPU canvas') }
  const format = navigator.gpu.getPreferredCanvasFormat();
  const shader = device.createShaderModule({label:'Xanadu · airborne foil',code:`
struct Camera {
  eyeTime: vec4f,
  rightFx: vec4f,
  upFy: vec4f,
  facingFade: vec4f,
  huePower: vec4f,
  altHigh: vec4f,
  viewport: vec4f,
}
struct Sprite {
  center: vec4f,
  axes: vec4f,
  color: vec4f,
}
@group(0) @binding(0) var<uniform> cam: Camera;
@group(0) @binding(1) var<storage,read_write> particles: array<Sprite>;

// Integer hash, stable even when the playback time jumps.
fn rnd(id: u32) -> f32 {
  var n = id * 747796405u + 2891336453u;
  n = ((n >> ((n >> 28u) + 4u)) ^ n) * 277803737u;
  return f32((n >> 22u) ^ n) * 2.3283064e-10;
}
@compute @workgroup_size(64)
fn simulate(@builtin(global_invocation_id) index: vec3u) {
  let i = index.x;
  let t = cam.eyeTime.w;
  let n = i * 11u;
  let a = rnd(n);
  let b = rnd(n + 1u);
  let c = rnd(n + 2u);
  let d = rnd(n + 3u);
  let e = rnd(n + 4u);
  let phase = 6.283185 * rnd(n + 5u);
  let lightTint = mix(cam.huePower.rgb,cam.altHigh.rgb,e);
  let glint = 0.5 + 0.5 * sin(phase + t * (2.0 + a * 2.4));
  let dusk = smoothstep(209.27,215.0,t);
  let exposure = clamp(cam.huePower.w,0.12,1.15);
  var size = 0.017 + e * 0.027;
  var angle = 0.0;
  var ratio = 1.0;
  var foil = 0.0;
  var alpha = exposure * (0.045 + glint*glint*glint*0.25) * (0.62 + 0.42*cam.altHigh.w);
  var tint = mix(lightTint,vec3f(1.0),0.38);
  var pos = vec3f(31.0*a-15.5 + cos(phase + t*0.34),2.1 + b*9.0 + 0.36*sin(t*0.54 + phase),46.0*c-1.0 + sin(phase + t*0.42));
  particles[i] = Sprite(vec4f(3.0,3.0,0.0,0.0),vec4f(0.0),vec4f(0.0));
  if (i >= 3072u) {
    let endFall = t >= 209.27;
    let launch = select(30.18,164.61,t>=164.61);
    let age = select(t-launch-0.65*d,t-209.27-3.2*d,endFall);
    if (age < 0.0 || age > 15.0) { return; }
    let spark = !endFall && i % 4u == 0u;
    let signX = select(-1.0,1.0,i % 2u == 0u);
    let drift = vec3f(sin(phase + age*2.7),0.12*sin(phase + age*4.3),cos(phase + age*2.2));
    if (endFall) {
      // House lights fade. Tiny pieces descend through the full length of the room.
      pos = vec3f(a*30.0-15.0,8.0+4.5*b-age*(0.62+e*0.54),44.0*c+1.4) + drift*0.44;
    } else {
      // Linear air drag with gravity. Foil settles much slower than embers.
      let drag = select(1.48,1.05,spark);
      let speed = select(1.06+0.9*e,6.8,spark);
      let force = (1.0-exp(-drag*age))/drag;
      let velocity = vec3f((a-0.5)*24.0,10.0+6.6*b+speed,2.4+22.0*c);
      pos = vec3f(signX*3.4,1.74-speed*age,1.6)+velocity*force + drift*min(age,0.38);
    }
    alpha = smoothstep(0.0,0.16,age)*(1.0-smoothstep(12.0,15.0,age));
    if (spark) {
      size = 0.048+e*0.057;
      tint = mix(vec3f(1.0,0.27,0.055),vec3f(1.0,0.88,0.55),c);
      alpha *= 0.91*(1.0-smoothstep(0.2,2.2,age));
      ratio = 1.85;
      angle = (a-0.5)*2.1;
    } else {
      foil = 1.0;
      let turn = phase+age*(4.4+e*5.2)*select(1.0,0.38,endFall);
      let glimmer = pow(abs(cos(turn*1.72)),10.0);
      angle = turn*0.64;
      size = 0.011+e*0.012;
      ratio = 0.25+1.9*abs(sin(turn));
      let gold = vec3f(1.0,0.68,0.29);
      tint = mix(select(lightTint,gold,b>0.71),vec3f(1.0),0.13+0.68*glimmer);
      alpha *= (0.22+0.58*glimmer)*mix(exposure,0.48,dusk);
    }
  }
  let rel = pos - cam.eyeTime.xyz;
  let z = dot(rel,cam.facingFade.xyz);
  if (z < 0.24 || pos.y < 1.84 || alpha < 0.006) { return; }
  let xy = vec2f(dot(rel,cam.rightFx.xyz)*cam.rightFx.w,dot(rel,cam.upFy.xyz)*cam.upFy.w)/z;
  if (any(abs(xy)>vec2f(1.1))) { return; }
  alpha *= smoothstep(1.84,2.65,pos.y) * smoothstep(0.24,1.35,z) * (1.0-smoothstep(18.0,44.0,z));
  alpha *= cam.facingFade.w * (1.0-smoothstep(220.0,225.5,t));
  let pixels = clamp(size*cam.rightFx.w*cam.viewport.x*0.5/z,0.74,13.0);
  let px = 2.0 / cam.viewport.xy;
  let dir = vec2f(cos(angle),sin(angle))*pixels;
  let axes = vec4f(dir*px,vec2f(-dir.y,dir.x)*ratio*px);
  particles[i] = Sprite(vec4f(xy,foil,0.0),axes,vec4f(tint,alpha));
}

struct Varying {
  @builtin(position) pos: vec4f,
  @location(0) uvType: vec3f,
  @location(1) color: vec4f,
}
@vertex fn corner(@builtin(vertex_index) v: u32,
    @location(0) center: vec4f,@location(1) axes: vec4f,@location(2) tint: vec4f) -> Varying {
  let q = vec2f(f32(v&1u),f32(v>>1u))*2.0-1.0;
  let xy = center.xy+q.x*axes.xy+q.y*axes.zw;
  return Varying(vec4f(xy,0.0,1.0),vec3f(q,center.z),tint);
}
@fragment fn shade(p: Varying) -> @location(0) vec4f {
  let rr = dot(p.uvType.xy,p.uvType.xy);
  let glow = max(0.0,1.0-rr);
  let alpha = p.color.a*select(glow*glow*glow,1.0,p.uvType.z>0.5);
  return vec4f(p.color.rgb*alpha,alpha);
}
`});
  try {
    if (shader.getCompilationInfo) {
      const info = await shader.getCompilationInfo();
      const errors = info.messages.filter(m=>m.type==='error');
      if (errors.length) throw Error(errors.map(e=>e.lineNum+' '+e.message).join('\n'));
    }
    const [compute,render] = await Promise.all([
      device.createComputePipelineAsync({layout:'auto',compute:{module:shader,entryPoint:'simulate'}}),
      device.createRenderPipelineAsync({
        layout:'auto',
        vertex:{module:shader,entryPoint:'corner',buffers:[{arrayStride:48,stepMode:'instance',
          attributes:[0,1,2].map(i=>({shaderLocation:i,offset:16*i,format:'float32x4'}))}]},
        primitive:{topology:'triangle-strip'},
        fragment:{module:shader,entryPoint:'shade',targets:[{format,blend:{
          color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},
          alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
        }}]}
      })
    ]);
    const uniforms = device.createBuffer({size:112,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
    const sprites = device.createBuffer({size:8192*48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX});
    const group = device.createBindGroup({layout:compute.getBindGroupLayout(0),entries:[
      {binding:0,resource:{buffer:uniforms}}, {binding:1,resource:{buffer:sprites}}]});
    context.configure({device,format,alphaMode:'premultiplied'});
    let lost = false;
    device.lost.then(()=>{lost=true;overlayCanvas.hidden=true});
    const values = new Float32Array(28);
    return function drawParticles(o,width,height) {
      if (lost || !width || !height) return;
      if (overlayCanvas.width!==width) overlayCanvas.width=width;
      if (overlayCanvas.height!==height) overlayCanvas.height=height;
      values.set([...o.eye,o.t,...o.R,o.fx,...o.U,o.fy,...o.F,o.fade,...o.A,o.power,...o.B,o.high,width,height,0,0]);
      device.queue.writeBuffer(uniforms,0,values);
      const burst = [30.18,164.61,209.27].some(s=>o.t>=s && o.t<s+18.2);
      const count = burst ? (width*height>900000?8192:5632) : 3072;
      const commands = device.createCommandEncoder();
      const update = commands.beginComputePass();
      update.setPipeline(compute);update.setBindGroup(0,group);
      update.dispatchWorkgroups(count/64);update.end();
      const pass = commands.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),
        clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}]});
      pass.setPipeline(render);pass.setVertexBuffer(0,sprites);
      pass.draw(4,count);pass.end();
      device.queue.submit([commands.finish()]);
    }
  } catch (error) {
    device.destroy();
    throw error;
  }
}
