/* world.js: the quiet ground behind every scene, drawn from t: the theme's gradient, an optional darkened plate from the
   project itself, and fine points (drifting grains, a contour field with a slow scan ring). It never competes with the
   picture in front and it keeps a still scene from ever being a frozen frame.
   Scenes set a mood: { plate, grains, field, dim } (0–1 each) or a function of t; ground: false under a full-frame picture.
   film.config.json → world: { "plate": "media key", "kind": "field" | "grains" | "none" } */
(function () {
  'use strict';
  const VS = `attribute vec4 a;uniform float T,S,grains,field,scan;uniform vec3 A,B;varying vec4 c;
  float n(vec2 p){return sin(p.x*1.3+sin(p.y*.9))*.5+sin(p.y*1.7+p.x*.6)*.35+sin((p.x+p.y)*2.9)*.15;}
  void main(){vec3 p;float al,sz;
    if(a.w<1.){ // grains: a slow drift towards the camera
      float z=fract(a.z+T*.006);p=vec3((a.xy-.5)*vec2(4.6,2.8),-3.2+z*2.8);p.x+=sin(T*.05+a.z*9.)*.06;al=grains*smoothstep(0.,.2,z)*smoothstep(1.,.75,z)*.5;sz=1.3;c=vec4(mix(A,B,fract(a.z*7.)),al);
    } else { // the field: rows of points on a landscape, bright near its contour lines, a ring crossing it
      vec2 g=vec2((a.x-.5)*7.,a.y*4.6);float h=n(g*.8+vec2(0.,T*.02));p=vec3(g.x,-1.05+h*.22,-1.2-g.y);float q=abs(fract(h*5.)-.5)*2.;
      float r=length(g-vec2(0.,1.6)),w=exp(-pow((r-scan*5.)*5.,2.));al=field*(smoothstep(.55,1.,q)*.42+w*.7)*smoothstep(4.6,2.6,g.y);sz=1.25+w*.8;c=vec4(mix(A,B,w),al);}
    float f=2.6;gl_Position=vec4(p.x*f*.5625,p.y*f,0.,-p.z);gl_PointSize=sz*S*(1.+.5/(-p.z));}`;
  const FS = `precision mediump float;varying vec4 c;void main(){float d=length(gl_PointCoord-.5);float k=smoothstep(.5,.2,d)*c.a;gl_FragColor=vec4(c.rgb*k,k);}`;
  let gl,
    P,
    U = {},
    cv,
    plate,
    cfg,
    root,
    N = 0,
    GR = 0;
  const hex = (s) => {
    const m = /^#?([0-9a-f]{6})/i.exec(s.trim());
    const n = parseInt(m ? m[1] : 'a5b9ff', 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => x / 255);
  };
  window.World = {
    init(stage) {
      cfg = (F.config && F.config.world) || {};
      root = document.createElement('div');
      root.id = 'world';
      root.innerHTML = '<div class="plate"><img alt=""></div><canvas></canvas><div class="dim"></div>';
      stage.prepend(root);
      plate = root.querySelector('.plate');
      cv = root.querySelector('canvas');
      if (cfg.kind === 'none') {
        cv.remove();
        cv = null;
        return;
      }
      const r = window.devicePixelRatio || 1;
      cv.width = 1920 * r;
      cv.height = 1080 * r;
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
      if (!gl) return;
      const sh = (t, s) => {
        const x = gl.createShader(t);
        gl.shaderSource(x, s);
        gl.compileShader(x);
        if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x));
        return x;
      };
      P = gl.createProgram();
      gl.attachShader(P, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(P);
      gl.useProgram(P);
      const d = [];
      for (let i = 0; i < 2600; i++) d.push(F.rnd(i, 1), F.rnd(i, 2), F.rnd(i, 3), 0);
      GR = 2600;
      if (cfg.kind !== 'grains')
        for (let y = 0; y < 110; y++) for (let x = 0; x < 260; x++) d.push((x + (y % 2) * 0.5) / 260, (y / 110) ** 1.15, 0, 1);
      N = d.length / 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(P, 'a');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
      for (const k of ['T', 'S', 'grains', 'field', 'scan', 'A', 'B']) U[k] = gl.getUniformLocation(P, k);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const cs = getComputedStyle(document.documentElement);
      gl.uniform3fv(U.A, hex(cs.getPropertyValue('--accent')));
      gl.uniform3fv(U.B, hex(cs.getPropertyValue('--accent-2')));
      gl.uniform1f(U.S, r);
    },
    draw(t, s, p, k) {
      const M0 = { plate: 1, grains: 1, field: 0.8, dim: 0 },
        of = (x) => ({ ...M0, ...(x ? (typeof x.mood === 'function' ? x.mood(t, x.from, x.to) : x.mood) : {}) });
      const on = s.ground !== false || (k < 1 && p && p.ground !== false);
      F.vis(root, on);
      if (!on) return null;
      const a = of(p || s),
        b = of(s),
        m = {};
      for (const q in M0) m[q] = F.lerp(a[q], b[q], k);
      F.set(root.lastElementChild, 'opacity', F.f2(m.dim, 3));
      let r = null;
      if (cfg.plate) {
        F.set(plate, 'opacity', F.f2(m.plate, 3));
        F.set(plate, 'transform', `scale(${F.f2(1.08 + 0.012 * Math.sin(t * 0.05), 5)})`);
        r = F.frame(plate.firstElementChild, cfg.plate, t * 0.5, { pingpong: true });
      }
      if (gl) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(U.T, t);
        gl.uniform1f(U.grains, m.grains);
        gl.uniform1f(U.field, m.field);
        gl.uniform1f(U.scan, (t % 16) / 12);
        gl.drawArrays(gl.POINTS, 0, N);
      }
      return r;
    },
  };
})();
