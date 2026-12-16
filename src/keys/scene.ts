import * as T from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { contact, hints, more, person } from "../content";
import { MIRROR, VERT } from "./shaders";
import { DOORS, LAST_STOP, LEG, point } from "./timeline";

const FONT = '"Archivo Variable",sans-serif';

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, v: number) => {
  v = clamp((v - a) / (b - a));
  return v * v * (3 - 2 * v);
};

type Ctx = CanvasRenderingContext2D;
/** x, y */
type Point = [number, number];
/** Word, height in keys, baseline row, width in keys. */
type Line = [string, number, number, number];
/** What the keys should form, and whether they are pale (1) or dark (0). */
type Look = [T.DataTexture, number];
/** target x, y, z, distance, azimuth, elevation */
type View = number[];

/** A product's screen, standing in the keys. */
interface Screen {
  g: T.Group;
  W: number;
  H: number;
  /** Colour and strength of the light it throws on the keys. */
  tint: number[];
  gain: number;
  /** Picture the keys mirror, the part of it in view, and its size. */
  src: () => HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | undefined;
  crop: number[];
  dim: Point;
  /** Fetches its pictures and clip. Called once, shortly before it is needed. */
  load?: () => void;
  mesh?: T.Mesh<T.ShapeGeometry, T.MeshBasicMaterial>;
  vid?: HTMLVideoElement;
}

interface Scene {
  show: Screen | null;
  /** How far the screen has risen, Wardlume's lock, the scattered keys, the low camera: all 0 to 1. */
  rise: number;
  lock: number;
  scr: number;
  low: number;
  want: Look;
  lim: number;
  /** Permissions granted so far. */
  n: number;
}

interface Options {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  /** Start at this stop instead of where the page is scrolled to. */ stop?: number;
  /** The window changed shape: the caller should start the scene again from this stop. */ onReshape: (
    stop: number,
  ) => void;
}

/** Draws the sea of keys, the products standing in it, and everything that moves them. Throws if there is no WebGL. */
export async function startScene({ canvas, signal, stop, onReshape }: Options) {
  const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  /* phones and tablets get a lighter scene: simpler keys, fewer pixels, cheaper lens, smaller clips */
  const lean = matchMedia("(pointer:coarse)").matches;
  /* the first screen is words made of keys, so the font is all it waits for. Pictures and clips come later, as needed */
  await Promise.race([
    Promise.all([500, 600, 800].map((w) => document.fonts.load(`${w} 60px ${FONT}`))),
    new Promise((r) => setTimeout(r, 3500)),
  ]);
  if (signal.aborted) return;

  /* ---------- stage ---------- */
  /* the sea is cut to the window: phone, narrow window or wide. If the window changes shape it is laid out again */
  const shape = () => {
      const a = innerWidth / innerHeight;
      return a < 0.6 ? 0 : a < 0.85 ? 1 : 2;
    },
    SHAPE = shape(),
    tall = SHAPE < 2;
  const GW = [68, 112, 132][SHAPE],
    GH = tall ? 114 : 80,
    SW = tall ? 38 : 48,
    SH = 30,
    COUNT = GW * GH,
    Y0 = 17,
    LEAN = 0.15;
  const ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  signal.addEventListener("abort", () => {
    ren.setAnimationLoop(null);
    ren.dispose();
    ren.forceContextLoss();
    document.body.classList.remove("ready", "lite");
  });
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = T.PCFSoftShadowMap;
  ren.outputColorSpace = T.LinearSRGBColorSpace;
  const sc = new T.Scene(),
    FOV = tall ? 40 : 28,
    cam = new T.PerspectiveCamera(FOV, 1, 4, 420);
  cam.up.set(0, 0, 1);
  const sky = (sc.background = new T.Color(0));
  {
    const r = new T.Scene(),
      b = (w: number, h: number, x: number, y: number, z: number, i: number, c = "#fff") => {
        const m = new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }),
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        r.add(m);
      };
    r.background = new T.Color("#26282b").multiplyScalar(0.5);
    b(9, 5, -5, 7, 7, 7, "#fff4e4");
    b(1.4, 12, 11, 1, 5, 9, "#e8f0ff");
    b(12, 2, 0, -9, 5, 1.6, "#dfe6f2");
    sc.environment = new T.PMREMGenerator(ren).fromScene(r, 0.02).texture;
  }
  const sun = new T.DirectionalLight("#fff3e2", 2.6);
  sun.position.set(-62, 66, 58);
  sun.castShadow = !lean;
  sun.shadow.mapSize.set(tall ? 1024 : 2048, tall ? 1024 : 2048);
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -64, right: 64, top: 58, bottom: -58, near: 10, far: 200 });
  sc.add(sun);

  /* ---------- one keycap ---------- */
  const GLYPH = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789{}[]()<>/;=+*&#?"],
    glyphOf = new Uint8Array(COUNT);
  /* m: steps in each rounded corner. Without any, the key is a plain bevelled block, for small screens */
  function keyGeo(m: number) {
    const ring = (s: number, r: number) => {
      const o: Point[] = [];
      for (let c = 0; c < 4; c++) {
        const cx = [1, -1, -1, 1][c] * (s - r),
          cy = [1, 1, -1, -1][c] * (s - r);
        for (let i = 0; i <= m; i++) {
          const a = ((c + (m ? i / m : 0.5)) * Math.PI) / 2,
            R = m ? r : 0;
          o.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
        }
      }
      return o;
    };
    const K = !m
      ? [
          [-1.8, 0.45, 0],
          [0.42, 0.4, 0],
          [0.5, 0.345, 0],
        ]
      : [
          [-1.8, 0.475, 0.07],
          [0.36, 0.408, 0.12],
          [0.46, 0.392, 0.125],
          [0.5, 0.365, 0.12],
          [0.492, 0.31, 0.11],
          [0.468, 0.16, 0.07],
        ];
    const n = 4 * (m + 1),
      pa: number[] = [],
      top: number[] = [],
      ix: number[] = [];
    K.forEach((k, j) => {
      const a = ring(k[1], k[2]);
      for (let i = 0; i < n; i++) {
        pa.push(...a[i], k[0]);
        top.push(j >= (m ? 2 : 1) ? 1 : 0);
      }
    });
    pa.push(0, 0, m ? 0.452 : 0.5);
    top.push(1);
    pa.push(0, 0, -1.8);
    top.push(0);
    const c = K.length * n;
    for (let j = 0; j < K.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const a = j * n + i,
          b = j * n + ((i + 1) % n);
        ix.push(a, b, b + n, a, b + n, a + n);
      }
    for (let i = 0; i < n; i++) {
      const j = (K.length - 1) * n;
      ix.push(j + i, j + ((i + 1) % n), c);
      ix.push((i + 1) % n, i, c + 1);
    }
    const g = new T.InstancedBufferGeometry();
    g.setIndex(ix);
    g.setAttribute("position", new T.Float32BufferAttribute(pa, 3));
    g.computeVertexNormals();
    if (!m) {
      /* keep the plain key's face flat, so it still mirrors the screen */
      const p = g.attributes.position,
        N = g.attributes.normal;
      for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.45) N.setXYZ(i, 0, 0, 1);
    }
    g.setAttribute("aTop", new T.Float32BufferAttribute(top, 1));
    const cell = new Float32Array(COUNT * 2),
      rnd = new Float32Array(COUNT * 4),
      perm = new Float32Array(COUNT * 3);
    let s = 7;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
      inn: number[] = [];
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        const i = y * GW + x,
          cx = x - (GW - 1) / 2,
          cy = y - (GH - 1) / 2;
        cell.set([cx, cy], i * 2);
        const q = Math.floor(R() * GLYPH.length);
        glyphOf[i] = q;
        rnd.set([R(), q, R(), R()], i * 4);
        if (Math.abs(cx) < SW / 2 && Math.abs(cy) < SH / 2) inn.push(i);
      }
    const sh = inn.slice();
    for (let i = sh.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [sh[i], sh[j]] = [sh[j], sh[i]];
    }
    inn.forEach((i, k) => {
      const j = sh[k];
      perm.set(
        [
          cell[j * 2] * 1.25 + (R() - 0.5) * 14,
          cell[j * 2 + 1] * 1.15 + (R() - 0.5) * 8 - 4,
          2 + R() ** 1.7 * 24 + (R() < 0.08 ? R() * 14 : 0),
        ],
        i * 3,
      );
    });
    g.setAttribute("aCell", new T.InstancedBufferAttribute(cell, 2));
    g.setAttribute("aRnd", new T.InstancedBufferAttribute(rnd, 4));
    g.setAttribute("aPerm", new T.InstancedBufferAttribute(perm, 3));
    g.instanceCount = COUNT;
    return g;
  }

  /* ---------- drawing helpers, words made of keys ---------- */
  const cv = (w: number, h: number, f?: (x: Ctx, w: number, h: number) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f?.(c.getContext("2d")!, w, h);
    return c;
  };
  const tx = (c: HTMLCanvasElement, srgb = true) => {
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const atlas = tx(
    cv(1024, 1024, (x) => {
      x.fillStyle = "#000";
      x.fillRect(0, 0, 1024, 1024);
      x.fillStyle = "#fff";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = `600 84px ${FONT}`;
      GLYPH.forEach((g, i) => x.fillText(g, (i % 8) * 128 + 64, Math.floor(i / 8) * 128 + 68));
    }),
    false,
  );
  const mask = (lines: Line[]) => {
    const k = 10,
      c = cv(GW * k, GH * k, (x, w, h) => {
        x.fillStyle = "#000";
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#fff";
        x.textAlign = "center";
        lines.forEach(([s, cells, base, wd]) => {
          x.font = `800 100px ${FONT}`;
          x.letterSpacing = "6px";
          const m = x.measureText(s),
            cap = m.actualBoundingBoxAscent;
          x.save();
          x.translate(w / 2, h / 2 - base * k);
          x.scale(Math.min((wd * k) / m.width, ((cells * k) / cap) * 1.3), (cells * k) / cap);
          x.fillText(s, 0, 0);
          x.restore();
        });
      }),
      d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data,
      o = new Uint8Array(COUNT * 4);
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        let s = 0;
        for (let a = 1; a < k; a += 2)
          for (let b = 1; b < k; b += 2) s += d[(((GH - 1 - y) * k + a) * GW * k + x * k + b) * 4];
        o[(y * GW + x) * 4] = s / 25 > 122 ? 255 : 0;
      }
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        let s = 0,
          w = 0;
        for (let b = -3; b <= 3; b++)
          for (let a = -3; a <= 3; a++) {
            const X = x + a,
              Y = y + b,
              q = Math.exp(-(a * a + b * b) / 4);
            w += q;
            if (X >= 0 && Y >= 0 && X < GW && Y < GH) s += q * o[(Y * GW + X) * 4];
          }
        o[(y * GW + x) * 4 + 1] = s / w;
      }
    const t = new T.DataTexture(o, GW, GH);
    t.needsUpdate = true;
    return t;
  };
  const BLANK = mask([]),
    NAME = tall
      ? mask([[person.spelled[0], 13, -1, 33]])
      : mask([
          [person.spelled[0], 14, 5, 51],
          [person.spelled[1], 14, -12, 74],
        ]),
    HELLO = tall ? mask([[contact.spelled, 13, -1, 33]]) : mask([[contact.spelled, 18, -6, 66]]);
  const WORD = (s: string) =>
    tall
      ? mask([[s, s.length > 5 ? 9 : 13, -1, Math.min(34, s.length * 8)]])
      : mask([[s, s.length > 6 ? 15 : 19, -7, Math.min(76, s.length * 14)]]);
  const JOB = (s: string) => {
    const l = s.split(" ");
    return tall
      ? mask(l.map((w, i): Line => [w, 10, l.length > 1 ? 6 - i * 13 : 0, Math.min(35, w.length * 6.5)]))
      : mask(
          l.map((w, i): Line => [
            w,
            l.length > 1 ? 12 : 15,
            l.length > 1 ? 2 - i * 16 : -6,
            Math.min(l.length > 1 ? 52 : 58, w.length * (l.length > 1 ? 10 : 9)),
          ]),
        );
  };

  /* ---------- the pool under the keys ---------- */
  /* points per key. Waves cross one point a step, so half the points take half the steps */
  const RES = lean ? 1 : 2,
    STEP = 1 / (45 * RES),
    PX = GW * RES,
    PY = GH * RES,
    h0 = new Float32Array(PX * PY),
    h1 = new Float32Array(PX * PY),
    lit = new Float32Array(PX * PY),
    sd = new Uint16Array(PX * PY * 4),
    sim = new T.DataTexture(sd, PX, PY, T.RGBAFormat, T.HalfFloatType);
  sim.magFilter = sim.minFilter = T.LinearFilter;
  const half = T.DataUtils.toHalfFloat;
  let ha = h0,
    hb = h1,
    still = 0;
  const poke = (x: number, y: number, r: number, f: number, l = 0) => {
    const cx = (x + GW / 2) * RES,
      cy = (y + GH / 2) * RES,
      R = Math.max(0.8, r * RES),
      a = Math.max(1, Math.floor(cx - R * 2)),
      b = Math.min(PX - 2, Math.ceil(cx + R * 2)),
      c = Math.max(1, Math.floor(cy - R * 2)),
      d = Math.min(PY - 2, Math.ceil(cy + R * 2));
    for (let j = c; j <= d; j++)
      for (let i = a; i <= b; i++) {
        const g = Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (R * R));
        ha[j * PX + i] = clamp(ha[j * PX + i] + f * g, -2.2, 2.2);
        lit[j * PX + i] = Math.min(1.6, lit[j * PX + i] + l * g);
      }
    still = 0;
  };
  const pool = (damp: number) => {
    for (let j = 1; j < PY - 1; j++)
      for (let i = 1, k = j * PX + 1; i < PX - 1; i++, k++)
        hb[k] = ((ha[k - 1] + ha[k + 1] + ha[k - PX] + ha[k + PX]) * 0.5 - hb[k]) * damp;
    [ha, hb] = [hb, ha];
  };
  const push = () => {
    let m = 0;
    for (let k = 0, n = PX * PY; k < n; k++) {
      const v = ha[k],
        l = (lit[k] *= 0.955);
      sd[k * 4] = half(v);
      sd[k * 4 + 1] = half(l);
      const a = v < 0 ? -v : v;
      if (a > m) m = a;
      if (l > m) m = l;
    }
    still = m < 0.004 ? still + 1 : 0;
    sim.needsUpdate = true;
  };
  const level = (x: number) => {
    let s = 0;
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++)
        s += ha[Math.round((Y0 - 1.5 + GH / 2) * RES + j) * PX + Math.round(clamp((x + GW / 2) * RES + i, 1, PX - 2))];
    return s / 25;
  };

  /* ---------- what the keys mirror: a small copy of the live screen ---------- */
  const r1 = cv(160, 100),
    r2 = cv(16, 10),
    x1 = r1.getContext("2d")!,
    x2 = r2.getContext("2d")!,
    R1 = tx(r1),
    R2 = tx(r2);
  [R1, R2].forEach((t) => {
    t.generateMipmaps = false;
    t.minFilter = T.LinearFilter;
  });
  x1.imageSmoothingQuality = x2.imageSmoothingQuality = "high";
  const U = {
    uQ: { value: 1 },
    uO: { value: new T.Vector2() },
    uSim: { value: sim },
    uMA: { value: BLANK },
    uMB: { value: BLANK },
    uNA: { value: 0 },
    uNB: { value: 0 },
    uScr: { value: 0 },
    uLock: { value: 0 },
    uT: { value: 0 },
    uIdle: { value: 1 },
    uDip: { value: 0 },
    uGlow: { value: new T.Vector3() },
    uAtlas: { value: atlas },
    uG: { value: new T.Vector2(GW, GH) },
    uS: { value: new T.Vector2(SW, SH) },
    uR1: { value: R1 },
    uR2: { value: R2 },
    uDs: { value: new T.Vector2(46, 26) },
    uDz: { value: -40 },
    uDu: { value: new T.Vector3(0, Math.sin(LEAN), Math.cos(LEAN)) },
    uDn: { value: new T.Vector3(0, -Math.cos(LEAN), Math.sin(LEAN)) },
    uLum: { value: 0 },
    uBg: { value: new T.Vector3() },
    uY0: { value: Y0 },
    uFar: { value: 0 },
  };
  const geo = keyGeo(lean ? 0 : tall ? 1 : 2),
    matl = new T.MeshStandardMaterial({ color: "#fff", roughness: 0.5, metalness: 0, envMapIntensity: 0.75 });
  matl.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n" + VERT)
      .replace("#include <beginnormal_vertex>", "key();vec3 objectNormal=kN;")
      .replace("#include <begin_vertex>", "vec3 transformed=kP;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D uAtlas;varying vec3 vP,vN;varying vec2 vCell,vLeg,vSl;varying float vTop,vLz,vTone,vGlow,vJit,vGl,vPress,vAir,vNear,vWave,vLk;vec3 kAlb;\n" +
          MIRROR,
      )
      .replace(
        "#include <color_fragment>",
        `vec3 dk=vec3(.030,.032,.036)*(.82+vJit*.42),lt=vec3(.80,.775,.725)*(.94+vJit*.09);vec3 base=mix(dk,lt,vTone);
 vec2 lu=vLeg/.62+.5;float lg=0.;if(lu.x>0.&&lu.x<1.&&lu.y>0.&&lu.y<1.&&vTop>.5){float id=floor(vGl+.5);lg=texture2D(uAtlas,(vec2(mod(id,8.),7.-floor(id/8.))+lu)/8.).r;}
 base=mix(base,mix(vec3(.42,.42,.41),vec3(.07,.07,.075),vTone),lg*.85);float ao=mix(.12,1.,smoothstep(-.7,.42,vLz+vAir));kAlb=base*ao*(1.-vPress*.45);diffuseColor.rgb=kAlb;`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.46,.58,vTone);")
      .replace(
        "#include <emissivemap_fragment>",
        `vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
 float low=smoothstep(.34,-1.5,vLz)*(1.-vAir);totalEmissiveRadiance+=uGlow*(low*(vNear*2.4+min(vWave,1.4)*1.5+vPress*2.2+.05)+smoothstep(.5,1.,vTop)*vNear*(1.-vNear)*.05);
 totalEmissiveRadiance+=(uGlow*.6+vec3(.5))*vGlow*(lg*2.8+.10)*step(.5,vTop);
 if(uLum>.002){float f=uY0-vP.y;vec3 C=vec3(clamp(vP.x,-uDs.x*.4,uDs.x*.4),uY0,uDz+uDs.y*.6)-vP;float dd=length(C);vec3 area=texture2D(uR2,clamp(vec2(vP.x/uDs.x+.5,.4),.1,.9)).rgb*uLum;float face=max(dot(N,C/dd),0.);
  float lit=face*smoothstep(-.6,1.5,f+vAir*2.)*uDs.x*uDs.y/(dd*dd*2.2+90.);totalEmissiveRadiance+=area*lit*(kAlb*3.2+.012);
  float flat_=smoothstep(.45,.9,N.z);vec2 gk=grad((vCell+uG*.5)/uG)*(1.-vLk);vec3 Nr=normalize(N+vec3(-(gk*.55-vSl*1.3)+(vec2(vJit,fract(vJit*7.3))-.5)*.035,0.)*flat_);
  float F=.10+.9*pow(1.-max(dot(Nr,V),0.),3.2);totalEmissiveRadiance+=mirror(vP,Nr,V,1.)*F*mix(1.7,.5,vTone)*(1.-lg*.35)*(.35+.65*smoothstep(-.3,.45,vLz));}`,
      )
      .replace("#include <dithering_fragment>", "gl_FragColor.rgb=mix(gl_FragColor.rgb,uBg,haze(vCell)*(1.-vAir));");
  };
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n" + VERT)
      .replace("#include <begin_vertex>", "key();vec3 transformed=kP;");
  };
  const wall = new T.Mesh(geo, matl);
  wall.frustumCulled = false;
  wall.castShadow = wall.receiveShadow = true;
  wall.customDepthMaterial = depth;
  sc.add(wall);
  const back = new T.Mesh(new T.PlaneGeometry(GW * 0.96, GH * 0.96), new T.MeshBasicMaterial({ color: 0 }));
  back.position.z = -1.95;
  sc.add(back);
  /* light under the scattered keys */
  const door = new T.Mesh(
    new T.PlaneGeometry(SW, SH),
    new T.ShaderMaterial({
      uniforms: { a: U.uScr, c: U.uGlow },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;uniform float a;uniform vec3 c;void main(){vec2 p=(v-vec2(.5,.56))*vec2(1.3,1.);float d=length(p);vec3 k=mix(c*1.6+vec3(.9,.75,.6),c*1.2,smoothstep(.02,.28,d));k=mix(k,c*.07,smoothstep(.14,.62,d));gl_FragColor=vec4(k*smoothstep(0.,.3,a),1.);}",
    }),
  );
  door.position.z = -1.82;
  sc.add(door);
  const lamp = new T.PointLight("#ff8a55", 0, 90, 1.5);
  lamp.position.set(0, 0, 3);
  sc.add(lamp);
  /* Wardlume's glass: lies over the keys and takes every ripple itself */
  const glass = new T.Mesh(
    new T.PlaneGeometry(GW, GH),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: U,
      vertexShader:
        "varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}",
      fragmentShader: `varying vec3 P;uniform float uLock,uT;${MIRROR}
 void main(){float d=length(P.xy-vec2(0.,uY0)),m=smoothstep(uLock,uLock-1.2,d)*step(.01,uLock);if(m<.004)discard;vec2 g=grad((P.xy+uG*.5)/uG)*.85;g+=vec2(cos(P.x*.11+uT*.5),sin(P.y*.14-uT*.4))*.012;vec3 N=normalize(vec3(-g,1.)),V=normalize(cameraPosition-P);float F=.05+.95*pow(1.-max(dot(N,V),0.),2.6);vec3 r=mirror(P,N,V,.22)*F*2.1;
 vec3 H=normalize(V+normalize(vec3(-.42,.62,.5)));float s=pow(max(dot(N,H),0.),240.);float e=exp(-abs(d-uLock+.6)*1.1);float w=min(length(g)*1.4,1.);vec3 c=r+vec3(.75,1.,.88)*(s*.9+w*.05)+uGlow*(e*1.5+.006+w*.05);float f=1.-haze(P.xy);gl_FragColor=vec4(c*m*f,m*f*(.10+F*.28));}`,
    }),
  );
  glass.position.z = 2.2;
  glass.renderOrder = 2;
  sc.add(glass);

  /* ---------- the screens that stand in the keys ---------- */
  const rrect = (w: number, h: number, r: number) => {
    const s = new T.Shape(),
      x = -w / 2,
      y = 0;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
    s.lineTo(x + w, y + h - r);
    s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h);
    s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    s.lineTo(x, y + r);
    s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    return s;
  };
  const metal = new T.MeshStandardMaterial({
    color: "#1b1c1f",
    metalness: 0.85,
    roughness: 0.34,
    envMapIntensity: 1.1,
  });
  let now_: Screen | null = null;
  const slab = (
    grp: T.Group,
    w: number,
    h: number,
    r: number,
    map: T.Texture,
    crop = [0, 0, 1, 1],
    bz = 0.42,
    x = 0,
  ) => {
    const body = new T.Mesh(
      new T.ExtrudeGeometry(rrect(w + bz * 2, h + bz * 2, r + bz), {
        depth: 0.7,
        bevelEnabled: true,
        bevelSize: 0.12,
        bevelThickness: 0.12,
        bevelSegments: 3,
        curveSegments: 14,
      }),
      metal,
    );
    body.position.set(x, -bz, -0.95);
    body.castShadow = true;
    const g = new T.ShapeGeometry(rrect(w, h, r), 14),
      p = g.attributes.position,
      u = g.attributes.uv;
    for (let i = 0; i < p.count; i++)
      u.setXY(i, crop[0] + (p.getX(i) / w + 0.5) * crop[2], crop[1] + (p.getY(i) / h) * crop[3]);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map, toneMapped: false }));
    m.position.set(x, 0, -0.1);
    grp.add(body, m);
    return m;
  };
  /* a picture that fills in once it has loaded */
  const picture = () => {
    const t = new T.Texture();
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const fetchPicture = async (k: string, t: T.Texture) => {
    const i = new Image();
    i.src = `/media/${k}.webp`;
    await i.decode();
    t.image = i;
    t.needsUpdate = true;
    return i;
  };
  const FULL = [0, 0, 1, 1];
  const screen = (w: number, dim: Point, src: Screen["src"], tint: number[], gain: number, crop = FULL): Screen => {
    const W = tall ? 46 : w,
      g = new T.Group();
    g.rotation.x = Math.PI / 2 - LEAN;
    g.visible = false;
    sc.add(g);
    return { g, W, H: (W * dim[1] * crop[3]) / (dim[0] * crop[2]), src, crop, dim, tint, gain };
  };
  /* a product clip: its still first, the video once it has loaded. `phoneCrop` is the part shown on tall windows */
  const film = (key: string, w: number, dim: Point, tint: number[], gain: number, clip = true, phoneCrop = FULL) => {
    let still: HTMLImageElement | undefined;
    const t = picture(),
      s: Screen = screen(w, dim, () => s.vid ?? still, tint, gain, tall ? phoneCrop : FULL);
    s.mesh = slab(s.g, s.W, s.H, 1, t, s.crop);
    s.load = async () => {
      try {
        still = await fetchPicture(key, t);
        if (signal.aborted) return;
        if (now_ === s) soak(s);
        if (clip) await startClip(s, `/media/${key}${lean ? "-small" : ""}.mp4`);
      } catch (error) {
        if (!signal.aborted) console.warn(`Could not load the ${key} clip.`, error);
      }
    };
    return s;
  };
  /* Permission Pilot's own window, redrawn sharp so it can be used here */
  const PW = 1280,
    PH = 960,
    pc = cv(PW, PH),
    ptex = tx(pc),
    PERM = [
      ["Accessibility", "So YourApp can resize windows with your hotkey."],
      ["Screen Recording", "So YourApp can capture the window you're sharing."],
      ["Full Disk Access", "So YourApp can back up the folders you pick."],
      ["Input Monitoring", "So YourApp can detect your global shortcuts."],
    ],
    UI = '-apple-system,"SF Pro Text","Segoe UI",Roboto,Archivo,sans-serif';
  const wizard = (n: number) => {
    const x = pc.getContext("2d")!,
      t = (s: string, X: number, Y: number, z: number, c: string, w = 400, a: CanvasTextAlign = "left") => {
        x.font = `${w} ${z}px ${UI}`;
        x.fillStyle = c;
        x.textAlign = a;
        x.textBaseline = "alphabetic";
        x.fillText(s, X, Y);
      },
      r = (X: number, Y: number, w: number, h: number, q: number, c: string) => {
        x.fillStyle = c;
        x.beginPath();
        x.roundRect(X, Y, w, h, q);
        x.fill();
      };
    x.fillStyle = "#ececec";
    x.fillRect(0, 0, PW, PH);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => r(34 + i * 38, 32, 24, 24, 12, c));
    if (n >= 4) {
      x.fillStyle = "#34c759";
      x.beginPath();
      x.arc(PW / 2, 350, 104, 0, 7);
      x.fill();
      x.strokeStyle = "#fff";
      x.lineWidth = 20;
      x.lineCap = x.lineJoin = "round";
      x.beginPath();
      x.moveTo(PW / 2 - 44, 352);
      x.lineTo(PW / 2 - 12, 388);
      x.lineTo(PW / 2 + 46, 312);
      x.stroke();
      t("You're all set", PW / 2, 556, 60, "#1d1d1f", 700, "center");
      t("YourApp has everything it needs.", PW / 2, 622, 33, "#6e6e73", 400, "center");
      r(PW / 2 - 104, 690, 208, 72, 16, "#0a7aff");
      t("Finish", PW / 2, 738, 34, "#fff", 600, "center");
    } else {
      t("Permissions needed", PW / 2, 142, 44, "#1d1d1f", 700, "center");
      t(`${n} of 4 enabled`, PW / 2, 188, 29, "#6e6e73", 400, "center");
      r(52, 224, PW - 104, 588, 26, "#fff");
      PERM.forEach((p, i) => {
        const y = 236 + i * 143;
        if (i) {
          x.fillStyle = "#e7e7ea";
          x.fillRect(92, y - 1, PW - 184, 2);
        }
        r(92, y + 32, 78, 78, 18, "#f0f0f3");
        x.strokeStyle = "#3a3a3c";
        x.fillStyle = "#3a3a3c";
        x.lineWidth = 5;
        x.lineCap = "round";
        const X = 131,
          Y = y + 71;
        x.beginPath();
        if (i === 0) {
          x.arc(X, Y - 19, 6, 0, 7);
          x.fill();
          x.beginPath();
          x.moveTo(X - 20, Y - 6);
          x.lineTo(X + 20, Y - 6);
          x.moveTo(X, Y - 6);
          x.lineTo(X, Y + 6);
          x.lineTo(X - 10, Y + 24);
          x.moveTo(X, Y + 6);
          x.lineTo(X + 10, Y + 24);
        } else if (i === 1) {
          x.roundRect(X - 23, Y - 18, 46, 30, 5);
          x.moveTo(X - 10, Y + 23);
          x.lineTo(X + 10, Y + 23);
        } else if (i === 2) {
          x.roundRect(X - 24, Y - 12, 48, 24, 7);
          x.moveTo(X + 10, Y);
          x.lineTo(X + 12, Y);
        } else {
          x.roundRect(X - 25, Y - 16, 50, 32, 6);
          x.moveTo(X - 11, Y + 6);
          x.lineTo(X + 11, Y + 6);
          for (const q of [-13, 0, 13]) {
            x.moveTo(X + q, Y - 5);
            x.lineTo(X + q + 1, Y - 5);
          }
        }
        x.stroke();
        t(p[0], 200, y + 68, 35, "#1d1d1f", 600);
        t(p[1], 200, y + 106, 27, "#77777c");
        if (i < n) {
          x.fillStyle = "#34c759";
          x.beginPath();
          x.arc(PW - 258, y + 72, 17, 0, 7);
          x.fill();
          x.strokeStyle = "#fff";
          x.lineWidth = 5;
          x.beginPath();
          x.moveTo(PW - 265, y + 72);
          x.lineTo(PW - 260, y + 78);
          x.lineTo(PW - 250, y + 65);
          x.stroke();
          t("Granted", PW - 230, y + 83, 30, "#248a3d", 600);
        } else {
          r(PW - 236, y + 40, 140, 60, 13, i === n ? "#0a7aff" : "#b9d7fb");
          t("Enable", PW - 166, y + 80, 30, "#fff", 600, "center");
        }
      });
      r(52, 852, 130, 66, 14, "#fff");
      t("Back", 117, 896, 30, "#1d1d1f", 500, "center");
      r(PW - 222, 852, 170, 66, 14, "#9ec8fb");
      t("Continue", PW - 137, 896, 30, "#fff", 600, "center");
    }
    ptex.needsUpdate = true;
  };
  wizard(0);
  const WARD = film("ward", 47, [1360, 768], [40, 220, 130], 2.6, true, [0.1, 0, 0.8, 1]),
    SLOP = film("slop", 35, [1112, 860], [255, 90, 40], 3.4),
    KNOW = film("know", 43, [1280, 800], [120, 200, 60], 1.5),
    HOVER = film("hoverask", 41, [1280, 832], [60, 190, 200], 1.6, false),
    PILOT = screen(36, [PW, PH], () => pc, [255, 255, 255], 0.8);
  const pilotFace = (PILOT.mesh = slab(PILOT.g, PILOT.W, PILOT.H, 1.1, ptex));
  /* QuickCrate runs on a phone, so it stands there as phones */
  const trio = cv(1728, 1200, (x) => {
      x.fillStyle = "#120d0b";
      x.fillRect(0, 0, 1728, 1200);
    }),
    CRATE = screen(40, [1728, 1200], () => trio, [255, 170, 130], 0.8),
    phones = ["quickcrate-home", "quickcrate-cart", "quickcrate-done"].map((k, i) => {
      const u = CRATE.W / 1728,
        t = picture();
      slab(CRATE.g, 540 * u, CRATE.H, 1.15, t, FULL, 0.34, (i * 594 + 270 - 864) * u);
      return { k, t };
    });
  CRATE.load = () =>
    phones.forEach(async ({ k, t }, i) => {
      try {
        trio.getContext("2d")!.drawImage(await fetchPicture(k, t), i * 594, 0, 540, 1200);
        if (now_ === CRATE) soak(CRATE);
      } catch (error) {
        console.warn(`Could not load ${k}.`, error);
      }
    });
  const soak = (s: Screen) => {
    const i = s.src(),
      [w, h] = s.dim,
      c = s.crop;
    if (!i || (i instanceof HTMLVideoElement && i.readyState < 2)) return;
    x1.globalCompositeOperation = x2.globalCompositeOperation = "source-over";
    x1.drawImage(i, c[0] * w, (1 - c[1] - c[3]) * h, c[2] * w, c[3] * h, 0, 0, 160, 100);
    x2.drawImage(r1, 0, 0, 16, 10);
    x2.globalCompositeOperation = "lighter";
    x2.fillStyle = `rgba(${s.tint},.16)`;
    x2.fillRect(0, 0, 16, 10);
    R1.needsUpdate = R2.needsUpdate = true;
  };
  /* glow in the air behind a screen */
  const halo = new T.Mesh(
    new T.PlaneGeometry(150, 90),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { uR2: U.uR2, l: U.uLum, d: U.uDs },
      vertexShader:
        "varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 v;uniform sampler2D uR2;uniform float l;uniform vec2 d;void main(){vec2 q=max(abs(v)-d*.42,0.);float f=exp(-length(q)*.10)*smoothstep(1.,.5,length(v/vec2(75.,45.)));vec2 b=clamp(v/d*.55+.5,.22,.78);vec3 c=vec3(0.);for(int i=0;i<14;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/14.)*.46;c+=texture2D(uR2,clamp(b+vec2(cos(a),sin(a))*q,.04,.96)).rgb;}gl_FragColor=vec4(c/14.*f*l*.5,1.);}",
    }),
  );
  halo.rotation.x = Math.PI / 2 - LEAN;
  sc.add(halo);
  const startClip = async (s: Screen, url: string) => {
    const u = URL.createObjectURL(await (await fetch(url, { signal })).blob()),
      v = document.createElement("video");
    signal.addEventListener("abort", () => {
      v.pause();
      URL.revokeObjectURL(u);
    });
    v.muted = v.loop = v.playsInline = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.src = u;
    await new Promise((r, j) => {
      v.onloadeddata = r;
      v.onerror = j;
      v.load();
    });
    const t = new T.VideoTexture(v),
      m = s.mesh!.material;
    t.colorSpace = T.SRGBColorSpace;
    s.vid = v;
    m.map = t;
    m.needsUpdate = true;
  };
  /* what stands at a stop, so the next one can be fetched while this one is on screen */
  const loaded = new Set<Screen>();
  const prepare = (k: number) => {
    const at = [[WARD], [WARD], [WARD], [SLOP], [KNOW], [], [], [CRATE, HOVER], []];
    [...at[k], ...(at[k + 1] ?? [])].forEach((s) => {
      if (loaded.has(s)) return;
      loaded.add(s);
      s.load?.();
    });
  };

  /* ---------- lens ---------- */
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: lean ? 2 : 4 }),
    comp = new EffectComposer(ren, rt);
  comp.addPass(new RenderPass(sc, cam));
  const bloom = new UnrealBloomPass(new T.Vector2(256, 256), 0.34, 0.75, 0.85);
  bloom.enabled = !lean;
  comp.addPass(bloom);
  const BLUR = lean ? 10 : 22,
    RAYS = lean ? 12 : 30,
    FADE = lean ? 0.891 : 0.955;
  const lens = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      r: { value: new T.Vector2() },
      f: { value: 0 },
      lo: { value: 0 },
      t: { value: 0 },
      lt: { value: 0 },
      gp: { value: new T.Vector2(0.5, 0.5) },
      ga: { value: 0 },
    },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 r,gp;uniform float f,lo,t,lt,ga;
 float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
 vec3 tm(vec3 c){float p=max(c.r,max(c.g,c.b));const float s=.78;if(p<s)return c;float n=1.-(1.-s)*(1.-s)/(p+1.-2.*s);c*=n/p;return mix(c,vec3(n),1.-1./(.15*(p-n)+1.));}
 void main(){float b=f*mix(smoothstep(.1,.62,abs(v.y-.5)),.9*smoothstep(.26,-.06,v.y),lo);vec3 c=vec3(0.);if(b>.002){float w=0.;for(int i=0;i<${BLUR};i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/${BLUR}.);vec2 o=vec2(cos(a),sin(a))*q*b*vec2(r.y/r.x,1.)*.016;vec3 s=texture2D(tDiffuse,v+o).rgb;float k=1.+dot(s,vec3(.6));c+=s*k;w+=k;}c/=w;}else c=texture2D(tDiffuse,v).rgb;
 if(ga>.01){vec3 g=vec3(0.);float k=1.,j=h(v*r+t);for(int i=0;i<${RAYS};i++){vec2 u=mix(v,gp,(float(i)+j)/${RAYS}.*.82);vec3 s=texture2D(tDiffuse,u).rgb;g+=max(s-vec3(.2),0.)*k;k*=${FADE};}c+=g/${RAYS}.*ga*1.2;}
 vec2 d=(v-.5)*vec2(1.,.85);c*=mix(1.-dot(d,d)*mix(1.25,.8,lo),1.-dot(d,d)*.4,lt);c=tm(c);c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(v*r+t)-.5)*.016;gl_FragColor=vec4(c,1.);}`,
  });
  comp.addPass(lens);

  /* ---------- the scroll ---------- */
  const secs = [...document.querySelectorAll("section")],
    pins = secs.map((s) => s.firstElementChild as HTMLElement);
  let vw = 1,
    vh = 1,
    dpr = 1,
    leg = 1;
  const size = () => {
    vw = innerWidth;
    vh = canvas.clientHeight;
    ren.setPixelRatio(dpr);
    ren.setSize(vw, vh, false);
    comp.setPixelRatio(dpr);
    comp.setSize(vw, vh);
    bloom.setSize((vw * dpr) / 2, (vh * dpr) / 2);
    lens.uniforms.r.value.set(vw * dpr, vh * dpr);
    cam.aspect = vw / vh;
    cam.updateProjectionMatrix();
    leg = (document.querySelector("main")!.offsetHeight * 80) / 740;
  };
  /* Nine stops, one swipe apart. A swipe starts the next scene and its speed drives it; when the hand slows or lets go the scene carries on to its end. It never rests halfway.
     However hard the swipe, it moves one scene: its leftover momentum is ignored, and every scene stays up for HOLD ms before the next can start. A second swipe made meanwhile waits its turn. */
  const HOLD = 500;
  let play = 0,
    at_ = 0,
    goal: number | null = null,
    dir = 1,
    lead = 0,
    push_ = 0,
    back_ = 0,
    next_ = 0,
    arrived = -HOLD,
    flungAt = -1e9,
    wheelAt = -1e9,
    wheelPx = 0,
    fresh = true,
    ramp = 0,
    touching = false,
    lastY = 0,
    lastIn = 0,
    spd = 0,
    peak = 0,
    dipTo = 0;
  const maxY = () => document.documentElement.scrollHeight - innerHeight,
    here = () => clamp(scrollY, 0, maxY());
  const toStop = (k: number) => {
    if (Math.abs(k - play) > 2) play = k === 2 ? 1 : k === 3 ? 2.34 : k;
    goal = k;
    dir = Math.sign(k - play) || 1;
    lead = push_ = back_ = next_ = 0;
    ramp = 1;
    fresh = false;
    scrollTo(0, k * leg);
    lastY = here();
  };
  const set = (s: number) => {
    goal = at_ + s;
    dir = s;
    lead = Math.min(1.2, Math.abs(push_));
    push_ = back_ = next_ = 0;
    ramp = 0;
    fresh = false;
  };
  const input = (n: number) => {
    if (n - lastIn > 120) {
      fresh = true;
      spd = peak = dipTo = 0;
    }
    lastIn = n;
  };
  const steer = (n: number, dt: number, start: boolean) => {
    const y = here(),
      wheeled = n - wheelAt < 250;
    /* A wheel or trackpad is read from its own events, smoothed over a few frames: the scrollbar stops at its ends and the
       hand does not. Fingers, keys and the scrollbar itself are read from the page. */
    const turned = wheelPx * Math.min(1, dt * 18);
    wheelPx -= turned;
    const d = (wheeled ? turned : y - lastY) / leg;
    lastY = y;
    if (start) {
      at_ = play = stop ?? clamp(Math.round(y / leg), 0, LAST_STOP);
      lastY = y;
      return;
    }
    /* a big jump is someone dragging the scrollbar, unless a finger just flung the page */
    if (Math.abs(d) > 1.5 && !wheeled && n - flungAt > 4000) return toStop(clamp(Math.round(y / leg), 0, LAST_STOP));
    /* a new swipe, or the tail of the last one? */
    if (d && !wheeled) input(n);
    spd += (Math.abs(d) / Math.max(dt, 0.004) - spd) * Math.min(1, dt * 20);
    if (spd >= peak) peak = dipTo = spd;
    else dipTo = Math.min(dipTo, spd);
    if (dipTo < peak * 0.6 && spd > dipTo * 1.5 + 0.35) {
      fresh = true;
      peak = dipTo = spd;
    }
    const idle = n - lastIn;
    if (goal === null) {
      if (push_ * d < 0) push_ = 0;
      const s = Math.sign(push_ || d),
        held = s === dir && n - arrived < HOLD;
      /* without a new swipe, only a hand that keeps scrolling counts, not momentum dying down */
      if (fresh || (!held && spd > peak * 0.6)) push_ += d;
      if (!held) {
        /* react to all the hand has turned, not only the part smoothed in so far */
        if (
          Math.abs(push_ + (wheeled && fresh ? wheelPx / leg : 0)) > (fresh ? 0.03 : 0.9) &&
          at_ + s >= 0 &&
          at_ + s <= LAST_STOP
        )
          set(s);
        else if (idle > 160) push_ = 0;
      }
    } else if (d) {
      if (d * dir < 0) {
        back_ += Math.abs(d);
        if (back_ > 0.03) {
          dir = -dir;
          goal = dir > 0 ? Math.ceil(play) : Math.floor(play);
          lead = back_;
          back_ = next_ = ramp = 0;
          fresh = false;
        }
      } else {
        back_ = 0;
        lead = Math.min(1.2, lead + Math.abs(d));
        if (fresh) next_ += Math.abs(d);
      }
    }
    if (goal !== null) {
      if (calm) play = goal;
      const left = Math.abs(goal - play),
        s = LEG[clamp(dir > 0 ? Math.floor(play) : Math.ceil(play) - 1, 0, LAST_STOP - 1)][0],
        far = left > 1 ? 2 : 1;
      ramp = touching && idle < 400 ? 0 : Math.min(1, ramp + dt * 5);
      const step = Math.max(((ramp * dt) / s) * far, Math.min(((dt * 1.8) / s) * far, lead * (1 - Math.exp(-14 * dt))));
      lead = Math.max(0, lead - step);
      if (step >= left) {
        play = at_ = goal;
        goal = null;
        arrived = n;
        push_ = dir * next_;
        lead = next_ = 0;
      } else play += dir * step;
    }
    /* nothing on screen depends on the scrollbar itself, so line it up quietly once the hand is off */
    if (!touching && idle > 160) {
      const Y = Math.min((goal ?? at_) * leg, maxY());
      if (Math.abs(y - Y) > 1.5) {
        scrollTo(0, Y);
        lastY = here();
      }
    }
  };
  addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || !e.deltaY) return;
      const n = performance.now();
      if (n - wheelAt > 250) wheelPx = 0;
      input(n);
      wheelAt = n;
      /* some browsers count in lines or pages */
      wheelPx += e.deltaY * [1, 33, innerHeight][e.deltaMode];
    },
    { passive: true, signal },
  );
  addEventListener(
    "touchmove",
    () => {
      flungAt = performance.now();
    },
    { passive: true, signal },
  );
  addEventListener(
    "touchstart",
    () => {
      touching = true;
      fresh = true;
    },
    { passive: true, signal },
  );
  (["touchend", "touchcancel"] as const).forEach((t) =>
    addEventListener(
      t,
      (e) => {
        touching = e.touches.length > 0;
      },
      { passive: true, signal },
    ),
  );
  addEventListener(
    "keydown",
    (e) => {
      if (e.target instanceof HTMLInputElement) return;
      const k =
        e.key === "End" || (e.metaKey && e.key === "ArrowDown")
          ? LAST_STOP
          : e.key === "Home" || (e.metaKey && e.key === "ArrowUp")
            ? 0
            : -1;
      if (k >= 0) {
        e.preventDefault();
        toStop(k);
      }
    },
    { signal },
  );
  const SCREENS = { quickcrate: CRATE, hoverask: HOVER },
    REST = more.items.map((w) => ({ word: w.name.toUpperCase(), show: w.screen ? SCREENS[w.screen] : null }));
  let pick = 0,
    word = "",
    wordT = 0,
    heroMask = NAME,
    hand = 0,
    touches = 0;
  const jobs: Record<number, T.DataTexture> = {},
    jobMask = (i: number) => jobs[i] || (jobs[i] = JOB(REST[i].word));
  /* point in the story -> everything in the picture */
  const story = (T_: number): Scene => {
    const i = Math.min(6, Math.floor(T_)),
      p = T_ - i,
      s: Scene = { show: null, rise: 0, lock: 0, scr: 0, low: 1, want: [BLANK, 0], lim: 1, n: 0 };
    if (i === 0) {
      s.low = ss(0.2, 0.82, p);
      s.show = WARD;
      s.rise = ss(0.26, 0.72, p);
      if (p < 0.26) s.want = [heroMask, 0];
    } else if (i === 1) {
      s.show = WARD;
      s.rise = 1 - ss(0.9, 1, p);
      s.lock = ss(0.2, 0.4, p) * (1 - ss(0.8, 0.88, p));
      s.scr = ss(0.9, 1, p);
    } else if (i === 2) {
      s.show = SLOP;
      s.rise = ss(0.02, 0.2, p) * (1 - ss(0.92, 1, p));
      s.scr = 1 - ss(0.16, 0.5, p);
    } else if (i === 3) {
      s.show = KNOW;
      s.rise = ss(0, 0.14, p) * (1 - ss(0.92, 1, p));
    } else if (i === 4) {
      s.show = PILOT;
      s.rise = ss(0, 0.14, p) * (1 - ss(0.92, 1, p));
      const n = Math.max(hand, p < 0.24 ? 0 : p < 0.36 ? 1 : p < 0.48 ? 2 : p < 0.6 ? 3 : 4);
      s.n = n;
      if (n) ((s.want = [BLANK, 1]), (s.lim = n / 4));
    } else if (i === 5) {
      const g = REST[pick].show;
      s.show = g;
      s.rise = g ? ss(0, 0.12, p) * (1 - ss(0.76, 0.9, p)) : 0;
      s.low = g ? 1 - ss(0.78, 1, p) : 0;
      s.want = [p > 0.84 ? HELLO : g ? BLANK : jobMask(pick), 1];
    } else {
      s.low = 0;
      s.want = [HELLO, 1];
    }
    return s;
  };
  /* one wall, one change at a time */
  const W_: { a: Look; b: Look; q: number; o: T.Vector2 } = {
      a: [BLANK, 0],
      b: [BLANK, 0],
      q: 1,
      o: new T.Vector2(0, -4),
    },
    same = (x: Look, y: Look) => x[0] === y[0] && x[1] === y[1];
  const turn = (want: Look, lim: number, ox: number, oy: number, dt: number, v: number) => {
    const w = W_,
      k = calm ? 9 : dt * v;
    if (same(want, w.b)) w.q = w.q < lim ? Math.min(lim, w.q + k) : Math.max(lim, w.q - k);
    else if (same(want, w.a) && w.q < 0.92) {
      w.q -= k * 1.5;
      if (w.q <= 0) {
        w.b = w.a;
        w.q = 1;
      }
    } else {
      w.q += k * 1.8;
      if (w.q >= 1) {
        w.a = w.b;
        w.b = want;
        w.q = 0;
        w.o.set(ox, oy);
      }
    }
  };

  /* ---------- touch, type ---------- */
  const rayc = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 0, 1), -0.5),
    v3 = new T.Vector3(),
    nd = new T.Vector2(),
    ptr = { x: 0, y: 0, on: false, moved: false };
  let stopNow = 0,
    riseNow = 0,
    lastCell: Point | null = null,
    sec = 0,
    cur = 0,
    lockNow = 0;
  const aim = (x: number, y: number) => {
    nd.set((x / vw) * 2 - 1, 1 - (y / vh) * 2);
    rayc.setFromCamera(nd, cam);
  };
  const onShow = (x: number, y: number) => {
    if (!now_ || riseNow < 0.5) return null;
    aim(x, y);
    const h = rayc.intersectObjects(now_.g.children, false)[0];
    return h ? now_.g.worldToLocal(h.point.clone()) : null;
  };
  const at = (x: number, y: number): Point | null => {
      aim(x, y);
      return rayc.ray.intersectPlane(plane, v3) ? [v3.x, v3.y] : null;
    },
    locked = () => lockNow > 0.6;
  addEventListener(
    "pointermove",
    (e) => {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      ptr.on = e.pointerType === "mouse";
      ptr.moved = true;
    },
    { passive: true, signal },
  );
  const free = (e: Event) => !(e.target as Element).closest("a,button,input");
  addEventListener(
    "pointerdown",
    (e) => {
      if (!free(e)) return;
      const s = onShow(e.clientX, e.clientY),
        c = s ? [s.x, Y0 - 2.5] : at(e.clientX, e.clientY);
      if (!c) return;
      poke(c[0], c[1], locked() ? 1.5 : 2.2, locked() ? -1.5 : -2.1, locked() ? 0 : 0.9);
    },
    { signal },
  );
  addEventListener(
    "click",
    (e) => {
      if (!e.detail || !free(e)) return;
      if (locked()) touches++;
      else if (sec === 4 && onShow(e.clientX, e.clientY)) {
        hand = Math.min(4, Math.max(hand, story(cur).n) + 1);
      }
    },
    { signal },
  );
  const glyphHit = (ch: string) => {
    const g = GLYPH.indexOf(ch);
    if (g < 0) return;
    for (let i = 0; i < COUNT; i++)
      if (glyphOf[i] === g) poke((i % GW) - (GW - 1) / 2, Math.floor(i / GW) - (GH - 1) / 2, 0.45, 1.15, 1.5);
  };
  const DOOR: Record<string, number> = {
    WARDLUME: 1,
    SLOP: 2,
    SENSEI: 2,
    KNOWIT: 3,
    PILOT: 4,
    LENSKART: 5,
    ANDROID: 5,
    HIRE: 6,
    HELLO: 6,
  };
  let goT = 0;
  const spell = (s: string) => {
    clearTimeout(goT);
    word = s
      .toUpperCase()
      .replace(/[^A-Z0-9?!+&]/g, "")
      .slice(0, tall ? 6 : 9);
    wordT = performance.now();
    heroMask = word ? WORD(word) : NAME;
    if (word in DOOR) goT = window.setTimeout(() => go(DOOR[word]), 1100);
  };
  addEventListener(
    "keydown",
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const one = e.key.length === 1 && e.key !== " ";
      if (locked() && one) {
        touches++;
        poke((Math.random() - 0.5) * 34, Math.random() * 16 - 4, 1.4, -1.3);
        return;
      }
      if (one) {
        glyphHit(e.key.toUpperCase());
        if (cur < 0.3 && document.activeElement !== $("word")) spell(word + e.key);
      } else if (e.key === "Backspace" && word && document.activeElement !== $("word")) {
        e.preventDefault();
        spell(word.slice(0, -1));
      }
    },
    { signal },
  );
  $("word").addEventListener(
    "input",
    () => {
      const v = $("word").value;
      if (v) glyphHit(v[v.length - 1].toUpperCase());
      spell(v);
    },
    { signal },
  );
  const touch = !matchMedia("(hover:hover)").matches;
  const hint = () => {
    let h = "";
    if (sec === 0)
      h =
        cur > 0.35
          ? ""
          : tall || touch
            ? `<button type="button" id="tw">${hints.typeNameTouch}</button>`
            : word
              ? hints.typing
              : hints.typeName;
    else if (sec === 1)
      h = locked() ? (touches ? hints.stopped(touches) : touch ? hints.lockedTouch : hints.locked) : "";
    else if (sec === 4)
      h = stopNow === 5 && cur % 1 > 0.14 && story(cur).n < 4 ? (touch ? hints.enableTouch : hints.enable) : "";
    if ($("say").innerHTML !== h) {
      $("say").innerHTML = h;
      const b = $("tw");
      if (b)
        b.onclick = () => {
          $("word").value = "";
          $("word").focus();
        };
    }
  };
  const rows = document.querySelectorAll("#list [data-i]"),
    choose = (i: number) => {
      if (pick === i) return;
      pick = i;
      rows.forEach((b, k) => b.classList.toggle("on", k === i));
    };
  rows.forEach((b, k) => b.classList.toggle("on", !k));
  ["pointerover", "focusin"].forEach((n) =>
    $("list").addEventListener(
      n,
      (e) => {
        const b = (e.target as Element).closest<HTMLElement>("[data-i]");
        if (b) choose(+b.dataset.i!);
      },
      { signal },
    ),
  );
  $("list").addEventListener(
    "click",
    (e) => {
      const b = (e.target as Element).closest<HTMLElement>("button[data-i]");
      if (b) choose(+b.dataset.i!);
    },
    { signal },
  );
  const go = (i: number) => toStop(DOORS[i]);
  $("home").addEventListener(
    "click",
    (e) => {
      e.preventDefault();
      $("word").value = "";
      spell("");
      go(0);
    },
    { signal },
  );
  const jump = document.querySelectorAll<HTMLElement>("#jump button");
  jump.forEach((b) => b.addEventListener("click", () => go(+b.dataset.j!), { signal }));
  document.body.classList.add("live");

  /* ---------- frame ---------- */
  /* target x,y,z, distance, azimuth, elevation */
  const TOP = tall
    ? { hero: [0, -12, 0, 103, -3, 50], job: [0, -17, 0, 104, 2, 54], end: [0, -12, 0, 103, 3, 50] }
    : { hero: [-1, -8.5, 0, 108, -9.5, 47], job: [-18, -5, 0, 122, 5, 52], end: [0, -7.5, 0, 104, 9, 47] };
  const LOW = (s: Screen | null): View => {
    const H = s ? s.H : 26;
    return tall
      ? [0, Y0, H / 2 - 22.5, 154, 0, 24]
      : s === CRATE || s === HOVER
        ? [-13.5, Y0, 8.2, 114, -2, 19]
        : s === SLOP
          ? [-11, Y0, 8.6, 104, 4, 19]
          : s === KNOW
            ? [-8.5, Y0, 8.4, 106, -4, 19]
            : s === PILOT
              ? [-11, Y0, 8.6, 106, 4, 20]
              : [-7.5, Y0, 7.6, 105, -4, 19];
  };
  let first = true,
    last = performance.now(),
    acc = 0,
    tick = 0,
    slow = 0,
    frames = 0,
    sway = [0, 0],
    lowNow = 0,
    scrNow = 0,
    asked = 0,
    camNow: View | null = null,
    lastRise = 0,
    soaked = 0,
    hush = 0,
    voice = 0,
    wiz = 0,
    lite = 0,
    hello = true;
  const GLOW: Record<number, number[]> = {
      0: [1, 0.56, 0.2],
      1: [0.12, 0.95, 0.46],
      2: [1, 0.3, 0.1],
      3: [1, 0.7, 0.2],
      4: [0.6, 0.7, 1],
      5: [0, 0, 0],
      6: [1, 0.42, 0.1],
    },
    glowNow: [number, number, number] = [1, 0.56, 0.2];
  const flag = (id: string, on: boolean) => $(id).setAttribute("aria-hidden", on ? "false" : "true"),
    ease = (a: number, b: number, k: number) => a + (b - a) * k;
  /* how often this browser draws at all: a low battery can halve it, and that is no reason to lower the picture quality */
  const cadence = () =>
    new Promise<number>((r) => {
      const a: number[] = [];
      let l = 0;
      const k = (n: number) => {
        if (l) a.push(n - l);
        l = n;
        if (a.length < 9) requestAnimationFrame(k);
        else r(a.sort((x, y) => x - y)[4] / 1000);
      };
      requestAnimationFrame(k);
    });
  let beat = 1 / 60,
    seen = -1e9;
  function frame(n: number) {
    const dt = Math.min(0.05, (n - last) / 1000);
    last = n;
    const K = (v: number) => (first || calm ? 1 : 1 - Math.exp(-v * dt));
    steer(n, dt, first);
    if (stopNow !== (stopNow = goal ?? at_)) prepare(stopNow);
    cur = point(play);
    const s = story(cur),
      u = U,
      i = Math.min(6, Math.floor(cur)),
      p = cur - i;
    s.low = lowNow = ease(lowNow, s.low, K(12));
    scrNow = ease(scrNow, s.scr, K(10));
    if (!s.scr && scrNow < 0.002) scrNow = 0;
    s.scr = scrNow;
    asked = i === 2 ? asked + dt : 0;
    if (i !== sec || first) {
      sec = i;
      if (i !== 4) hand = 0;
      if (i !== 1) touches = 0;
      jump.forEach((b) => b.setAttribute("aria-current", String(+b.dataset.j! === i)));
    }
    hint();
    pins.forEach((e, k) => {
      const L = secs.length - 1,
        r = k !== i ? 0 : k === L ? 1 : (k ? ss(0.03, 0.13, p) : 1) * (1 - (k ? ss(0.86, 0.95, p) : ss(0.24, 0.46, p)));
      e.style.opacity = String(r);
      e.style.visibility = r < 0.02 ? "hidden" : "visible";
    });
    /* which screen is standing */
    const want = s.show;
    if (now_ !== want) {
      riseNow = ease(riseNow, 0, K(9));
      if (riseNow < 0.03 || !now_) {
        if (now_) {
          now_.g.visible = false;
          now_.vid?.pause();
        }
        now_ = want;
        riseNow = 0;
        if (now_) {
          now_.g.visible = true;
          soak(now_);
        }
      }
    } else riseNow = ease(riseNow, s.rise, K(8));
    lockNow = ease(lockNow, s.lock, K(9));
    if (s.lock === 0 && lockNow < 0.004) lockNow = 0;
    const dr = riseNow - lastRise;
    lastRise = riseNow;
    if (now_) {
      const H = now_.H,
        w = now_.W;
      if (Math.abs(dr) > 0.002 && riseNow > 0.01 && riseNow < 0.9 && !calm)
        for (let x = -w / 2; x <= w / 2; x += 3) poke(x, Y0 - 1.8, 1.8, clamp(-dr * 7, -0.5, 0.5), 0.05);
      const L = level(-w * 0.35),
        R = level(w * 0.35),
        b = calm ? 0 : 1;
      now_.g.position.set(0, Y0, 1 - (1 - riseNow) * (H + 5) + (L + R) * 0.35 * b);
      now_.g.rotation.set(
        Math.PI / 2 - LEAN,
        0,
        ease(now_.g.rotation.z, clamp(((R - L) / w) * 0.9, -0.03, 0.03) * b, 0.15),
      );
      u.uDs.value.set(w, H);
      u.uDz.value = now_.g.position.z;
      halo.position.set(0, Y0 + 2.4 + (Math.sin(LEAN) * H) / 2, now_.g.position.z + (Math.cos(LEAN) * H) / 2);
      const v = now_.vid;
      if (v) {
        if (v.paused && riseNow > 0.05 && !calm) v.play().catch(() => {});
        if (now_ === WARD) {
          const t = v.currentTime;
          if (s.lock > 0.15 && t < 6.5) v.currentTime = 6.6;
          else if (s.lock < 0.1 && t > 4.7) v.currentTime = 0.4;
          else if (t > 20) v.currentTime = 8;
        }
      }
      if ((soaked += dt) > 0.066) {
        soaked = 0;
        if (v || now_ === PILOT) soak(now_);
      }
    }
    pilotFace.material.color.setScalar(mix(0.62, 1, lite));
    halo.visible = !!now_ && riseNow > 0.01;
    u.uLum.value = now_ ? riseNow * now_.gain * mix(1, 0.35, lite) : 0;
    u.uDip.value = now_ ? ss(0.05, 0.5, riseNow) : 0;
    /* Permission Pilot: every grant lets in more daylight */
    const wn = s.n;
    if (cur > 4 && cur < 5 && wn !== wiz) {
      wiz = wn;
      wizard(wn);
      if (wn) poke(0, Y0 - 3, 4, -1.8);
    }
    turn(s.want, s.lim, now_ ? 0 : sec === 5 || sec === 6 ? -8 : 0, now_ ? Y0 : -4, dt, hello ? 0.62 : 1.05);
    if (W_.b[0] !== BLANK && W_.q >= 1) hello = false;
    u.uQ.value = W_.q;
    u.uO.value.copy(W_.o);
    u.uMA.value = W_.a[0];
    u.uMB.value = W_.b[0];
    u.uNA.value = W_.a[1];
    u.uNB.value = W_.b[1];
    lite = mix(W_.a[1], W_.b[1], ss(0.1, 0.95, W_.q));
    document.body.classList.toggle("lite", lite > 0.5);
    /* Know It: the sea is loud until the answer lands */
    const kt = KNOW.vid && !calm ? KNOW.vid.currentTime : p > 0.45 ? 9 : 0,
      loudSea = now_ === KNOW && kt < 6.8;
    hush = ease(hush, loudSea && riseNow > 0.4 ? 1 : 0, K(loudSea ? 3 : 2));
    if (loudSea && riseNow > 0.5 && !calm && Math.random() < dt * 16)
      poke(
        (Math.random() - 0.5) * 56,
        Y0 - 3 - Math.random() * 30,
        1 + Math.random() * 1.6,
        (Math.random() - 0.5) * 2.6,
        0.12,
      );
    /* Slop Sensei speaks: its voice runs out through the keys */
    if (now_ === SLOP && riseNow > 0.8 && s.scr < 0.2 && !calm && (voice -= dt) < 0) {
      voice = 0.16 + Math.random() * 0.3;
      const a = -(0.35 + Math.random() * 0.75);
      for (let x = -9; x <= 9; x += 3) poke(x, Y0 - 3, 1.5, a * (1 - Math.abs(x) / 14), 0.05);
    }
    /* Wardlume: the agent types, locked or not */
    if (now_ === WARD && riseNow > 0.7 && !calm && (tick += dt) > 0.085) {
      tick = 0;
      if (Math.random() < 0.8) {
        const x = Math.round((Math.random() - 0.5) * 30) + 0.5,
          y = Math.round(Y0 - 3 - Math.random() * 20) + 0.5;
        poke(x, y, 0.42, locked() ? 0 : -0.7, 1.35);
      }
    }
    flag("ward-0", !locked());
    flag("ward-1", locked());
    flag("slop-0", asked < 3.2);
    flag("slop-1", asked >= 3.2);
    flag("know-0", loudSea || now_ !== KNOW);
    flag("know-1", !loudSea && now_ === KNOW);
    $("veil").style.opacity = String(mix(0.3, 1, s.low));
    u.uScr.value = s.scr * 1.02;
    door.visible = s.scr > 0.01;
    lamp.intensity = s.scr * 1100;
    u.uLock.value = lockNow * 96;
    glass.visible = lockNow > 0.004;
    u.uFar.value = s.low;
    const G = GLOW[sec];
    for (let k = 0; k < 3; k++) glowNow[k] = ease(glowNow[k], G[k] * (sec === 4 ? 1 - lite : 1), K(4));
    u.uGlow.value.set(...glowNow);
    const idle = mix(1, 0.42, s.low) + hush * 1.5;
    u.uIdle.value = calm ? 0 : ease(u.uIdle.value, idle * (lite > 0.5 && sec < 6 ? 0.5 : 1), K(3));
    if (!calm) u.uT.value += dt * (1 + hush * 0.8);
    matl.envMapIntensity = mix(mix(0.85, 0.22, s.low), 0.72, lite);
    sun.intensity = mix(mix(3.5, 0.6, s.low) + s.scr * 1.2, 3.5, lite);
    const bg = lite * mix(0.4, 0.6, s.low);
    u.uBg.value.set(mix(0.0028, bg, lite), mix(0.0031, bg * 0.975, lite), mix(0.004, bg * 0.91, lite));
    sky.setRGB(...u.uBg.value.toArray());
    back.material.color.setScalar(mix(0.002, 0.2, lite));
    /* pointer stirs the pool */
    if (ptr.on && ptr.moved && !calm) {
      const c = onShow(ptr.x, ptr.y) ? null : at(ptr.x, ptr.y);
      if (c && Math.abs(c[0]) < GW / 2 && Math.abs(c[1]) < GH / 2) {
        if (lastCell) {
          const dx = c[0] - lastCell[0],
            dy = c[1] - lastCell[1],
            L = Math.hypot(dx, dy);
          if (L < 40) {
            const m = Math.min(10, Math.ceil(L / 1.2));
            for (let z = 1; z <= m; z++)
              poke(
                lastCell[0] + (dx * z) / m,
                lastCell[1] + (dy * z) / m,
                locked() ? 1 : 1.5,
                (locked() ? -0.16 : -0.2) * Math.min(1.6, L + 0.2),
                locked() ? 0 : 0.03,
              );
          }
        }
        lastCell = c;
      } else lastCell = null;
      ptr.moved = false;
    }
    acc += dt;
    let st = 0;
    while (acc > STEP && st < 3) {
      pool((locked() ? 0.978 : 0.955) ** (2 / RES));
      acc -= STEP;
      st++;
    }
    if (st && still < 90) push();
    if (word && n - wordT > 9000) {
      $("word").value = "";
      spell("");
    }
    /* camera */
    const hi = (sec === 5 && !s.show) || (sec === 5 && cur % 1 < 0.78) ? TOP.job : cur > 4.5 ? TOP.end : TOP.hero,
      lo = LOW(now_ || want),
      e = ss(0, 1, s.low),
      c = hi.map((v, k) => mix(v, lo[k], e));
    c[5] -= Math.sin(e * Math.PI) * (tall ? 3 : 6);
    if (s.scr) ((c[3] -= s.scr * (tall ? 0 : 5)), (c[5] += s.scr * 5));
    camNow = camNow && !first ? camNow.map((v, k) => ease(v, c[k], K(7))) : c;
    const mx = ptr.on ? ptr.x / vw - 0.5 : 0,
      my = ptr.on ? ptr.y / vh - 0.5 : 0;
    sway[0] = ease(sway[0], mx, K(3));
    sway[1] = ease(sway[1], my, K(3));
    const q = camNow.slice();
    if (!tall && vh < 480 && s.low > 0) {
      q[0] -= s.low * (sec === 5 ? 11 : 5);
      q[3] += s.low * (sec === 5 ? 22 : 12);
    }
    const az = ((q[4] + sway[0] * 6 + (calm ? 0 : Math.sin(n * 0.00023) * 0.8)) * Math.PI) / 180,
      el = ((q[5] - sway[1] * 3) * Math.PI) / 180,
      D = q[3] * (tall ? 1 : Math.max(1, 1.6 / (vw / vh)));
    cam.position.set(
      q[0] + Math.sin(az) * Math.cos(el) * D,
      q[1] - Math.cos(az) * Math.cos(el) * D,
      q[2] + Math.sin(el) * D,
    );
    cam.lookAt(q[0], q[1], q[2]);
    lens.uniforms.f.value = mix(0.8, 0.9, s.low) * (tall ? 0.6 : 1);
    lens.uniforms.lo.value = s.low;
    lens.uniforms.t.value = calm ? 0 : (n % 1000) / 1000;
    lens.uniforms.lt.value = lite;
    bloom.strength = mix(0.42, 0.05, lite);
    v3.set(0, 2, -1.8).project(cam);
    lens.uniforms.gp.value.set(v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5);
    lens.uniforms.ga.value = ss(0.1, 0.7, s.scr);
    comp.render();
    first = false;
    if (++frames > 20 && dt > Math.max(0.026, beat * 1.35)) slow += dt > 0.04 ? 3 : 1;
    else if (slow > 0) slow -= 0.3;
    if (slow > (lean ? 20 : 45) && (dpr > 0.8 || bloom.enabled)) {
      slow = 0;
      if (n - seen > 3e4) {
        ren.setAnimationLoop(null);
        cadence().then((b) => {
          if (signal.aborted) return;
          beat = b;
          seen = last = performance.now();
          ren.setAnimationLoop(frame);
        });
      } else {
        if (dpr > 0.8) {
          dpr = Math.max(0.8, dpr * 0.8);
          size();
        } else {
          bloom.enabled = false;
          sun.castShadow = false;
        }
      }
    }
  }
  dpr = Math.min(devicePixelRatio, lean ? 1.4 : tall ? 1.8 : 1.6);
  size();
  addEventListener("resize", size, { signal });
  let wait = 0;
  addEventListener(
    "resize",
    () => {
      clearTimeout(wait);
      wait = window.setTimeout(() => {
        if (signal.aborted || shape() === SHAPE || document.activeElement === $("word")) return;
        onReshape(goal ?? at_);
      }, 200);
    },
    { signal },
  );
  hint();
  /* let the graphics chip get ready without freezing the page */
  await ren.compileAsync(sc, cam);
  if (signal.aborted) return;
  last = performance.now();
  ren.setAnimationLoop(frame);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      document.body.classList.add("ready");
      prepare(stopNow);
    }),
  );
}
