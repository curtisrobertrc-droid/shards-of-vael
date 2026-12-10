// Post stack: scene colour, optional SSAO, bloom, a lantern grade, vignette.
// Low tier skips it and draws straight to the screen. SSAO is high tier only.

import * as THREE from 'three';

const quadGeo = new THREE.PlaneGeometry(2, 2);
const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

function passScene() {
  const s = new THREE.Scene();
  const mesh = new THREE.Mesh(quadGeo, new THREE.MeshBasicMaterial({ toneMapped: false }));
  s.add(mesh);
  return { scene: s, mesh };
}

function target(w, h, depth) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
  });
  rt.texture.colorSpace = THREE.NoColorSpace;
  if (depth) {
    rt.depthTexture = new THREE.DepthTexture(w, h);
    rt.depthTexture.format = THREE.DepthFormat;
    rt.depthTexture.type = THREE.UnsignedIntType;
  }
  return rt;
}

const EXTRACT = {
  uniforms: { tDiffuse: { value: null }, threshold: { value: 0.72 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float threshold; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      gl_FragColor = vec4(c * smoothstep(threshold, threshold + 0.35, l), 1.0);
    }`,
};

const BLUR = {
  uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2(1, 0) }, res: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 dir; uniform vec2 res; varying vec2 vUv;
    void main(){
      vec2 px = dir / res;
      vec3 c = texture2D(tDiffuse, vUv).rgb * 0.227;
      c += texture2D(tDiffuse, vUv + px * 1.4).rgb * 0.316;
      c += texture2D(tDiffuse, vUv - px * 1.4).rgb * 0.316;
      c += texture2D(tDiffuse, vUv + px * 3.2).rgb * 0.070;
      c += texture2D(tDiffuse, vUv - px * 3.2).rgb * 0.070;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

const AO = {
  uniforms: {
    tDepth: { value: null },
    res: { value: new THREE.Vector2(1, 1) },
    radius: { value: 18 },
    near: { value: 0.1 },
    far: { value: 80 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDepth; uniform vec2 res; uniform float radius; uniform float near; uniform float far; varying vec2 vUv;
    float lin(float z){ return (2.0 * near * far) / (far + near - (z * 2.0 - 1.0) * (far - near)); }
    void main(){
      vec2 px = 1.0 / res;
      float z = lin(texture2D(tDepth, vUv).r);
      float ao = 0.0;
      for (int i = 0; i < 12; i++){
        float a = float(i) * 2.399;
        vec2 o = vec2(cos(a), sin(a)) * (radius * (0.35 + float(i) / 16.0)) * px;
        float dz = z - lin(texture2D(tDepth, vUv + o).r);
        ao += smoothstep(0.02, 0.55, dz) * (1.0 - smoothstep(1.2, 3.5, dz));
      }
      float k = clamp(1.0 - ao / 7.5, 0.35, 1.0);
      gl_FragColor = vec4(k, k, k, 1.0);
    }`,
};

const COMP = {
  uniforms: {
    tDiffuse: { value: null },
    tBloom: { value: null },
    tAo: { value: null },
    bloom: { value: 0.75 },
    useAo: { value: 0 },
    grain: { value: 0.035 },
    time: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tBloom; uniform sampler2D tAo;
    uniform float bloom; uniform float useAo; uniform float grain; uniform float time; varying vec2 vUv;
    void main(){
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      if (useAo > 0.5) col *= mix(1.0, texture2D(tAo, vUv).r, 0.28);
      col = pow(max(col, 0.0), vec3(0.9));
      float l = dot(col, vec3(0.3, 0.59, 0.11));
      col *= mix(vec3(1.02, 1.0, 0.98), vec3(1.06, 1.01, 0.94), smoothstep(0.15, 0.8, l));
      col += texture2D(tBloom, vUv).rgb * bloom;
      float v = smoothstep(0.72, 1.35, length((vUv - 0.5) * vec2(1.05, 1.15)));
      col *= mix(1.0, 0.86, v);
      float n = fract(sin(dot(vUv * vec2(192.0, 73.0) + time, vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * grain;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};

function mat(def) {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.clone(def.uniforms),
    vertexShader: def.vertexShader,
    fragmentShader: def.fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

export function createPost(renderer, scene, camera) {
  const view = passScene();
  const extract = passScene();
  const blurA = passScene();
  const blurB = passScene();
  const ao = passScene();
  const comp = passScene();
  extract.mesh.material = mat(EXTRACT);
  blurA.mesh.material = mat(BLUR);
  blurB.mesh.material = mat(BLUR);
  ao.mesh.material = mat(AO);
  comp.mesh.material = mat(COMP);

  let tier = 'high';
  let rt = null;
  let rtE = null;
  let rtB = null;
  let rtH = null;
  let rtAo = null;
  let w = 2;
  let h = 2;

  function alloc(nw, nh) {
    w = Math.max(2, nw); h = Math.max(2, nh);
    for (const r of [rt, rtE, rtB, rtH, rtAo]) if (r) r.dispose();
    rt = target(w, h, true);
    const bw = Math.max(2, w >> 2);
    const bh = Math.max(2, h >> 2);
    rtE = target(bw, bh, false);
    rtB = target(bw, bh, false);
    rtH = target(bw, bh, false);
    rtAo = target(Math.max(2, w >> 1), Math.max(2, h >> 1), false);
  }
  alloc(renderer.domElement.width || 2, renderer.domElement.height || 2);

  function draw(sc, to) {
    renderer.setRenderTarget(to);
    renderer.render(sc.scene, ortho);
  }

  return {
    setTier(t) { tier = t; },
    setSize(nw, nh) { alloc(nw, nh); },
    render(time) {
      if (tier === 'low') {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        return;
      }
      scene.background && renderer.setClearColor(scene.background, 1);
      const prevCS = renderer.outputColorSpace;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);

      const useAo = tier === 'high';
      if (useAo && rt.depthTexture) {
        const u = ao.mesh.material.uniforms;
        u.tDepth.value = rt.depthTexture;
        u.res.value.set(w * 0.5, h * 0.5);
        u.near.value = camera.near;
        u.far.value = camera.far;
        draw(ao, rtAo);
      }

      extract.mesh.material.uniforms.tDiffuse.value = rt.texture;
      extract.mesh.material.uniforms.threshold.value = tier === 'high' ? 0.55 : 0.68;
      draw(extract, rtE);
      const bw = Math.max(2, w >> 2);
      const bh = Math.max(2, h >> 2);
      blurA.mesh.material.uniforms.tDiffuse.value = rtE.texture;
      blurA.mesh.material.uniforms.dir.value.set(1, 0);
      blurA.mesh.material.uniforms.res.value.set(bw, bh);
      draw(blurA, rtH);
      blurB.mesh.material.uniforms.tDiffuse.value = rtH.texture;
      blurB.mesh.material.uniforms.dir.value.set(0, 1);
      blurB.mesh.material.uniforms.res.value.set(bw, bh);
      draw(blurB, rtB);
      blurA.mesh.material.uniforms.tDiffuse.value = rtB.texture;
      draw(blurA, rtH);
      blurB.mesh.material.uniforms.tDiffuse.value = rtH.texture;
      draw(blurB, rtB);

      const u = comp.mesh.material.uniforms;
      u.tDiffuse.value = rt.texture;
      u.tBloom.value = rtB.texture;
      u.tAo.value = rtAo.texture;
      u.bloom.value = tier === 'high' ? 0.85 : 0.55;
      u.useAo.value = useAo ? 1 : 0;
      u.grain.value = tier === 'high' ? 0.028 : 0.012;
      u.time.value = time;
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      renderer.setRenderTarget(null);
      renderer.render(comp.scene, ortho);
      renderer.outputColorSpace = prevCS;
    },
  };
}
