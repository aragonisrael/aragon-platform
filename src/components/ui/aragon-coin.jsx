import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

const GOLD = { rim: '#f4d27a', face: '#8f6a1e', emblem: '#fff4cf', glow: '#ffc940' };

// פסגת הלוגו של אראגון, מחולצת כתבליט על המטבע.
const EMBLEM =
  'M4 20 L12 3.5 L20 20 H15.2 L12 13.2 L8.8 20 Z';

const RIM_PROFILE = [
  [0.79, 0.05], [0.8, 0.084], [0.826, 0.108], [0.862, 0.116], [0.94, 0.116], [0.976, 0.105], [0.995, 0.08], [1, 0.044],
  [1, -0.044], [0.995, -0.08], [0.976, -0.105], [0.94, -0.116], [0.862, -0.116], [0.826, -0.108], [0.8, -0.084], [0.79, -0.05],
];

function makeEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x1b1c20);
  const trash = [];
  const panel = (w, h, power, pos, color = 0xffffff) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
    trash.push(geo, mat);
  };
  panel(22, 12, 7, [0, 14, 4]);
  panel(3, 16, 12, [-14, 2, 8], 0xfff1e2);
  panel(3, 16, 9, [14, 3, 7], 0xe4eeff);
  panel(10, 7, 2.2, [-7, 5, 16]);
  panel(7, 6, 5, [8, 8, 15]);
  panel(1, 12, 9, [1.5, 4, 17]);
  panel(26, 8, 2.6, [0, 6, -15]);
  panel(40, 40, 0.5, [0, -10, 0]);
  const target = pmrem.fromScene(env, 0.03);
  trash.forEach((item) => item.dispose());
  pmrem.dispose();
  return target;
}

function emblemGeometry(d) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d.replace(/"/g, '')}"/></svg>`);
  const shapes = data.paths.flatMap((path) => path.toShapes(true));
  if (!shapes.length) return null;
  const box = new THREE.Box2();
  shapes.forEach((shape) => shape.getPoints(8).forEach((point) => box.expandByPoint(point)));
  const size = box.getSize(new THREE.Vector2());
  const scale = 1.16 / Math.max(size.x, size.y, 1e-6);
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: 0.15 / scale,
    bevelEnabled: true,
    bevelThickness: 0.028 / scale,
    bevelSize: 0.02 / scale,
    bevelOffset: -0.012 / scale,
    bevelSegments: 5,
    curveSegments: 28,
  });
  geo.rotateX(Math.PI);
  geo.scale(scale, scale, scale);
  geo.center();
  return geo;
}

function glowTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const halo = ctx.createRadialGradient(c, c, 0, c, c, c);
  halo.addColorStop(0, 'rgba(255,255,255,.95)');
  halo.addColorStop(0.3, 'rgba(255,255,255,.5)');
  halo.addColorStop(0.55, 'rgba(255,255,255,.14)');
  halo.addColorStop(0.8, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);
  ctx.filter = 'blur(3px)';
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function unicornMark(src, done) {
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] < 18 && data[i + 1] < 18 && data[i + 2] < 18) data[i + 3] = 0;
    }
    context.putImageData(pixels, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    done(texture);
  };
  image.src = src;
}

function createScene(mount, emblemSrc) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:pan-y';
  mount.appendChild(canvas);

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  const envTarget = makeEnvironment(renderer);
  scene.environment = envTarget.texture;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 0.15, 6.2);
  camera.lookAt(0, 0, 0);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 5, 6);
  scene.add(key);
  const neon = new THREE.PointLight(0xffffff, 26, 9, 2);
  neon.position.set(0, 0.1, -1.4);
  scene.add(neon);

  const trash = [envTarget];
  const keep = (item) => {
    trash.push(item);
    return item;
  };

  const rimGeo = keep(new THREE.LatheGeometry(RIM_PROFILE.map(([x, y]) => new THREE.Vector2(x, y)), 128));
  const faceGeo = keep(new THREE.CylinderGeometry(0.805, 0.805, 0.1, 96));
  const grooveGeo = keep(new THREE.TorusGeometry(0.69, 0.012, 12, 96));
  const emblemGeo = emblemGeometry(EMBLEM);
  if (emblemGeo) keep(emblemGeo);

  const rimMat = keep(new THREE.MeshPhysicalMaterial({ color: GOLD.rim, metalness: 1, roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }));
  const faceMat = keep(new THREE.MeshPhysicalMaterial({ color: GOLD.face, metalness: 1, roughness: 0.46 }));
  const emblemMat = keep(new THREE.MeshPhysicalMaterial({ color: GOLD.emblem, metalness: 0.85, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 }));

  const group = new THREE.Group();
  const tilt = new THREE.Group();
  const spin = new THREE.Group();
  group.add(tilt);
  tilt.add(spin);

  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.rotation.x = Math.PI / 2;
  spin.add(rim, face);
  [1, -1].forEach((side) => {
    const groove = new THREE.Mesh(grooveGeo, rimMat);
    groove.position.z = side * 0.05;
    spin.add(groove);
    if (emblemSrc || !emblemGeo) return;
    const emblem = new THREE.Mesh(emblemGeo, emblemMat);
    emblem.position.z = side * 0.1;
    if (side < 0) emblem.rotation.y = Math.PI;
    spin.add(emblem);
  });
  let cancelled = false;
  if (emblemSrc) {
    unicornMark(emblemSrc, (texture) => {
      if (cancelled) {
        texture.dispose();
        return;
      }
      keep(texture);
      const markMat = keep(new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
      const markGeo = keep(new THREE.PlaneGeometry(1.22, 1.22));
      [1, -1].forEach((side) => {
        const mark = new THREE.Mesh(markGeo, markMat);
        mark.position.z = side * 0.09;
        if (side < 0) mark.rotation.y = Math.PI;
        spin.add(mark);
      });
    });
  }
  group.scale.setScalar(1.22);
  scene.add(group);

  const glowTex = keep(glowTexture());
  const glowMat = keep(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9, color: GOLD.glow }));
  const glow = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), glowMat);
  glow.position.set(0, 0, -3.2);
  glow.scale.setScalar(6.2);
  glow.visible = false;
  scene.add(glow);
  neon.color.set(GOLD.glow);

  const pointer = { x: 0, y: 0, inside: false };
  const ndc = new THREE.Vector2();
  let spinAt = -10;
  const locate = (event) => {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    pointer.x = ndc.x;
    pointer.y = ndc.y;
  };
  const onMove = (event) => {
    locate(event);
    pointer.inside = true;
  };
  const onLeave = () => {
    pointer.inside = false;
  };
  const onDown = () => {
    spinAt = elapsed;
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerdown', onDown);

  let last = performance.now();
  let elapsed = 0;
  let tiltX = 0;
  let tiltY = 0;
  let raf = 0;
  let running = false;

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const time = performance.now();
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    elapsed += dt;
    const ease = (k) => 1 - Math.exp(-dt * k);
    tiltX += ((pointer.inside ? pointer.y : 0) - tiltX) * ease(6);
    tiltY += ((pointer.inside ? pointer.x : 0) - tiltY) * ease(6);

    group.position.y = Math.sin(elapsed * 1.1) * 0.05 * (calm ? 0 : 1);
    tilt.rotation.set(-0.16 - tiltX * 0.3, -0.42 + tiltY * 0.38, -0.16);
    const spinP = Math.min(1, (elapsed - spinAt) / 1.15);
    const burst = calm ? 0 : (1 - (1 - spinP) ** 3) * Math.PI * 2;
    const idle = calm ? 0 : elapsed * 0.55;
    spin.rotation.y = idle + burst + Math.sin(elapsed * 0.8) * 0.14 * (calm ? 0 : 1);
    spin.rotation.x = Math.cos(elapsed * 0.65) * 0.05 * (calm ? 0 : 1);
    glowMat.opacity = 0.78 + Math.sin(elapsed * 1.7) * 0.1 * (calm ? 0 : 1);
    glow.scale.setScalar(6.2 + Math.sin(elapsed * 1.7) * 0.15 * (calm ? 0 : 1));
    renderer.render(scene, camera);
  };

  const start = () => {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  const resize = () => {
    const w = mount.clientWidth || 1;
    const h = mount.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(mount);
  resize();
  const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { threshold: 0.05 });
  io.observe(mount);
  start();

  return () => {
    cancelled = true;
    stop();
    ro.disconnect();
    io.disconnect();
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('pointerdown', onDown);
    trash.forEach((item) => item.dispose());
    renderer.dispose();
    canvas.remove();
  };
}

export default function AragonCoin({ emblemSrc } = {}) {
  const mount = useRef(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return undefined;
    return createScene(el, emblemSrc);
  }, [emblemSrc]);

  return <div ref={mount} className="aragon-coin-mount" aria-hidden="true" />;
}
