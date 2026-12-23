import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const color = value => new THREE.Color().setRGB(value[0], value[1], value[2]);

function surfaceTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const image = context.createImageData(128, 128);
  let seed = 9173 + kind * 7919;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      let value = 205 + random() * 45;
      if (kind === 1) {
        const row = Math.floor(y / 32);
        const edgeX = (x + (row % 2) * 32) % 64;
        if (y % 32 < 2 || edgeX < 2) value *= .62;
        value *= .94 + Math.sin(y * .19) * .04;
      } else if (kind === 2) {
        if (x % 32 < 2 || y % 32 < 2 || Math.abs(x - y) < 2) value *= .68;
        value *= .9 + Math.sin(x * .42) * .08;
      } else if (kind === 3) {
        value *= .86 + random() * .14;
      } else if (kind === 8) {
        value *= .75 + Math.sin(x * .16) * Math.sin(y * .23) * .2;
      }
      const offset = (y * 128 + x) * 4;
      image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = value;
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

class GeometryBatch {
  constructor(scene, materials, shadows) {
    this.scene = scene;
    this.materials = materials;
    this.shadows = shadows;
    this.entries = new Map();
  }

  setData(data) {
    const counts = new Map();
    for (let i = 9; i < data.length; i += 10) {
      const kind = Math.round(data[i]);
      if (kind !== 5) counts.set(kind, (counts.get(kind) || 0) + 1);
    }
    for (const entry of this.entries.values()) entry.dataCount = 0;
    for (const [kind, count] of counts) {
      let entry = this.entries.get(kind);
      if (!entry || entry.capacity < count) {
        if (entry) {
          this.scene.remove(entry.mesh);
          entry.geometry.dispose();
        }
        const capacity = Math.max(256, Math.ceil(count * 1.25));
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(capacity * 3);
        const normals = new Float32Array(capacity * 3);
        const colors = new Float32Array(capacity * 3);
        const uvs = new Float32Array(capacity * 2);
        const usage = THREE.DynamicDrawUsage;
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(usage));
        geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3).setUsage(usage));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3).setUsage(usage));
        geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2).setUsage(usage));
        const mesh = new THREE.Mesh(geometry, this.materials(kind, true));
        mesh.castShadow = this.shadows();
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.scene.add(mesh);
        entry = { mesh, geometry, positions, normals, colors, uvs, capacity, dataCount: 0 };
        this.entries.set(kind, entry);
      }
      entry.dataCount = count;
      entry.mesh.visible = count > 0;
      entry.mesh.castShadow = this.shadows();
      entry.geometry.setDrawRange(0, count);
    }
    const offsets = new Map();
    for (let i = 0; i < data.length; i += 10) {
      const kind = Math.round(data[i + 9]);
      if (kind === 5) continue;
      const entry = this.entries.get(kind);
      const vertex = offsets.get(kind) || 0;
      const p = vertex * 3;
      const u = vertex * 2;
      const x = data[i], y = data[i + 1], z = data[i + 2];
      const nx = data[i + 3], ny = data[i + 4];
      entry.positions[p] = x;
      entry.positions[p + 1] = y;
      entry.positions[p + 2] = z;
      entry.normals[p] = nx;
      entry.normals[p + 1] = ny;
      entry.normals[p + 2] = data[i + 5];
      entry.colors[p] = data[i + 6];
      entry.colors[p + 1] = data[i + 7];
      entry.colors[p + 2] = data[i + 8];
      if (Math.abs(ny) > .5) {
        entry.uvs[u] = x * .35;
        entry.uvs[u + 1] = z * .35;
      } else {
        entry.uvs[u] = (x + z) * .35;
        entry.uvs[u + 1] = y * .35;
      }
      offsets.set(kind, vertex + 1);
    }
    for (const [kind, entry] of this.entries) {
      entry.mesh.visible = (offsets.get(kind) || 0) > 0;
      if (!entry.mesh.visible) continue;
      for (const name of ['position', 'normal', 'color', 'uv']) {
        entry.geometry.attributes[name].needsUpdate = true;
      }
    }
  }

  dispose() {
    for (const entry of this.entries.values()) {
      this.scene.remove(entry.mesh);
      entry.geometry.dispose();
    }
    this.entries.clear();
  }
}

export class GameRenderer {
  constructor(canvas, mobile) {
    this.mobile = mobile;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !mobile,
      powerPreference: 'high-performance'
    });
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.weaponScene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, 1, .08, 200);
    this.weaponCamera = new THREE.PerspectiveCamera(65, 1, .02, 20);
    this.staticGroup = new THREE.Group();
    this.scene.add(this.staticGroup);

    this.hemisphere = new THREE.HemisphereLight(0x9db5d9, 0x57452d, 1.5);
    this.sun = new THREE.DirectionalLight(0xffe1ae, 2.3);
    this.sun.target.position.set(36, 0, 33);
    this.sun.shadow.camera.left = this.sun.shadow.camera.bottom = -48;
    this.sun.shadow.camera.right = this.sun.shadow.camera.top = 48;
    this.sun.shadow.camera.near = .5;
    this.sun.shadow.camera.far = 150;
    this.sun.shadow.bias = -.00035;
    this.sun.shadow.normalBias = .035;
    this.scene.add(this.hemisphere, this.sun, this.sun.target);
    this.flash = new THREE.PointLight(0xffa348, 0, 24, 2);
    this.scene.add(this.flash);
    this.weaponScene.add(
      new THREE.HemisphereLight(0xdde8ff, 0x5b4935, 2),
      new THREE.DirectionalLight(0xffe2b0, 2.5)
    );

    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(180, 24, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color() },
          horizon: { value: new THREE.Color() },
          sunColor: { value: new THREE.Color() },
          sunDirection: { value: new THREE.Vector3() }
        },
        vertexShader: `varying vec3 direction;
          void main() {
            direction = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `uniform vec3 top;
          uniform vec3 horizon;
          uniform vec3 sunColor;
          uniform vec3 sunDirection;
          varying vec3 direction;
          void main() {
            vec3 d = normalize(direction);
            vec3 c = mix(horizon, top, pow(clamp(d.y * 1.8, 0.0, 1.0), 0.6));
            float sun = max(dot(d, normalize(sunDirection)), 0.0);
            c += sunColor * (pow(sun, 700.0) + 0.22 * pow(sun, 12.0));
            gl_FragColor = vec4(c, 1.0);
          }`
      })
    );
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1000;
    this.scene.add(this.sky);

    this.textures = new Map();
    this.materialCache = new Map();
    this.unitBox = new THREE.BoxGeometry(1, 1, 1);
    this.unitBox.translate(0, .5, 0);
    this.unitBox.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.unitBox.attributes.position.count * 3).fill(1), 3));
    this.dynamic = new GeometryBatch(this.scene, (k, d) => this.material(k, d), () => this.quality > 0);
    this.weapon = new GeometryBatch(this.weaponScene, (k, d) => this.material(k, d), () => false);
    this.staticTriangles = null;
    this.quality = -1;
    this.width = this.height = 0;
    this.pixelRatio = 1;
    this.setupPostprocessing();
  }

  material(kind, doubleSided) {
    const key = `${kind}:${doubleSided ? 1 : 0}`;
    if (this.materialCache.has(key)) return this.materialCache.get(key);
    const metallic = kind === 7;
    const emissive = kind === 4;
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
      roughness: metallic ? .42 : emissive ? .65 : .88,
      metalness: metallic ? .55 : .02,
      emissive: emissive ? 0xffffff : 0x000000,
      emissiveIntensity: emissive ? 1.35 : 0
    });
    if ([1, 2, 3, 8].includes(kind)) {
      if (!this.textures.has(kind)) this.textures.set(kind, surfaceTexture(kind));
      material.map = this.textures.get(kind);
      material.bumpMap = material.map;
      material.bumpScale = kind === 3 ? .035 : .065;
    }
    if (emissive) {
      material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;'
        );
      };
      material.customProgramCacheKey = () => 'vertex-emissive';
    }
    this.materialCache.set(key, material);
    return material;
  }

  setupPostprocessing() {
    this.composer = new EffectComposer(this.renderer);
    this.worldPass = new RenderPass(this.scene, this.camera);
    this.weaponPass = new RenderPass(this.weaponScene, this.weaponCamera);
    this.weaponPass.clear = false;
    this.weaponPass.clearDepth = true;
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1280, 720), .2, .32, 1.15);
    this.output = new OutputPass();
    this.composer.addPass(this.worldPass);
    this.composer.addPass(this.weaponPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.output);
  }

  setTheme(theme) {
    this.theme = theme;
    this.scene.fog = new THREE.FogExp2(color(theme.fog), (theme.fd || .016) * .42);
    this.hemisphere.color.copy(color(theme.top));
    this.hemisphere.groundColor.copy(color(theme.ground));
    this.hemisphere.intensity = 1.35 + theme.amb[0] * .35;
    this.sun.color.copy(color(theme.sunC));
    const direction = new THREE.Vector3(...theme.sun).normalize();
    this.sun.position.copy(this.sun.target.position).addScaledVector(direction, 70);
    this.sky.material.uniforms.top.value.copy(color(theme.top));
    this.sky.material.uniforms.horizon.value.copy(color(theme.hor));
    this.sky.material.uniforms.sunColor.value.copy(color(theme.sunC));
    this.sky.material.uniforms.sunDirection.value.copy(direction);
  }

  setStatic(triangles, boxes) {
    if (this.staticTriangles) this.staticTriangles.dispose();
    for (const child of [...this.staticGroup.children]) {
      if (child.isInstancedMesh) {
        this.staticGroup.remove(child);
        child.dispose();
      }
    }
    this.staticTriangles = new GeometryBatch(this.scene, (k, d) => this.material(k, d), () => this.quality > 0);
    this.staticTriangles.setData(triangles);
    const groups = new Map();
    for (const box of boxes) {
      if (!groups.has(box.k)) groups.set(box.k, []);
      groups.get(box.k).push(box);
    }
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const axis = new THREE.Vector3(0, 1, 0);
    for (const [kind, items] of groups) {
      if (kind === 5) continue;
      const mesh = new THREE.InstancedMesh(this.unitBox, this.material(kind, false), items.length);
      mesh.castShadow = this.quality > 0;
      mesh.receiveShadow = true;
      items.forEach((box, index) => {
        position.set(box.x, box.y, box.z);
        rotation.setFromAxisAngle(axis, box.a || 0);
        scale.set(box.w, box.h, box.d);
        matrix.compose(position, rotation, scale);
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, color(box.col));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      this.staticGroup.add(mesh);
    }
    this.renderer.compile(this.scene, this.camera);
  }

  setQuality(quality) {
    if (quality === this.quality) return;
    this.quality = quality;
    this.renderer.shadowMap.enabled = quality > 0;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sun.castShadow = quality > 0;
    const size = quality > 1 && !this.mobile ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    for (const material of this.materialCache.values()) {
      const hasBump = material.map && quality > 0;
      material.bumpMap = hasBump ? material.map : null;
      material.needsUpdate = true;
    }
    for (const child of this.staticGroup.children) child.castShadow = quality > 0;
    if (this.staticTriangles) {
      for (const entry of this.staticTriangles.entries.values()) entry.mesh.castShadow = quality > 0;
    }
  }

  beginFrame(width, height, ratio, quality) {
    this.renderer.info.reset();
    if (this.width !== width || this.height !== height) {
      this.width = width;
      this.height = height;
      this.renderer.setSize(width, height, false);
      this.composer.setSize(width, height);
    }
    if (this.pixelRatio !== ratio) {
      this.pixelRatio = ratio;
      this.renderer.setPixelRatio(ratio);
      this.composer.setPixelRatio(ratio);
    }
    this.setQuality(quality);
  }

  applyCamera(camera, spec) {
    camera.position.fromArray(spec.eye);
    camera.aspect = spec.asp;
    camera.fov = THREE.MathUtils.radToDeg(spec.fov);
    camera.updateProjectionMatrix();
    const cp = Math.cos(spec.pit), sp = Math.sin(spec.pit);
    const direction = new THREE.Vector3(
      -Math.sin(spec.yaw) * cp,
      sp,
      -Math.cos(spec.yaw) * cp
    );
    camera.lookAt(camera.position.clone().add(direction));
    if (spec.roll) camera.rotateZ(spec.roll);
    camera.updateMatrixWorld();
  }

  renderView({ camera, dynamic, weapon, rect, bloom, glow, lamp }) {
    this.applyCamera(this.camera, camera);
    this.dynamic.setData(dynamic);
    this.flash.intensity = glow * 85;
    this.flash.position.fromArray(lamp);
    this.sky.position.copy(this.camera.position);
    const useBloom = bloom && !this.mobile && rect[2] === this.width && rect[3] === this.height;
    if (useBloom) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, this.width, this.height);
      this.weaponPass.enabled = !!weapon;
      if (weapon) {
        this.applyCamera(this.weaponCamera, weapon.camera);
        this.weapon.setData(weapon.data);
      }
      this.composer.render();
      return;
    }
    const [x, y, width, height] = rect;
    this.renderer.setViewport(x, this.height - y - height, width, height);
    this.renderer.setScissor(x, this.height - y - height, width, height);
    this.renderer.setScissorTest(true);
    this.renderer.clear(true, true, true);
    this.renderer.render(this.scene, this.camera);
    if (weapon) {
      this.applyCamera(this.weaponCamera, weapon.camera);
      this.weapon.setData(weapon.data);
      this.renderer.clearDepth();
      this.renderer.render(this.weaponScene, this.weaponCamera);
    }
  }

  stats() {
    return {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      quality: this.quality
    };
  }
}
