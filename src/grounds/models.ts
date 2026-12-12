import * as THREE from 'three';
import {
  createContactShadowTexture,
  createNetTexture,
  createPixelArmTexture,
  createPixelHeadTextures,
  createPixelLegTexture,
  createPixelShortsTexture,
  createPixelSolidTexture,
  createPixelTorsoTextures,
} from './textures';

export interface PlayerAppearance {
  name: string;
  num: number;
  col: string;
  col2: string;
  skin: string;
  hair: string;
  hs: number; // 0 Normal, 1 Moicano, 2 Careca, 3 Black power, 4 Coque, 5 Longo
  sl?: string | number;
  wb?: string | number;
  isGk?: boolean;
}

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  head: THREE.Group;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getShadowTex(): THREE.CanvasTexture {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  return sharedShadowTex;
}

function pixelMat(map: THREE.CanvasTexture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.92,
    metalness: 0.0,
  });
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      const std = m as THREE.MeshStandardMaterial;
      if (std.map && std.map !== sharedShadowTex) std.map.dispose();
      m.dispose();
    }
  });
}

export function buildPlayerRig(app: PlayerAppearance, _anisotropy: number): PlayerRig {
  const P = 0.088; // 1 pixel unit from 2D sprite -> ~1.58m tall chunky chibi hero
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Ground contact shadow (bottom-center pivot stays at y = 0)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 1.12),
    new THREE.MeshBasicMaterial({
      map: getShadowTex(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const skin = app.skin || '#f0b98a';
  const hair = app.hs === 2 ? skin : app.hair || '#2a1a10';
  const kitMain = app.isGk ? '#25b24a' : app.col || '#3b9cff';
  const kitAlt = app.isGk ? '#0f5a26' : app.col2 || '#ffffff';

  // 1. LEGS (2u x 3u x 2.5u, hip pivot at y = 3P)
  const legSideMat = pixelMat(createPixelLegTexture());
  const sockCapMat = pixelMat(createPixelSolidTexture('#f5f1e3', 12, 12, 2));
  const bootCapMat = pixelMat(createPixelSolidTexture('#222222', 12, 12, 2));
  const legMats = [legSideMat, legSideMat, sockCapMat, bootCapMat, legSideMat, legSideMat];

  const makeLeg = (xOff: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 3 * P, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2 * P, 3 * P, 2.5 * P), legMats);
    mesh.position.y = -1.5 * P;
    mesh.castShadow = true;
    legPivot.add(mesh);
    body.add(legPivot);
    return legPivot;
  };
  const legL = makeLeg(-2 * P);
  const legR = makeLeg(2 * P);

  // 2. SHORTS (6u x 2u x 4.6u, y = 3P..5P)
  const shortsFaceMat = pixelMat(createPixelShortsTexture(kitAlt));
  const shortsSideMat = pixelMat(createPixelSolidTexture(kitAlt, 20, 12, 2));
  const shortsMats = [shortsSideMat, shortsSideMat, shortsSideMat, shortsSideMat, shortsFaceMat, shortsFaceMat];
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(6 * P, 2 * P, 4.6 * P), shortsMats);
  pelvis.position.y = 4 * P;
  pelvis.castShadow = true;
  body.add(pelvis);

  // 3. TORSO (8u x 5u x 5u, y = 5P..10P; index 5 is -Z back with pixel name & number!)
  const torsoTex = createPixelTorsoTextures(kitMain, kitAlt, app.name, app.num);
  const torsoSideMat = pixelMat(torsoTex.frontSide);
  const torsoBackMat = pixelMat(torsoTex.back);
  const torsoCapMat = pixelMat(torsoTex.cap);
  const torsoMats = [torsoSideMat, torsoSideMat, torsoCapMat, torsoCapMat, torsoSideMat, torsoBackMat];
  const torso = new THREE.Mesh(new THREE.BoxGeometry(8 * P, 5 * P, 5 * P), torsoMats);
  torso.position.y = 7.5 * P;
  torso.castShadow = true;
  body.add(torso);

  // 4. ARMS (2u x 4u x 2.2u, shoulder pivot at y = 9P)
  const armSideMat = pixelMat(createPixelArmTexture(kitMain, skin, app.sl, app.wb, app.isGk));
  const armTopMat = pixelMat(createPixelSolidTexture(kitMain, 12, 12, 2));
  const handColor = app.isGk ? '#ff7a1a' : typeof app.wb === 'string' && app.wb ? app.wb : typeof app.sl === 'string' && app.sl ? app.sl : skin;
  const armBotMat = pixelMat(createPixelSolidTexture(handColor, 12, 12, 2));
  const armMats = [armSideMat, armSideMat, armTopMat, armBotMat, armSideMat, armSideMat];

  const makeArm = (xOff: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOff, 9 * P, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2 * P, 4 * P, 2.2 * P), armMats);
    mesh.position.y = -2 * P;
    mesh.castShadow = true;
    armPivot.add(mesh);
    body.add(armPivot);
    return armPivot;
  };
  const armL = makeArm(-5.1 * P);
  const armR = makeArm(5.1 * P);

  // 5. BIG CHIBI HEAD (10u x 8u x 8u, neck pivot at y = 10P)
  const head = new THREE.Group();
  head.position.set(0, 10 * P, 0);
  body.add(head);

  const headTex = createPixelHeadTextures(skin, hair);
  const headMats = [
    pixelMat(headTex.sideL),
    pixelMat(headTex.sideR),
    pixelMat(headTex.top),
    pixelMat(headTex.bottom),
    pixelMat(headTex.front),
    pixelMat(headTex.back),
  ];
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(10 * P, 8 * P, 8 * P), headMats);
  cranium.position.y = 4 * P;
  cranium.castShadow = true;
  head.add(cranium);

  // Blocky Voxel Hairstyles matching 2D Career editor (`hs`)
  const hairBlockMat = pixelMat(createPixelSolidTexture(hair, 24, 24, 2));
  if (app.hs === 1) {
    // Moicano (2u x 4u crest)
    const mohawk = new THREE.Mesh(new THREE.BoxGeometry(2.2 * P, 3.8 * P, 7.2 * P), hairBlockMat);
    mohawk.position.set(0, 9.7 * P, -0.2 * P);
    mohawk.castShadow = true;
    head.add(mohawk);
  } else if (app.hs === 3) {
    // Black power (14u x 5u blocky afro)
    const afro = new THREE.Mesh(new THREE.BoxGeometry(13.6 * P, 4.8 * P, 9.6 * P), hairBlockMat);
    afro.position.set(0, 8.6 * P, -0.7 * P);
    afro.castShadow = true;
    head.add(afro);
  } else if (app.hs === 4) {
    // Coque (4u x 4u top bun)
    const bun = new THREE.Mesh(new THREE.BoxGeometry(4 * P, 3.5 * P, 4 * P), hairBlockMat);
    bun.position.set(0, 9.5 * P, -1.6 * P);
    bun.castShadow = true;
    head.add(bun);
  } else if (app.hs === 5) {
    // Longo (2u x 8u side locks)
    const lockGeo = new THREE.BoxGeometry(2 * P, 7.5 * P, 6 * P);
    const lockL = new THREE.Mesh(lockGeo, hairBlockMat);
    lockL.position.set(-5.8 * P, 4.2 * P, -0.7 * P);
    lockL.castShadow = true;
    const lockR = new THREE.Mesh(lockGeo.clone(), hairBlockMat);
    lockR.position.set(5.8 * P, 4.2 * P, -0.7 * P);
    lockR.castShadow = true;
    head.add(lockL, lockR);
  }

  return {root, body, legL, legR, armL, armR, head};
}


export function buildGoalGroup(
  width: number,
  height: number,
  depth: number,
  postColor: number,
  anisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({color: postColor, roughness: 0.25, metalness: 0.55});
  const radius = 0.09;

  const postL = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 10), postMat);
  postL.position.set(-width / 2, height / 2, 0);
  postL.castShadow = true;

  const postR = postL.clone();
  postR.position.x = width / 2;

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width + radius * 2, 10), postMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, height, 0);
  crossbar.castShadow = true;

  // Back frame bars
  const backL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, height, 8), postMat);
  backL.position.set(-width / 2, height / 2, -depth);
  const backR = backL.clone();
  backR.position.x = width / 2;

  const topL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, depth, 8), postMat);
  topL.rotation.x = Math.PI / 2;
  topL.position.set(-width / 2, height, -depth / 2);
  const topR = topL.clone();
  topR.position.x = width / 2;

  const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, width, 8), postMat);
  backBar.rotation.z = Math.PI / 2;
  backBar.position.set(0, height, -depth);

  // Goal net panels
  const netMat = new THREE.MeshStandardMaterial({
    map: createNetTexture(anisotropy),
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.9,
  });

  const netBack = new THREE.Mesh(new THREE.PlaneGeometry(width, height), netMat);
  netBack.position.set(0, height / 2, -depth);

  const netTop = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), netMat);
  netTop.rotation.x = Math.PI / 2;
  netTop.position.set(0, height, -depth / 2);

  const netL = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), netMat);
  netL.rotation.y = Math.PI / 2;
  netL.position.set(-width / 2, height / 2, -depth / 2);

  const netR = netL.clone();
  netR.position.x = width / 2;

  g.add(postL, postR, crossbar, backL, backR, topL, topR, backBar, netBack, netTop, netL, netR);
  return g;
}

export function buildFloodlightTower(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({color: 0x263145, roughness: 0.85, metalness: 0.15});
  const metalMat = new THREE.MeshStandardMaterial({color: 0x627494, roughness: 0.35, metalness: 0.8});
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff1ff,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.0, 8), baseMat);
  base.position.y = 0.5;
  base.castShadow = true;

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 13.5, 8), metalMat);
  mast.position.y = 7.25;
  mast.castShadow = true;

  const head = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.5), baseMat);
  head.position.set(0, 14.1, 0);

  g.add(base, mast, head);

  for (let i = -1.1; i <= 1.15; i += 0.75) {
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.45, 0.16), glowMat);
    bulb.position.set(i, 14.1, 0.28);
    g.add(bulb);
  }
  return g;
}
