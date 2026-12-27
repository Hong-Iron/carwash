/* 드래그 세차: 때 묻은 사진과 깨끗한 사진을 겹쳐 두고, 얇은 물막이 지나간 자리부터 때를 흘려 보낸다. */
{
const calm = matchMedia('(prefers-reduced-motion:reduce)');

// size: 사진 크기, wheels: 바닥 그림자를 놓을 바퀴 위치(가로 0~1), water: 물빛
const SCENES = {
  tesla:    { name: '모델 Y', size: [2012, 728], wheels: [.188, .841], water: [.80, .88, .96] },
  sorento:  { name: '쏘렌토', size: [2012, 752], wheels: [.199, .817], water: [.86, .93, 1] },
  room:     { name: '쏘렌토 실내', size: [2400, 1350], room: true, water: [1, .97, .92] },
  grandeur: { name: '그랜저', size: [2012, 610], wheels: [.226, .829], dirt: .82, water: [.55, .66, .76] }
};

const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D clean,dirty;uniform vec2 res,wh;uniform vec4 box;uniform float front,on,wet,gloss,fade,t,room,dirt;uniform vec3 water;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float inside(vec2 u){return step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);}
// 물막은 살짝 기울어 있고 가장자리가 천천히 흔들린다
float edge(vec2 u){return u.x-front+(u.y-.4)*.022+(n(vec2(u.y*4.,t*.5))-.5)*.012;}
vec4 car(vec2 u,float fx){
 if(inside(u)<.5)return vec4(0.);
 float d=edge(u),behind=1.-step(0.,d);
 float r1=n(vec2(u.x*120.,u.y*3.5-t*.55)),r2=n(vec2(u.x*120.+.9,u.y*3.5-t*.55));
 float film=smoothstep(-.42,-.02,d)*behind*wet*fx;           // 아직 마르지 않은 물기
 float sheet=exp(-pow((d+.010)/.011,2.))*on*fx;                // 지나가는 물막
 vec2 o=vec2((r1-r2)*(.0016*film+.007*sheet),0.);
 vec4 c=texture2D(clean,u+o);if(c.a<.004)return vec4(0.);
 // 때는 물줄기가 흐르는 세로 결을 따라 먼저 풀린다
 float k=n(vec2(u.x*90.,u.y*1.8-t*.35))*.6+n(vec2(u.x*240.,u.y*4.-t*.8))*.4;
 float M=smoothstep(-.075,.004,d+(k-.5)*.085*smoothstep(0.,-.02,d))*fade*dirt;
 vec4 b=texture2D(dirty,u+o);
 float soak=smoothstep(.028,0.,d)*step(0.,d)*on*fx;
 vec3 good=c.rgb/c.a,bad=b.rgb/max(b.a,.004);
 bad=mix(bad,bad*vec3(.80,.77,.73),soak+(1.-M)*.6*on);
 good=mix(good,good*good*(3.-2.*good),.16*film+.20*gloss);
 vec3 col=mix(good,bad,M);
 col+=film*smoothstep(.74,.96,r1)*.05;
 float lines=n(vec2(u.x*260.,u.y*7.-t*5.));
 col=mix(col,water,sheet*(.10+.26*smoothstep(.45,.95,lines)));
 return vec4(col*c.a,c.a);}
vec4 cabin(vec2 u){
 if(inside(u)<.5)return vec4(0.,0.,0.,1.);
 float d=edge(u);
 // 흡입구 앞의 먼지는 조금 끌려온다
 float pull=smoothstep(.035,0.,d)*step(0.,d)*on;
 vec3 good=texture2D(clean,u).rgb,bad=texture2D(dirty,u+vec2(pull*.010,0.)).rgb;
 float g=h(floor(u*vec2(1500.,844.)))*.5+n(u*vec2(420.,236.))*.5;
 float M=smoothstep(-.045,.006,d+(g-.5)*.05*step(d,0.))*fade*dirt;
 good=mix(good,good*good*(3.-2.*good),.10*gloss);
 vec3 col=mix(good,bad,M);
 float lamp=exp(-pow((d-.030)/.040,2.))*on;                  // 노즐 앞을 비추는 불빛
 col+=col*lamp*.55+water*lamp*.018;
 col*=1.-.35*exp(-pow((d+.004)/.004,2.))*on;
 col*=smoothstep(0.,.16,u.y);
 col*=1.-.72*smoothstep(res.y*.70,res.y,v.y*res.y);
 return vec4(col,1.);}
void main(){vec2 px=v*res,u=(px-box.xy)/box.zw;
 if(room>.5){gl_FragColor=cabin(u);return;}
 vec4 o=car(u,1.);
 if(o.a<.99){vec4 b=vec4(0.);
  if(u.y>.97){float y=u.y-.992;vec4 r=car(vec2(u.x,.992-y),0.);b=r*(.11*exp(-max(y,0.)*13.))*step(0.,y);}
  float e=smoothstep(-.02,.14,u.x)*smoothstep(1.02,.86,u.x),q=(u.y-.985)/(u.y<.985?.09:.045);
  float w1=(u.x-wh.x)/.075,w2=(u.x-wh.y)/.075,q2=(u.y-.992)/.018;
  float sh=min(.85,e*exp(-q*q)*.34+(exp(-w1*w1)+exp(-w2*w2))*exp(-q2*q2)*.62);
  b=b*(1.-sh)+vec4(0.,0.,0.,sh);o=o+b*(1.-o.a);
  // 차 밖으로 보이는 물막은 거의 투명하게
  float d=edge(u),H=smoothstep(-.42,.25,u.y)*smoothstep(1.03,.97,u.y);
  float A=exp(-pow((d+.010)/.010,2.))*on*H*(.05+.17*smoothstep(.5,.95,n(vec2(u.x*260.,u.y*7.-t*5.))));
  A*=1.-o.a;o+=vec4(water*A,A);}
 gl_FragColor=o;}`;

const compile = gl => {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const cache = {}; p.at = n => cache[n] ??= gl.getUniformLocation(p, n);
  return p;
};

function setup(section) {
  const key = section.dataset.scene, scene = SCENES[key], ratio = scene.size[1] / scene.size[0];
  const verb = scene.room ? '청소' : '세차', stage = section.querySelector('.stage');
  stage.innerHTML = `<img class="clean" src="img/${key}.webp" alt="${scene.name}${scene.room ? '' : ' 옆모습'}"><img class="dirty" src="img/${key}dirty.webp" alt="">
    <canvas></canvas>
    <div class="slide" role="slider" tabindex="0" aria-label="${scene.name} ${verb}하기" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="${verb} 전"><i></i><span class="knob"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span><span class="hint">오른쪽으로 밀어 닦기</span></div>
    <button class="again" type="button">다시 닦아 보기</button>`;
  const [clean, dirty] = stage.querySelectorAll('img'), view = stage.querySelector('canvas');
  const slide = stage.querySelector('.slide'), hint = stage.querySelector('.hint'), again = stage.querySelector('.again');
  stage.classList.add('idle');

  const START = -.08, END = 1.5;
  let W = 0, H = 0, oy = 0, box = [0, 0, 1, 1], span = [0, 1], gl, P;
  let front = START, goal = START, on = 0, wet = 0, fade = 1, gloss = 0, done = false, drag = false, visible = false;
  let raf = 0, last = 0, clock = 0, shown = -1;

  function start() {
    try {
      gl = view.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) return;
      const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      [clean, dirty].forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        for (const k of ['WRAP_S', 'WRAP_T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.CLAMP_TO_EDGE);
        for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.LINEAR);
      });
      P = compile(gl); gl.useProgram(P);
      gl.uniform1i(P.at('clean'), 0); gl.uniform1i(P.at('dirty'), 1); gl.uniform1f(P.at('room'), scene.room ? 1 : 0); gl.uniform1f(P.at('dirt'), scene.dirt || 1);
      gl.uniform3fv(P.at('water'), scene.water); gl.uniform2fv(P.at('wh'), scene.wheels || [0, 0]);
      view.addEventListener('webglcontextlost', () => { P = null; stage.classList.remove('gl'); paint(); });
      stage.classList.add('gl');
    } catch (e) { P = null; console.warn('WebGL 없이 표시합니다:', e.message); }
  }

  function layout() {
    W = stage.clientWidth; const S = stage.clientHeight; H = section.clientHeight; oy = stage.offsetTop; if (!W || !S) return;
    let x, y, w, h, slideTop;
    if (scene.room) {
      // 실내는 화면을 가득 채우고, 앞유리의 어두운 자리에 제목이 놓이게 내린다
      const narrow = W < 760; h = Math.max(W * ratio, H * (narrow ? .66 : .84)); w = h / ratio;
      x = narrow ? W * .5 - w * .5 : (W - w) / 2; y = Math.max(H - h, Math.min(H - h * (narrow ? .98 : .93), H * .3));
      span = [W * .05, W * .9]; slideTop = S - 96;
    } else {
      w = Math.min(W * (W < 760 ? .94 : .84), 1240, (S - 120) * .96 / ratio); h = w * ratio;
      x = (W - w) / 2; const top = Math.max(4, (S - h - 104) * .62); y = top + oy; span = [x, w]; slideTop = top + h + 22;
    }
    box = [x, y, w, h];
    Object.assign(view.style, { top: -oy + 'px', height: H + 'px' });
    for (const i of [clean, dirty]) Object.assign(i.style, { left: x + 'px', top: y - oy + 'px', width: w + 'px', height: h + 'px' });
    Object.assign(slide.style, { left: span[0] + 'px', width: span[1] + 'px', top: slideTop + 'px' });
    again.style.top = slideTop + 'px';
    const r = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (W * H)));
    view.width = W * r; view.height = H * r;
    paint();
  }

  function paint() {
    const p = Math.max(0, Math.min(1, front)), pc = Math.round(p * 100);
    stage.style.setProperty('--p', p);
    if (pc !== shown) {
      shown = pc; slide.setAttribute('aria-valuenow', pc); slide.setAttribute('aria-valuetext', pc ? `${verb} ${pc}%` : verb + ' 전');
      hint.textContent = pc ? pc + '%' : '오른쪽으로 밀어 닦기';
    }
    const f = (span[0] + front * span[1] - box[0]) / box[2];
    if (!P) { dirty.style.clipPath = `inset(-1px -1px -1px ${Math.max(0, f * 100)}%)`; dirty.style.opacity = fade; return; }
    gl.viewport(0, 0, view.width, view.height);
    gl.uniform2f(P.at('res'), W, H); gl.uniform4fv(P.at('box'), box);
    for (const [k, v] of Object.entries({ front: f, on, wet, gloss, fade, t: clock })) gl.uniform1f(P.at(k), v);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now) {
    const dt = Math.min(.04, (now - last) / 1000 || .016); last = now; clock = (clock + dt) % 600;
    const gap = goal - front, step = Math.min(gap * (1 - Math.exp(-dt * 8)), dt * .8), speed = step / dt;
    if (gap > .0004) front += step; else front = goal;
    const busy = drag || speed > .02, ease = (v, to, k) => v + (to - v) * (1 - Math.exp(-dt * k));
    if (!calm.matches) { on = ease(on, busy ? 1 : 0, busy ? 9 : 4); wet = ease(wet, busy ? 1 : 0, busy ? 6 : .9); }
    if (fade < 1) fade = Math.min(1, fade + dt * 1.2);
    if (done && gloss < 1) gloss = Math.min(1, gloss + dt * .7);
    if (!done && front > 1.06) finish();
    const alive = drag || gap > .0004 || on > .01 || wet > .01 || fade < 1 || (done && gloss < 1);
    if (!alive) on = wet = 0;
    paint();
    raf = alive && visible ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  function push(x) {
    if (done) return;
    stage.classList.remove('idle');
    goal = Math.max(goal, x); if (goal > .95) goal = END; // 끝까지 오면 물막이 화면 밖으로 빠져나간다
    if (calm.matches) front = goal;
    wake();
  }
  function finish() { done = true; drag = false; stage.classList.remove('drag'); section.classList.add('done'); swap(); }
  function swap() {
    const [a, b] = section.querySelectorAll('.before,.after');
    if (done) { a.setAttribute('aria-hidden', 'true'); b.removeAttribute('aria-hidden'); } else { a.removeAttribute('aria-hidden'); b.setAttribute('aria-hidden', 'true'); }
    slide.tabIndex = done ? -1 : 0;
    if (done && document.activeElement === slide) setTimeout(() => again.focus({ preventScroll: true }), 60);
  }

  // ---------- 조작 ----------
  let id = null, x0 = 0;
  const at = e => (e.clientX - stage.getBoundingClientRect().left - span[0]) / span[1];
  stage.addEventListener('pointerdown', e => {
    if (done || e.button || e.target === again) return;
    id = e.pointerId; x0 = e.clientX;
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id || done) return;
    if (!drag) { if (Math.abs(e.clientX - x0) < 5) return; drag = true; stage.classList.add('drag'); try { stage.setPointerCapture(id); } catch {} }
    push(at(e));
  });
  const up = e => { if (e.pointerId === id) { id = null; drag = false; stage.classList.remove('drag'); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  slide.addEventListener('keydown', e => {
    const s = { ArrowRight: .08, ArrowUp: .08, PageUp: .25, End: 2 }[e.key]; if (!s) return;
    e.preventDefault(); push(Math.max(0, goal) + s);
  });
  again.addEventListener('click', () => {
    done = false; section.classList.remove('done'); swap(); front = goal = START; on = wet = gloss = 0;
    fade = calm.matches ? 1 : 0; stage.classList.add('idle'); slide.focus({ preventScroll: true }); wake(); paint();
  });

  // ---------- 화면에 가까워지면 준비, 벗어나면 멈춤 ----------
  let ready = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !ready) { ready = true; Promise.allSettled([clean.decode(), dirty.decode()]).then(() => { start(); layout(); }); }
    if (visible) wake();
  }, { rootMargin: '60% 0px' }).observe(section);
  new ResizeObserver(layout).observe(stage);
  layout();
}
document.querySelectorAll('.wash').forEach(setup);
}
