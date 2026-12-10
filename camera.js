import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const zUpToYUp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

function framePose(calibration) {
  const position = new THREE.Vector3(...calibration.position).applyQuaternion(zUpToYUp);
  let rotation;
  if (calibration.quat) {
    const [w, x, y, z] = calibration.quat;
    rotation = new THREE.Quaternion(x, y, z, w).normalize();
  } else {
    const x = new THREE.Vector3().fromArray(calibration.xyaxes).normalize();
    const y = new THREE.Vector3().fromArray(calibration.xyaxes, 3);
    const z = new THREE.Vector3().crossVectors(x, y).normalize();
    y.crossVectors(z, x);
    rotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
  return {position, rotation: rotation.premultiply(zUpToYUp)};
}

function setFrustum(camera, bounds) {
  const n = camera.near;
  camera.projectionMatrix.makePerspective(bounds.left*n, bounds.right*n, bounds.top*n, bounds.bottom*n, n, camera.far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

function angularRadius(radius, k) {
  let theta = radius;
  for (let i = 0; i < 7; i++) {
    const t2 = theta * theta;
    theta -= (theta * (1 + k * t2) - radius) / (1 + 3 * k * t2);
  }
  return theta;
}

// The stored polynomial maps ray angle to video radius. Invert it for both
// the output image and picking, using a wider undistorted intermediate image.
function raySlopes(u, v, calibration) {
  const x = (u - calibration.cx) / calibration.fx;
  const y = (calibration.cy - v) / calibration.fy;
  const radius = Math.hypot(x, y);
  const scale = calibration.radial === undefined || radius === 0
    ? 1 : Math.tan(angularRadius(radius, calibration.radial)) / radius;
  return new THREE.Vector2(x * scale, y * scale);
}

class WideLens {
  constructor(entry, mainCamera) {
    const c = entry.camera;
    const corners = [[0, 0], [0, entry.height], [entry.width, 0], [entry.width, entry.height]]
      .map(([x, y]) => raySlopes(x, y, c));
    this.bounds = {
      left: Math.min(...corners.map(p => p.x)), right: Math.max(...corners.map(p => p.x)),
      bottom: Math.min(...corners.map(p => p.y)), top: Math.max(...corners.map(p => p.y))
    };
    this.scaleX = (this.bounds.right - this.bounds.left) * c.fx / entry.width;
    this.scaleY = (this.bounds.top - this.bounds.bottom) * c.fy / entry.height;
    this.camera = mainCamera.clone();
    setFrustum(this.camera, this.bounds);
    this.target = new THREE.WebGLRenderTarget(1, 1, {type: THREE.HalfFloatType});
    this.screen = new THREE.Scene();
    this.screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.material = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        image: {value: this.target.texture}, frameSize: {value: new THREE.Vector2(entry.width, entry.height)},
        center: {value: new THREE.Vector2(c.cx, c.cy)}, focal: {value: new THREE.Vector2(c.fx, c.fy)},
        radial: {value: c.radial},
        bounds: {value: new THREE.Vector4(this.bounds.left, this.bounds.bottom, this.bounds.right, this.bounds.top)}
      },
      vertexShader: `
        varying vec2 screenUv;
        void main() {
          screenUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: `
        varying vec2 screenUv;
        uniform sampler2D image;
        uniform vec2 frameSize, center, focal;
        uniform vec4 bounds;
        uniform float radial;
        void main() {
          vec2 p = (screenUv * frameSize - vec2(center.x, frameSize.y - center.y)) / focal;
          float r = length(p);
          float theta = r;
          for (int i = 0; i < 7; i++) {
            float t2 = theta * theta;
            theta -= (theta * (1.0 + radial*t2) - r) / (1.0 + 3.0*radial*t2);
          }
          vec2 slope = p * (r > 0.000001 ? tan(theta) / r : 1.0);
          gl_FragColor = texture2D(image, (slope - bounds.xy) / (bounds.zw - bounds.xy));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.screen.add(this.quad);
  }
  resize(width, height) {
    const w = width * this.scaleX, h = height * this.scaleY;
    const ratio = Math.min(1, 2048 / w, 1536 / h);
    this.target.setSize(Math.max(1, Math.ceil(w*ratio)), Math.max(1, Math.ceil(h*ratio)));
  }
  render(renderer, scene, camera) {
    this.camera.position.copy(camera.position);
    this.camera.quaternion.copy(camera.quaternion);
    renderer.setRenderTarget(this.target);
    renderer.render(scene, this.camera);
    renderer.setRenderTarget(null);
    renderer.render(this.screen, this.screenCamera);
  }
  dispose() {
    this.target.dispose();
    this.quad.geometry.dispose();
    this.material.dispose();
  }
}

function studioLight() {
  const width = 128, height = 64;
  const pixels = new Float32Array(width*height*4);
  for (let row = 0; row < height; row++) {
    const latitude = (row / height - 0.5) * Math.PI;
    for (let col = 0; col < width; col++) {
      const longitude = col / width * 2 * Math.PI;
      const top = Math.max(0, Math.sin(latitude));
      const softbox = 2 * Math.max(0, Math.cos(longitude - 1.4))**12 * Math.exp(-((latitude - 0.87)**2) / 0.04);
      const fill = 0.21 + 0.55*top + softbox;
      pixels.set([fill, fill*0.99, fill*0.98, 1], (row*width + col)*4);
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function disposeModel(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set(), bitmaps = new Set();
  root.traverse(obj => {
    if (obj.geometry) geometries.add(obj.geometry);
    for (const mat of [].concat(obj.material ?? [])) {
      materials.add(mat);
      for (const value of Object.values(mat)) if (value?.isTexture) textures.add(value);
    }
  });
  for (const t of textures) {
    if (t.source?.data?.close) bitmaps.add(t.source.data);
    t.dispose();
  }
  for (const b of bitmaps) b.close();
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

export class SceneView {
  constructor(container, entry) {
    this.entry = entry;
    this.abort = new AbortController();
    this.renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, powerPreference: 'high-performance'});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.transmissionResolutionScale = 0.5;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc7cbd0);
    this.scene.environment = studioLight();
    const key = new THREE.DirectionalLight(0xfff8ef, 1.6);
    key.position.set(-1.5, 3, 1.4);
    this.scene.add(key, new THREE.HemisphereLight(0xfffbf3, 0xaeb6bf, 0.8));
    const c = entry.camera;
    this.pose = framePose(c);
    this.frustum = {left: -c.cx/c.fx, right: (entry.width-c.cx)/c.fx,
      top: c.cy/c.fy, bottom: -(entry.height-c.cy)/c.fy};
    this.camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2*Math.atan(entry.height/(2*c.fy))), entry.width/entry.height, 0.003, 100);
    this.camera.up.set(0, 1, 0).applyQuaternion(this.pose.rotation);
    setFrustum(this.camera, this.frustum);
    if (c.radial !== undefined) this.wide = new WideLens(entry, this.camera);
    this.stage = document.createElement('div');
    Object.assign(this.stage.style, {position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', overflow: 'hidden'});
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    const canvas = this.renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    canvas.setAttribute('aria-label', entry.title + '三维视图');
    this.stage.append(canvas);
    this.overlay = new Image();
    this.overlay.src = entry.frame;
    this.overlay.alt = '';
    this.overlay.draggable = false;
    this.overlay.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0';
    this.stage.append(this.overlay);
    container.append(this.stage);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.minDistance = 0.015;
    this.controls.maxDistance = 15;
    this.controls.addEventListener('change', () => { this.dirty = true; });
    this.resetCamera();
    const resize = () => {
      if (this.disposed) return;
      const aspect = entry.width/entry.height;
      const w = Math.max(1, Math.min(container.clientWidth, container.clientHeight*aspect));
      const h = w/aspect;
      this.stage.style.width = w + 'px';
      this.stage.style.height = h + 'px';
      this.renderer.setSize(Math.round(w), Math.round(h), false);
      const ratio = this.renderer.getPixelRatio();
      this.wide?.resize(w*ratio, h*ratio);
      this.dirty = true;
    };
    this.observer = new ResizeObserver(resize);
    this.observer.observe(container);
    resize();
  }
  resetCamera() {
    const {position, rotation} = this.pose;
    this.camera.position.copy(position);
    this.camera.quaternion.copy(rotation);
    this.controls.target.set(0, 0, -this.entry.camera.orbitDistance).applyQuaternion(rotation).add(position);
    this.controls.update();
    this.camera.updateMatrixWorld();
    this.dirty = true;
  }
  pointerNDC(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const {width, height, camera} = this.entry;
    const slope = raySlopes((event.clientX-rect.left)*width/rect.width, (event.clientY-rect.top)*height/rect.height, camera);
    return new THREE.Vector2(2*(camera.fx*slope.x+camera.cx)/width-1, 1-2*(camera.cy-camera.fy*slope.y)/height);
  }
  setFrameOverlay(opacity) { this.overlay.style.opacity = String(THREE.MathUtils.clamp(opacity, 0, 1)); }
  render() {
    if (this.disposed || (this.staticModel && !this.dirty)) return;
    if (this.wide) this.wide.render(this.renderer, this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
    this.dirty = false;
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.abort.abort();
    this.controls.dispose();
    this.observer.disconnect();
    if (this.staticModel) disposeModel(this.staticModel);
    this.scene.environment.dispose();
    this.wide?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.stage.remove();
  }
}

export async function loadReconstruction(view, entry) {
  const response = await fetch(entry.glb, {signal: view.abort.signal});
  if (!response.ok) throw new Error('GLB 读取失败（HTTP ' + response.status + '）');
  const data = await response.arrayBuffer();
  const gltf = await new GLTFLoader().parseAsync(data, new URL('.', response.url).href);
  if (view.disposed) { disposeModel(gltf.scene); return; }
  view.staticModel = gltf.scene;
  view.scene.add(gltf.scene);
  view.dirty = true;
  view.render();
  return gltf.scene;
}
