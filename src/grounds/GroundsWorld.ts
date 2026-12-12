import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {
  buildFloodlightTower,
  buildGoalGroup,
  buildPlayerRig,
  disposeObject3D,
  type PlayerAppearance,
  type PlayerRig,
} from './models';
import {
  createBillboardTexture,
  createBuildingFacadeTexture,
  createContactShadowTexture,
  createPlazaTexture,
  createSoccerBallTexture,
  createStreetPitchTexture,
  createTurfTexture,
} from './textures';

export interface GroundsHudState {
  zone: string;
  goals: number;
  buxEarned: number;
  shotPower: number; // 0..1 while charging
  charging: boolean;
  stamina: number; // 0..1
  banner: string;
  cameraMode: 'pro' | 'wide';
  nearKitZone: boolean;
}

export interface GroundsInputState {
  moveX: number; // -1..1 (strafe)
  moveY: number; // -1..1 (+1 forward)
  sprint: boolean;
}

export interface GroundsReward {
  bux: number;
  goals: number;
  tp: number;
}

interface TargetBox {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  hit: boolean;
  phase: number;
}

interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Pre-allocated math helpers (zero GC in loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _q1 = new THREE.Quaternion();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function shortestAngleDiff(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = shortestAngleDiff(current, target);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export class GroundsWorld {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private playerRig: PlayerRig;
  private playerPos = new THREE.Vector3(0, 0, 8);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI; // Facing -Z (toward Main Stadium Pitch)
  private walkPhase = 0;
  private spinTimer = 0;
  private kickAnim = 0;
  private stamina = 1;

  // FIFA behind-the-player chase camera
  private camYaw = Math.PI;
  private camPitch = 0.23; // Slight downward angle behind shoulders
  private camPos = new THREE.Vector3(0, 2.5, 13.5);
  private camLook = new THREE.Vector3(0, 1.4, 4);
  private camMode: 'pro' | 'wide' = 'pro';
  private userOrbiting = false;

  // Soccer ball
  private ballMesh: THREE.Mesh;
  private ballShadow: THREE.Mesh;
  private ballPos = new THREE.Vector3(0, 0.22, 6.2);
  private ballVel = new THREE.Vector3(0, 0, 0);
  private readonly ballRadius = 0.22;
  private hasBall = false;
  private goalCooldown = 0;

  // AI Keepers & Roaming NPCs
  private mainGkRig: PlayerRig;
  private mainGkX = 0;
  private mainGkDive = 0;
  private streetGkRig: PlayerRig;
  private streetGkX = -34;
  private npcs: {rig: PlayerRig; cx: number; cz: number; r: number; spd: number; ph: number}[] = [];

  // Targets & Colliders
  private targets: TargetBox[] = [];
  private obstacles: ObstacleBox[] = [];
  private kitRing!: THREE.Mesh;

  // Input & Actions
  private keys: Record<string, boolean> = {};
  private joystickInput: GroundsInputState = {moveX: 0, moveY: 0, sprint: false};
  private charging = false;
  private shotPower = 0;
  private goalCount = 0;
  private buxEarned = 0;
  private banner = '';
  private bannerTimer = 0;

  private onHudUpdate: (hud: GroundsHudState) => void;
  private onReward: (reward: GroundsReward) => void;
  private hudSyncTimer = 0;

  private ac: AudioContext | null = null;
  private disposables: {dispose: () => void}[] = [];
  private kitPool: {name: string; col: string; col2: string}[];
  private kitIndex = 0;
  private currentApp: PlayerAppearance;
  private anisotropy = 1;

  constructor(
    container: HTMLElement,
    appearance: PlayerAppearance,
    kitPool: {name: string; col: string; col2: string}[],
    onHudUpdate: (hud: GroundsHudState) => void,
    onReward: (reward: GroundsReward) => void,
  ) {
    this.container = container;
    this.currentApp = {...appearance};
    this.kitPool = kitPool;
    this.onHudUpdate = onHudUpdate;
    this.onReward = onReward;

    // Software WebGL guard per Three.js skill directive
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.anisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.scene = new THREE.Scene();
    const skyCol = new THREE.Color('#0c1f40');
    this.scene.background = skyCol;
    this.scene.fog = new THREE.FogExp2('#0c1f40', 0.0085);

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.2, 260);
    this.camera.position.copy(this.camPos);

    // Mandatory studio environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmrem.dispose();

    // Warm/cool 3-point outdoor lighting
    const hemi = new THREE.HemisphereLight(0x9bc7ff, 0x1c2b3d, 0.72);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff0d4, 1.85);
    sun.position.set(28, 46, 24);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 140;
    sun.shadow.camera.left = -52;
    sun.shadow.camera.right = 52;
    sun.shadow.camera.top = 52;
    sun.shadow.camera.bottom = -52;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight(0x4ba3ff, 0.55);
    rim.position.set(-34, 18, -40);
    this.scene.add(rim);

    // Build open-world Ground District
    this.buildEnvironment();

    // Hero Player Rig
    this.playerRig = buildPlayerRig(this.currentApp, this.anisotropy);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    // Soccer Ball + Contact Shadow
    const ballGeo = new THREE.SphereGeometry(this.ballRadius, 20, 16);
    const ballTex = createSoccerBallTexture(this.anisotropy);
    const ballMat = new THREE.MeshStandardMaterial({map: ballTex, roughness: 0.42, metalness: 0.05});
    this.disposables.push(ballGeo, ballTex, ballMat);
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.position.copy(this.ballPos);
    this.scene.add(this.ballMesh);

    const shGeo = new THREE.PlaneGeometry(0.65, 0.65);
    const shTex = createContactShadowTexture();
    const shMat = new THREE.MeshBasicMaterial({map: shTex, transparent: true, depthWrite: false, opacity: 0.65});
    this.disposables.push(shGeo, shTex, shMat);
    this.ballShadow = new THREE.Mesh(shGeo, shMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(this.ballPos.x, 0.025, this.ballPos.z);
    this.scene.add(this.ballShadow);

    // Keepers
    this.mainGkRig = buildPlayerRig(
      {name: 'GK', num: 1, col: '#25b24a', col2: '#0f5a26', skin: '#e0a878', hair: '#111', hs: 0, isGk: true},
      this.anisotropy,
    );
    this.mainGkRig.root.position.set(0, 0, -50.2);
    this.scene.add(this.mainGkRig.root);

    this.streetGkRig = buildPlayerRig(
      {name: 'RUA', num: 12, col: '#ff7a1a', col2: '#111', skin: '#b9774a', hair: '#2a1a10', hs: 1, isGk: true},
      this.anisotropy,
    );
    this.streetGkRig.root.position.set(-34, 0, -9.2);
    this.scene.add(this.streetGkRig.root);

    this.bindEvents();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.showBanner('THE GROUNDS · MUNDO ABERTO', 2.4);
    this.tick();
  }

  private buildEnvironment() {
    // Extended outer urban horizon ground (prevents floating box void)
    const outerGeo = new THREE.PlaneGeometry(420, 420);
    const outerMat = new THREE.MeshStandardMaterial({color: 0x101c30, roughness: 0.95});
    const outerGround = new THREE.Mesh(outerGeo, outerMat);
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    this.scene.add(outerGround);

    // Playable Grounds Stone Plaza (130m x 130m)
    const plazaTex = createPlazaTexture(this.anisotropy);
    const plazaGeo = new THREE.PlaneGeometry(130, 130);
    const plazaMat = new THREE.MeshStandardMaterial({map: plazaTex, roughness: 0.85, metalness: 0.05});
    const plaza = new THREE.Mesh(plazaGeo, plazaMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.receiveShadow = true;
    this.scene.add(plaza);
    this.disposables.push(outerGeo, outerMat, plazaTex, plazaGeo, plazaMat);

    // 1. MAIN OPEN STADIUM PITCH (North, z: -51 to -15, x: -16 to +16)
    const turfTex = createTurfTexture(this.anisotropy);
    const mainPitchGeo = new THREE.PlaneGeometry(32, 36);
    const mainPitchMat = new THREE.MeshStandardMaterial({
      map: turfTex,
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mainPitch = new THREE.Mesh(mainPitchGeo, mainPitchMat);
    mainPitch.rotation.x = -Math.PI / 2;
    mainPitch.position.set(0, 0.02, -33);
    mainPitch.receiveShadow = true;
    this.scene.add(mainPitch);
    this.disposables.push(turfTex, mainPitchGeo, mainPitchMat);

    const northGoal = buildGoalGroup(6.6, 2.4, 1.8, 0xffffff, this.anisotropy);
    northGoal.position.set(0, 0, -51);
    this.scene.add(northGoal);

    const southGoal = buildGoalGroup(6.6, 2.4, 1.8, 0xffffff, this.anisotropy);
    southGoal.rotation.y = Math.PI;
    southGoal.position.set(0, 0, -15);
    this.scene.add(southGoal);

    // Stadium ad billboards behind north goal
    const adSpecs: [string, string][] = [
      ['VELOZ', '#e5412d'],
      ['NOVA BANK', '#2a6fdb'],
      ['SUPRA', '#3b9cff'],
      ['ORBE TV', '#7a3fd1'],
      ['AQUALIS', '#17a589'],
    ];
    adSpecs.forEach(([label, bg], idx) => {
      const tex = createBillboardTexture(this.anisotropy, label, bg);
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 1.4, 0.25),
        new THREE.MeshStandardMaterial({map: tex, roughness: 0.45}),
      );
      m.position.set(-11.8 + idx * 5.9, 0.7, -54.5);
      m.castShadow = true;
      this.scene.add(m);
      this.disposables.push(tex);
    });

    // 4 Stadium Floodlight Towers around Main Pitch
    [
      [-18, -53],
      [18, -53],
      [-18, -13],
      [18, -13],
    ].forEach(([tx, tz]) => {
      const tower = buildFloodlightTower();
      tower.position.set(tx, 0, tz);
      tower.lookAt(0, 0, -33);
      this.scene.add(tower);
    });

    // 2. STREET CAGE 3V3 COURT (West, x: -46 to -22, z: -10 to +16)
    const streetTex = createStreetPitchTexture(this.anisotropy);
    const streetMat = new THREE.MeshStandardMaterial({
      map: streetTex,
      roughness: 0.76,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const streetCourt = new THREE.Mesh(new THREE.PlaneGeometry(24, 26), streetMat);
    streetCourt.rotation.x = -Math.PI / 2;
    streetCourt.position.set(-34, 0.02, 3);
    streetCourt.receiveShadow = true;
    this.scene.add(streetCourt);
    this.disposables.push(streetTex, streetMat);

    // Street Goals
    const stGoalN = buildGoalGroup(4.6, 2.0, 1.3, 0x3b9cff, this.anisotropy);
    stGoalN.position.set(-34, 0, -10);
    this.scene.add(stGoalN);
    const stGoalS = buildGoalGroup(4.6, 2.0, 1.3, 0x3b9cff, this.anisotropy);
    stGoalS.rotation.y = Math.PI;
    stGoalS.position.set(-34, 0, 16);
    this.scene.add(stGoalS);

    // Cage Fence Perimeter (with entrance gaps on East side facing central plaza!)
    const cageMat = new THREE.MeshStandardMaterial({color: 0x3b9cff, metalness: 0.7, roughness: 0.35});
    const meshMat = new THREE.MeshStandardMaterial({
      color: 0x89c2ff,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const addFenceSeg = (x: number, z: number, w: number, d: number) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), cageMat);
      rail.position.set(x, 2.1, z);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), cageMat);
      curb.position.set(x, 0.15, z);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.9, d), meshMat);
      wall.position.set(x, 1.1, z);
      this.scene.add(rail, curb, wall);
    };
    addFenceSeg(-46, 3, 0.2, 26); // West cage wall
    addFenceSeg(-41, -10, 10, 0.2); // North-west
    addFenceSeg(-27, -10, 10, 0.2); // North-east
    addFenceSeg(-41, 16, 10, 0.2); // South-west
    addFenceSeg(-27, 16, 10, 0.2); // South-east
    // East wall has 8m open walkway in the middle (z: -1 to +7)
    addFenceSeg(-22, -5.5, 0.2, 9);
    addFenceSeg(-22, 11.5, 0.2, 9);

    // 3. TARGET CHALLENGE PITCH (East, x: +22 to +46, z: -10 to +16)
    const challPitch = new THREE.Mesh(new THREE.PlaneGeometry(24, 26), mainPitchMat);
    challPitch.rotation.x = -Math.PI / 2;
    challPitch.position.set(34, 0.02, 3);
    challPitch.receiveShadow = true;
    this.scene.add(challPitch);

    const challGoal = buildGoalGroup(7.0, 2.5, 1.8, 0xf2b705, this.anisotropy);
    challGoal.position.set(34, 0, -10);
    this.scene.add(challGoal);

    // 3 Target Discs inside Target Goal
    const targetMat = new THREE.MeshStandardMaterial({
      color: 0x3b9cff,
      emissive: 0x3b9cff,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const targetGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.16, 16);
    [
      {x: 31.5, y: 1.5, z: -10.2, phase: 0},
      {x: 34.0, y: 1.1, z: -10.2, phase: 1.4},
      {x: 36.5, y: 1.5, z: -10.2, phase: 2.8},
    ].forEach((spec) => {
      const m = new THREE.Mesh(targetGeo, targetMat.clone());
      m.rotation.x = Math.PI / 2;
      m.position.set(spec.x, spec.y, spec.z);
      this.scene.add(m);
      this.targets.push({mesh: m, x: spec.x, y: spec.y, z: spec.z, hit: false, phase: spec.phase});
    });

    // Agility Slalom Cones in Target Arena
    const coneMat = new THREE.MeshStandardMaterial({color: 0xff6a1a, roughness: 0.4});
    const coneGeo = new THREE.ConeGeometry(0.24, 0.55, 10);
    for (let i = 0; i < 5; i++) {
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(34 + (i % 2 === 0 ? -1.4 : 1.4), 0.275, 11 - i * 3.5);
      cone.castShadow = true;
      this.scene.add(cone);
    }

    // 4. CENTRAL PLAZA MONUMENT & KIT SWAP ZONE
    const monBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.0, 0.5, 16),
      new THREE.MeshStandardMaterial({color: 0x162542, roughness: 0.6, metalness: 0.2}),
    );
    monBase.position.set(0, 0.25, 0);
    monBase.receiveShadow = true;
    monBase.castShadow = true;
    const monRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.75, 0.08, 8, 32),
      new THREE.MeshStandardMaterial({color: 0x3b9cff, emissive: 0x3b9cff, emissiveIntensity: 0.7}),
    );
    monRing.rotation.x = Math.PI / 2;
    monRing.position.set(0, 0.52, 0);
    const bannerSign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.4, 0.35),
      new THREE.MeshStandardMaterial({
        map: createBillboardTexture(this.anisotropy, 'THE GROUNDS 26', '#12294d', 'MUNDO ABERTO'),
        roughness: 0.4,
      }),
    );
    bannerSign.position.set(0, 2.2, 0);
    bannerSign.castShadow = true;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, 2.2, 10),
      new THREE.MeshStandardMaterial({color: 0x8da4cc, metalness: 0.7, roughness: 0.3}),
    );
    pillar.position.set(0, 1.1, 0);
    this.scene.add(monBase, monRing, pillar, bannerSign);
    this.obstacles.push({minX: -3.0, maxX: 3.0, minZ: -3.0, maxZ: 3.0});

    // Kit / Uniform Swap Pad (South Plaza, z = +24)
    this.kitRing = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 2.5, 28),
      new THREE.MeshBasicMaterial({color: 0x3ddc6b, side: THREE.DoubleSide}),
    );
    this.kitRing.rotation.x = -Math.PI / 2;
    this.kitRing.position.set(0, 0.04, 24);
    const kitSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 1.0, 0.22),
      new THREE.MeshStandardMaterial({
        map: createBillboardTexture(this.anisotropy, 'TROCAR UNIFORME', '#0b5a2b', 'ENTRE NA ÁREA VERDE'),
        roughness: 0.45,
      }),
    );
    kitSign.position.set(0, 1.9, 26.8);
    const kitPoleL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), cageMat);
    kitPoleL.position.set(-1.6, 1.1, 26.8);
    const kitPoleR = kitPoleL.clone();
    kitPoleR.position.x = 1.6;
    this.scene.add(this.kitRing, kitSign, kitPoleL, kitPoleR);

    // 5. SURROUNDING URBAN BUILDINGS (Natural neighborhood perimeter at ±62m)
    const wallColors: [string, string][] = [
      ['#24324a', '#ffd57a'],
      ['#2c384e', '#8cd3ff'],
      ['#1f2c40', '#ffe39c'],
      ['#334057', '#66b5ff'],
    ];
    const bldTexs = wallColors.map(([wCol, lCol]) => createBuildingFacadeTexture(this.anisotropy, wCol, lCol));
    bldTexs.forEach((t) => this.disposables.push(t));

    const addBuilding = (x: number, z: number, w: number, h: number, d: number, idx: number) => {
      const mat = new THREE.MeshStandardMaterial({map: bldTexs[idx % bldTexs.length], roughness: 0.85});
      const roof = new THREE.MeshStandardMaterial({color: 0x111929, roughness: 0.9});
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat, mat, roof, roof, mat, mat]);
      m.position.set(x, h / 2, z);
      m.castShadow = !this.isSoftwareGl;
      m.receiveShadow = true;
      this.scene.add(m);
      this.obstacles.push({minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2});
    };

    // North, South, West, East district skyline
    for (let i = -3; i <= 3; i++) {
      addBuilding(i * 19, -66, 15, 14 + ((i * 7) & 7) * 1.8, 12, i + 4);
      addBuilding(i * 19, 58, 15, 13 + (((i + 2) * 5) & 7) * 1.6, 12, i + 5);
    }
    for (let i = -2; i <= 2; i++) {
      addBuilding(-62, i * 20 - 4, 12, 15 + ((i * 3) & 5) * 2, 16, i + 3);
      addBuilding(62, i * 20 - 4, 12, 14 + ((i * 5) & 5) * 2, 16, i + 6);
    }

    // 6. URBAN TREES (InstancedMesh > 20 trees with tint/scale variation)
    const treePositions: [number, number][] = [];
    for (let x = -52; x <= 52; x += 13) {
      treePositions.push([x, 42]);
      if (Math.abs(x) > 20) treePositions.push([x, -46]);
    }
    for (let z = -34; z <= 34; z += 13) {
      treePositions.push([-52, z]);
      treePositions.push([52, z]);
    }
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.8, 7);
    const trunkMat = new THREE.MeshStandardMaterial({color: 0x5c3a21, roughness: 0.9});
    const canopyGeo = new THREE.DodecahedronGeometry(1.75, 1);
    const canopyMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.8});

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    trunks.castShadow = true;
    canopies.castShadow = true;

    treePositions.forEach(([tx, tz], idx) => {
      const sc = 0.85 + ((idx * 37) % 30) / 100;
      _dummy.position.set(tx, 1.4 * sc, tz);
      _dummy.scale.set(sc, sc, sc);
      _dummy.rotation.y = idx * 0.7;
      _dummy.updateMatrix();
      trunks.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(tx, 3.6 * sc, tz);
      _dummy.scale.set(sc * 1.1, sc * 0.95, sc * 1.1);
      _dummy.updateMatrix();
      canopies.setMatrixAt(idx, _dummy.matrix);

      _color.setHSL(0.35 + ((idx * 13) % 10) * 0.005, 0.55, 0.32 + ((idx * 7) % 10) * 0.012);
      canopies.setColorAt(idx, _color);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    this.scene.add(trunks, canopies);
    this.disposables.push(trunkGeo, trunkMat, canopyGeo, canopyMat);

    // 7. ROAMING STREET PLAYERS (NPCs)
    const npcApps: PlayerAppearance[] = [
      {name: 'RAFA', num: 7, col: '#c8102e', col2: '#111', skin: '#e0a878', hair: '#111', hs: 0},
      {name: 'DUDA', num: 9, col: '#f2c200', col2: '#111', skin: '#7a4a2b', hair: '#111', hs: 3},
      {name: 'TEO', num: 11, col: '#3b9cff', col2: '#fff', skin: '#f6d2b0', hair: '#d9b44a', hs: 1},
      {name: 'LUIZ', num: 8, col: '#0b7a3b', col2: '#fff', skin: '#b9774a', hair: '#2a1a10', hs: 4},
    ];
    const npcRoutes = [
      {cx: -34, cz: 5, r: 4.5, spd: 0.75},
      {cx: -31, cz: 0, r: 5.2, spd: -0.65},
      {cx: 9, cz: 10, r: 5.0, spd: 0.55},
      {cx: -9, cz: -8, r: 4.8, spd: -0.6},
    ];
    npcApps.forEach((app, i) => {
      const rig = buildPlayerRig(app, this.anisotropy);
      this.scene.add(rig.root);
      this.npcs.push({rig, ...npcRoutes[i], ph: i * 1.5});
    });
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, {passive: false});
  }

  private dragId: number | null = null;
  private lastDragX = 0;
  private lastDragY = 0;

  private onPointerDown = (e: PointerEvent) => {
    this.dragId = e.pointerId;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.userOrbiting = true;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.dragId !== e.pointerId) return;
    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.camYaw -= dx * 0.006;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.08, 0.58);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.dragId === e.pointerId) {
      this.dragId = null;
      this.userOrbiting = false;
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + Math.sign(e.deltaY) * 0.04, 0.08, 0.58);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'KeyK') {
      e.preventDefault();
      this.startCharge();
    } else if (e.code === 'KeyE' || e.code === 'KeyJ') {
      this.passOrCallBall();
    } else if (e.code === 'KeyQ') {
      this.triggerSkillMove();
    } else if (e.code === 'KeyC') {
      this.toggleCameraMode();
    } else if (e.code === 'KeyR') {
      this.centerCameraBehind();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
    if (e.code === 'Space' || e.code === 'KeyK') {
      this.releaseShot();
    }
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public setJoystick(input: GroundsInputState) {
    this.joystickInput = input;
  }

  public startCharge() {
    if (!this.charging) {
      this.charging = true;
      this.shotPower = 0.15;
    }
  }

  public releaseShot() {
    if (!this.charging) return;
    this.charging = false;
    const distToBall = this.playerPos.distanceTo(this.ballPos);
    if (distToBall < 2.2) {
      const pwr = Math.max(0.25, this.shotPower);
      const speed = 15 + pwr * 21;
      const lift = 3.0 + pwr * 7.5;
      // Shoot along player facing / camera aim direction
      const dirX = Math.sin(this.playerYaw);
      const dirZ = Math.cos(this.playerYaw);
      this.ballVel.set(dirX * speed, lift, dirZ * speed);
      this.hasBall = false;
      this.kickAnim = 0.28;
      this.snd('kick');
    }
    this.shotPower = 0;
  }

  public passOrCallBall() {
    const dist = this.playerPos.distanceTo(this.ballPos);
    if (dist < 2.1) {
      // Short crisp ground pass
      const dirX = Math.sin(this.playerYaw);
      const dirZ = Math.cos(this.playerYaw);
      this.ballVel.set(dirX * 13.5, 1.4, dirZ * 13.5);
      this.hasBall = false;
      this.kickAnim = 0.22;
      this.snd('kick');
    } else {
      // Call ball straight to player feet!
      const fx = Math.sin(this.playerYaw) * 0.9;
      const fz = Math.cos(this.playerYaw) * 0.9;
      this.ballPos.set(this.playerPos.x + fx, this.ballRadius, this.playerPos.z + fz);
      this.ballVel.set(0, 0, 0);
      this.hasBall = true;
      this.snd('kick');
    }
  }

  public triggerSkillMove() {
    if (this.spinTimer <= 0) {
      this.spinTimer = 0.42;
      this.stamina = Math.max(0, this.stamina - 0.15);
    }
  }

  public cycleKit() {
    if (!this.kitPool.length) return;
    this.kitIndex = (this.kitIndex + 1) % this.kitPool.length;
    const nextKit = this.kitPool[this.kitIndex];
    this.currentApp = {...this.currentApp, col: nextKit.col, col2: nextKit.col2};

    // Rebuild hero rig cleanly with updated jersey
    this.scene.remove(this.playerRig.root);
    disposeObject3D(this.playerRig.root);
    this.playerRig = buildPlayerRig(this.currentApp, this.anisotropy);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);
    this.showBanner(`UNIFORME: ${nextKit.name.toUpperCase()}`, 1.8);
  }

  public toggleCameraMode(): 'pro' | 'wide' {
    this.camMode = this.camMode === 'pro' ? 'wide' : 'pro';
    this.showBanner(this.camMode === 'pro' ? 'CÂMERA FIFA: PRO' : 'CÂMERA FIFA: ABERTA', 1.4);
    return this.camMode;
  }

  public centerCameraBehind() {
    this.camYaw = this.playerYaw;
    this.camPitch = 0.23;
  }

  private showBanner(text: string, duration = 2.0) {
    this.banner = text;
    this.bannerTimer = duration;
  }

  private getCurrentZone(): string {
    const x = this.playerPos.x,
      z = this.playerPos.z;
    if (z < -13 && Math.abs(x) < 20) return 'Campo Principal';
    if (x < -20 && z > -13 && z < 19) return 'Quadra Gaiola 3v3';
    if (x > 20 && z > -13 && z < 19) return 'Arena de Alvos';
    if (Math.hypot(x, z - 24) < 3.5) return 'Vestiário / Uniforme';
    return 'Praça Central · The Grounds';
  }

  private snd(type: 'kick' | 'goal' | 'post' | 'save') {
    try {
      const Ctor = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      this.ac = this.ac || new Ctor();
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      const t0 = this.ac.currentTime;
      const P = {kick: [160, 60, 0.11], goal: [320, 880, 0.6], save: [480, 210, 0.15], post: [1150, 320, 0.18]}[type];
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(P[0], t0);
      o.frequency.exponentialRampToValueAtTime(P[1], t0 + P[2]);
      g.gain.setValueAtTime(0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + P[2]);
      o.connect(g);
      g.connect(this.ac.destination);
      o.start();
      o.stop(t0 + P[2]);
    } catch {
      // ignore audio errors
    }
  }

  private awardGoal(label: string, bux: number, tp = 0) {
    if (this.goalCooldown > 0) return;
    this.goalCooldown = 1.6;
    this.goalCount++;
    this.buxEarned += bux;
    this.snd('goal');
    this.showBanner(`${label} +${bux} BUX!`, 2.2);
    this.onReward({bux, goals: 1, tp});
  }

  private updatePlayer(dt: number) {
    // Combine keyboard + touch joystick
    let ix = this.joystickInput.moveX;
    let iy = this.joystickInput.moveY;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) iy += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) iy -= 1;

    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }

    const sprinting = (this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.joystickInput.sprint) && mag > 0.1 && this.stamina > 0.04;
    if (sprinting) this.stamina = Math.max(0, this.stamina - dt * 0.28);
    else this.stamina = Math.min(1, this.stamina + dt * 0.22);

    const baseSpeed = this.spinTimer > 0 ? 11.5 : sprinting ? 10.2 : 6.4;

    if (mag > 0.06) {
      // Camera-relative directions on XZ plane
      const fwdX = Math.sin(this.camYaw);
      const fwdZ = Math.cos(this.camYaw);
      const rightX = -Math.cos(this.camYaw);
      const rightZ = Math.sin(this.camYaw);

      const moveDirX = fwdX * iy + rightX * ix;
      const moveDirZ = fwdZ * iy + rightZ * ix;
      const moveYaw = Math.atan2(moveDirX, moveDirZ);

      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, moveDirX * baseSpeed, 12, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, moveDirZ * baseSpeed, 12, dt);
      this.playerYaw = dampAngle(this.playerYaw, moveYaw, 14, dt);

      // Authentic FIFA chase-camera behind-the-player alignment!
      // When moving forward or turning forward/diagonally, camera gently glides behind the player.
      if (!this.userOrbiting && iy >= -0.05) {
        const alignSpeed = iy > 0.2 ? 3.2 : 1.7;
        this.camYaw = dampAngle(this.camYaw, moveYaw, alignSpeed, dt);
      }
    } else {
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 11, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 11, dt);
    }

    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;

    // World perimeter bounds (inside building ring)
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -54, 54);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -55, 48);

    // Collide against plaza monument & perimeter obstacles
    const pr = 0.5;
    for (const o of this.obstacles) {
      if (this.playerPos.x > o.minX - pr && this.playerPos.x < o.maxX + pr && this.playerPos.z > o.minZ - pr && this.playerPos.z < o.maxZ + pr) {
        const dl = Math.abs(this.playerPos.x - (o.minX - pr));
        const dr = Math.abs(o.maxX + pr - this.playerPos.x);
        const dtz = Math.abs(this.playerPos.z - (o.minZ - pr));
        const db = Math.abs(o.maxZ + pr - this.playerPos.z);
        const m = Math.min(dl, dr, dtz, db);
        if (m === dl) this.playerPos.x = o.minX - pr;
        else if (m === dr) this.playerPos.x = o.maxX + pr;
        else if (m === dtz) this.playerPos.z = o.minZ - pr;
        else this.playerPos.z = o.maxZ + pr;
      }
    }

    // Rig animation (legs, arms, spin burst, kick)
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.spinTimer > 0) this.spinTimer = Math.max(0, this.spinTimer - dt);
    if (this.kickAnim > 0) this.kickAnim = Math.max(0, this.kickAnim - dt);

    this.playerRig.root.position.copy(this.playerPos);
    const spinOffset = this.spinTimer > 0 ? (1 - this.spinTimer / 0.42) * Math.PI * 2 : 0;
    this.playerRig.root.rotation.y = this.playerYaw + spinOffset;

    if (horizSpeed > 0.35) {
      this.walkPhase += dt * horizSpeed * 2.4;
      const swing = Math.sin(this.walkPhase) * Math.min(0.9, horizSpeed / 8.5);
      this.playerRig.legL.rotation.x = swing;
      this.playerRig.legR.rotation.x = -swing;
      this.playerRig.armL.rotation.x = -swing * 0.75;
      this.playerRig.armR.rotation.x = swing * 0.75;
      this.playerRig.body.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.055;
    } else {
      this.playerRig.legL.rotation.x = THREE.MathUtils.damp(this.playerRig.legL.rotation.x, 0, 12, dt);
      this.playerRig.legR.rotation.x = THREE.MathUtils.damp(this.playerRig.legR.rotation.x, 0, 12, dt);
      this.playerRig.armL.rotation.x = THREE.MathUtils.damp(this.playerRig.armL.rotation.x, 0, 12, dt);
      this.playerRig.armR.rotation.x = THREE.MathUtils.damp(this.playerRig.armR.rotation.x, 0, 12, dt);
      this.playerRig.body.position.y = THREE.MathUtils.damp(this.playerRig.body.position.y, 0, 12, dt);
    }

    if (this.kickAnim > 0) {
      this.playerRig.legR.rotation.x = -Math.sin((this.kickAnim / 0.28) * Math.PI) * 1.15;
    }
  }

  private updateBall(dt: number) {
    if (this.goalCooldown > 0) this.goalCooldown = Math.max(0, this.goalCooldown - dt);

    if (this.charging) {
      this.shotPower = Math.min(1, this.shotPower + dt * 1.25);
    }

    const dxP = this.ballPos.x - this.playerPos.x;
    const dzP = this.ballPos.z - this.playerPos.z;
    const distP = Math.hypot(dxP, dzP);

    // Dribble lock when running onto loose/slow ball
    if (distP < 1.1 && this.ballPos.y < 0.7 && this.ballVel.length() < 11) {
      this.hasBall = true;
    } else if (distP > 1.7) {
      this.hasBall = false;
    }

    if (this.hasBall && !this.charging) {
      // Smoothly dribble ball right in front of the player's feet
      const targetX = this.playerPos.x + Math.sin(this.playerYaw) * 0.82;
      const targetZ = this.playerPos.z + Math.cos(this.playerYaw) * 0.82;
      this.ballPos.x = THREE.MathUtils.damp(this.ballPos.x, targetX, 18, dt);
      this.ballPos.z = THREE.MathUtils.damp(this.ballPos.z, targetZ, 18, dt);
      this.ballPos.y = this.ballRadius;
      this.ballVel.set(this.playerVel.x, 0, this.playerVel.z);
    } else if (this.hasBall && this.charging) {
      // Hold ball neatly while aiming shot
      const targetX = this.playerPos.x + Math.sin(this.playerYaw) * 0.78;
      const targetZ = this.playerPos.z + Math.cos(this.playerYaw) * 0.78;
      this.ballPos.x = THREE.MathUtils.damp(this.ballPos.x, targetX, 20, dt);
      this.ballPos.z = THREE.MathUtils.damp(this.ballPos.z, targetZ, 20, dt);
      this.ballPos.y = this.ballRadius;
      this.ballVel.set(0, 0, 0);
    } else {
      // Free ball physics
      this.ballVel.y -= 20 * dt; // Gravity
      this.ballPos.addScaledVector(this.ballVel, dt);

      if (this.ballPos.y <= this.ballRadius) {
        this.ballPos.y = this.ballRadius;
        if (Math.abs(this.ballVel.y) > 2.0) {
          this.ballVel.y = -this.ballVel.y * 0.58;
        } else {
          this.ballVel.y = 0;
        }
        // Turf drag
        const drag = Math.exp(-2.1 * dt);
        this.ballVel.x *= drag;
        this.ballVel.z *= drag;
      } else {
        const airDrag = Math.exp(-0.25 * dt);
        this.ballVel.x *= airDrag;
        this.ballVel.z *= airDrag;
      }
    }

    // Street Cage Wall Rebounds (West x=-46, North z=-10, South z=+16)
    const inStreetZ = this.ballPos.z > -10 && this.ballPos.z < 16;
    const inStreetX = this.ballPos.x > -46 && this.ballPos.x < -22;
    if (inStreetZ && this.ballPos.x < -45.7 && this.ballPos.x > -47) {
      this.ballPos.x = -45.7;
      this.ballVel.x = Math.abs(this.ballVel.x) * 0.78;
      this.snd('post');
    }
    if (inStreetX && Math.abs(this.ballPos.z - -10) < 0.35 && Math.abs(this.ballPos.x - -34) > 2.3) {
      this.ballPos.z = -9.6;
      this.ballVel.z = Math.abs(this.ballVel.z) * 0.78;
      this.snd('post');
    }
    if (inStreetX && Math.abs(this.ballPos.z - 16) < 0.35 && Math.abs(this.ballPos.x - -34) > 2.3) {
      this.ballPos.z = 15.6;
      this.ballVel.z = -Math.abs(this.ballVel.z) * 0.78;
      this.snd('post');
    }

    // World perimeter rebound
    if (this.ballPos.x < -55) {
      this.ballPos.x = -55;
      this.ballVel.x = Math.abs(this.ballVel.x) * 0.6;
    } else if (this.ballPos.x > 55) {
      this.ballPos.x = 55;
      this.ballVel.x = -Math.abs(this.ballVel.x) * 0.6;
    }
    if (this.ballPos.z < -56) {
      this.ballPos.z = -56;
      this.ballVel.z = Math.abs(this.ballVel.z) * 0.6;
    } else if (this.ballPos.z > 49) {
      this.ballPos.z = 49;
      this.ballVel.z = -Math.abs(this.ballVel.z) * 0.6;
    }

    // Goal & Keeper checks
    // 1) Main Stadium North Goal (z: -52.8..-51, x: -3.3..+3.3)
    if (Math.abs(this.ballPos.x - this.mainGkX) < 0.9 && Math.abs(this.ballPos.z - -50.2) < 0.7 && this.ballPos.y < 1.9 && this.ballVel.z < -2) {
      this.ballVel.z = Math.abs(this.ballVel.z) * 0.55;
      this.ballVel.x += (Math.random() - 0.5) * 6;
      this.snd('save');
      this.showBanner('DEFENDEU O GOLEIRO!', 1.2);
    } else if (Math.abs(this.ballPos.x) < 3.25 && this.ballPos.z < -51.1 && this.ballPos.z > -52.8 && this.ballPos.y < 2.35) {
      this.awardGoal('GOOOL NO ESTÁDIO!', 30);
      this.ballVel.multiplyScalar(0.25);
    }

    // 2) Street Cage North/South Goals
    if (Math.abs(this.ballPos.x - this.streetGkX) < 0.85 && Math.abs(this.ballPos.z - -9.2) < 0.65 && this.ballPos.y < 1.8 && this.ballVel.z < -2) {
      this.ballVel.z = Math.abs(this.ballVel.z) * 0.6;
      this.snd('save');
      this.showBanner('DEFESA NA GAIOLA!', 1.1);
    } else if (Math.abs(this.ballPos.x - -34) < 2.25 && this.ballPos.z < -10.1 && this.ballPos.z > -11.6 && this.ballPos.y < 1.95) {
      this.awardGoal('GOL NA GAIOLA!', 25);
      this.ballVel.multiplyScalar(0.25);
    } else if (Math.abs(this.ballPos.x - -34) < 2.25 && this.ballPos.z > 16.1 && this.ballPos.z < 17.6 && this.ballPos.y < 1.95) {
      this.awardGoal('GOL NA GAIOLA!', 25);
      this.ballVel.multiplyScalar(0.25);
    }

    // 3) Target Challenge Hit Checks
    let allHit = true;
    for (const tg of this.targets) {
      if (!tg.hit) {
        allHit = false;
        const distT = Math.hypot(this.ballPos.x - tg.x, this.ballPos.y - tg.y, this.ballPos.z - tg.z);
        if (distT < 0.95) {
          tg.hit = true;
          const m = tg.mesh.material as THREE.MeshStandardMaterial;
          m.color.setHex(0x3ddc6b);
          m.emissive.setHex(0x3ddc6b);
          this.ballVel.z = Math.abs(this.ballVel.z) * 0.45;
          this.goalCount++;
          this.buxEarned += 40;
          this.snd('goal');
          this.showBanner('ALVO ACERTADO! +40 BUX · +1 TREINO', 2.0);
          this.onReward({bux: 40, goals: 1, tp: 1});
        }
      }
    }
    if (allHit && this.targets.length > 0) {
      for (const tg of this.targets) {
        tg.hit = false;
        const m = tg.mesh.material as THREE.MeshStandardMaterial;
        m.color.setHex(0x3b9cff);
        m.emissive.setHex(0x3b9cff);
      }
    }

    // Update Ball Visuals + Realistic Rolling Spin
    this.ballMesh.position.copy(this.ballPos);
    const speedXZ = Math.hypot(this.ballVel.x, this.ballVel.z);
    if (speedXZ > 0.1) {
      _axis.set(this.ballVel.z, 0, -this.ballVel.x).normalize();
      _q1.setFromAxisAngle(_axis, (speedXZ * dt) / this.ballRadius);
      this.ballMesh.quaternion.premultiply(_q1);
    }
    this.ballShadow.position.set(this.ballPos.x, 0.025, this.ballPos.z);
    const shScale = Math.max(0.4, 1 - this.ballPos.y * 0.14);
    this.ballShadow.scale.set(shScale, shScale, 1);
  }

  private updateActors(dt: number, elapsed: number) {
    // Main Keeper tracks ball when near pitch
    const targetMainX = THREE.MathUtils.clamp(this.ballPos.z < -12 ? this.ballPos.x : Math.sin(elapsed * 1.1) * 1.8, -2.6, 2.6);
    const prevX = this.mainGkX;
    this.mainGkX = THREE.MathUtils.damp(this.mainGkX, targetMainX, 4.2, dt);
    this.mainGkDive = THREE.MathUtils.clamp((this.mainGkX - prevX) * 12, -1, 1);
    this.mainGkRig.root.position.set(this.mainGkX, 0, -50.2);
    this.mainGkRig.root.rotation.z = -this.mainGkDive * 0.25;

    // Street Keeper patrol/track
    const targetStX = THREE.MathUtils.clamp(this.ballPos.x < -20 ? this.ballPos.x : -34 + Math.sin(elapsed * 1.3) * 1.5, -35.8, -32.2);
    this.streetGkX = THREE.MathUtils.damp(this.streetGkX, targetStX, 4.5, dt);
    this.streetGkRig.root.position.set(this.streetGkX, 0, -9.2);

    // Moving targets in Challenge Goal
    for (const tg of this.targets) {
      if (!tg.hit) {
        tg.y = 1.2 + Math.sin(elapsed * 2.1 + tg.phase) * 0.55;
        tg.mesh.position.y = tg.y;
      }
    }

    // Roaming NPCs
    for (const npc of this.npcs) {
      npc.ph += dt * npc.spd;
      const nx = npc.cx + Math.cos(npc.ph) * npc.r;
      const nz = npc.cz + Math.sin(npc.ph) * npc.r;
      const vx = -Math.sin(npc.ph) * npc.r * npc.spd;
      const vz = Math.cos(npc.ph) * npc.r * npc.spd;
      npc.rig.root.position.set(nx, 0, nz);
      npc.rig.root.rotation.y = Math.atan2(vx, vz);
      const sw = Math.sin(elapsed * 8 + npc.ph) * 0.55;
      npc.rig.legL.rotation.x = sw;
      npc.rig.legR.rotation.x = -sw;
      npc.rig.armL.rotation.x = -sw * 0.7;
      npc.rig.armR.rotation.x = sw * 0.7;
    }

    // Animate Kit Ring glow
    this.kitRing.rotation.z = elapsed * 0.8;
  }

  private updateCamera(dt: number) {
    // Classic FIFA behind-the-player Pro / Chase camera framed for the chibi pixel hero
    const dist = this.camMode === 'pro' ? 4.6 : 6.8;
    const baseHeight = this.camMode === 'pro' ? 1.38 : 1.95;

    const sinY = Math.sin(this.camYaw);
    const cosY = Math.cos(this.camYaw);
    const cosP = Math.cos(this.camPitch);
    const sinP = Math.sin(this.camPitch);

    // Camera positioned directly BEHIND player's back (-forward)
    const desiredCamX = this.playerPos.x - sinY * cosP * dist;
    const desiredCamZ = this.playerPos.z - cosY * cosP * dist;
    const desiredCamY = Math.max(0.75, baseHeight + sinP * dist);

    // Slight look-ahead past player shoulders toward field
    const desiredLookX = this.playerPos.x + sinY * 3.4;
    const desiredLookZ = this.playerPos.z + cosY * 3.4;
    const desiredLookY = 1.25;

    _v1.set(desiredCamX, desiredCamY, desiredCamZ);
    _v2.set(desiredLookX, desiredLookY, desiredLookZ);

    const lambda = 1 - Math.exp(-10 * dt);
    this.camPos.lerp(_v1, lambda);
    this.camLook.lerp(_v2, lambda);

    // Keep camera inside building perimeter
    this.camPos.x = THREE.MathUtils.clamp(this.camPos.x, -55.5, 55.5);
    this.camPos.z = THREE.MathUtils.clamp(this.camPos.z, -58.5, 51);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.banner = '';
    }

    this.updatePlayer(dt);
    this.updateBall(dt);
    this.updateActors(dt, elapsed);
    this.updateCamera(dt);

    this.renderer.render(this.scene, this.camera);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.06) {
      this.hudSyncTimer = 0;
      const zone = this.getCurrentZone();
      this.onHudUpdate({
        zone,
        goals: this.goalCount,
        buxEarned: this.buxEarned,
        shotPower: this.shotPower,
        charging: this.charging,
        stamina: this.stamina,
        banner: this.banner,
        cameraMode: this.camMode,
        nearKitZone: Math.hypot(this.playerPos.x, this.playerPos.z - 24) < 3.4,
      });
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);

    for (const d of this.disposables) {
      d.dispose();
    }
    disposeObject3D(this.playerRig.root);
    disposeObject3D(this.mainGkRig.root);
    disposeObject3D(this.streetGkRig.root);
    for (const npc of this.npcs) disposeObject3D(npc.rig.root);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else m.material?.dispose();
      }
    });
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
