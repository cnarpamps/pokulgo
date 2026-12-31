import * as THREE from 'three';

export interface Beta3DSceneHandles {
  centerpieceGroup: THREE.Group;
  heroSpinnerGroup: THREE.Group;
  orbitGroup: THREE.Group;
  optionCards: THREE.Group[];
  optionCrystals: THREE.Mesh[];
  optionRingMeshes: THREE.Mesh[];
  setTopicDiorama: (topicId: string) => void;
  dispose: () => void;
}

function makeCanvasTex(
  sizeW: number,
  sizeH: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  bucket: THREE.Texture[]
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = sizeW;
  canvas.height = sizeH;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, sizeW, sizeH);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  bucket.push(tex);
  return tex;
}

function makeFloorGridTexture(isDark: boolean, bucket: THREE.Texture[]): THREE.CanvasTexture {
  const tex = makeCanvasTex(
    512,
    512,
    (ctx, s) => {
      ctx.fillStyle = isDark ? '#111A2C' : '#E8EFFD';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = isDark ? '#203253' : '#C5D8F8';
      ctx.lineWidth = 2;
      for (let i = 0; i <= s; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(s, i);
        ctx.stroke();
      }
      ctx.strokeStyle = isDark ? '#2C4675' : '#9DC0F9';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, s - 4, s - 4);
    },
    bucket
  );
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function makePedestalTopTexture(
  accentHex: string,
  isDark: boolean,
  bucket: THREE.Texture[]
): THREE.CanvasTexture {
  return makeCanvasTex(
    512,
    512,
    (ctx, s) => {
      ctx.fillStyle = isDark ? '#17233A' : '#F4F7FE';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(256, 256, 212, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? '#324B77' : '#BDD5FC';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(256, 256, 152, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? '#486BA6' : '#8FB5F5';
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        ctx.beginPath();
        ctx.moveTo(256 + Math.cos(a) * 165, 256 + Math.sin(a) * 165);
        ctx.lineTo(256 + Math.cos(a) * 195, 256 + Math.sin(a) * 195);
        ctx.stroke();
      }
    },
    bucket
  );
}

function makeOptionBadgeTexture(
  letter: string,
  accentHex: string,
  isDark: boolean,
  bucket: THREE.Texture[]
): THREE.CanvasTexture {
  return makeCanvasTex(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = isDark ? '#16233B' : '#FFFFFF';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = accentHex;
      const r = 44;
      const p = 24;
      const w = s - p * 2;
      ctx.beginPath();
      ctx.moveTo(p + r, p);
      ctx.lineTo(p + w - r, p);
      ctx.quadraticCurveTo(p + w, p, p + w, p + r);
      ctx.lineTo(p + w, p + w - r);
      ctx.quadraticCurveTo(p + w, p + w, p + w - r, p + w);
      ctx.lineTo(p + r, p + w);
      ctx.quadraticCurveTo(p, p + w, p, p + w - r);
      ctx.lineTo(p, p + r);
      ctx.quadraticCurveTo(p, p, p + r, p);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 124px "Google Sans Flex", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, s / 2, s / 2 + 6);
    },
    bucket
  );
}

function makeGlobeTexture(bucket: THREE.Texture[]): THREE.CanvasTexture {
  return makeCanvasTex(
    1024,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#1565C0';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(211, 227, 253, 0.28)';
      ctx.lineWidth = 2;
      for (let lat = 64; lat < h; lat += 64) {
        ctx.beginPath();
        ctx.moveTo(0, lat);
        ctx.lineTo(w, lat);
        ctx.stroke();
      }
      for (let lon = 64; lon < w; lon += 64) {
        ctx.beginPath();
        ctx.moveTo(lon, 0);
        ctx.lineTo(lon, h);
        ctx.stroke();
      }
      ctx.fillStyle = '#68D391';
      const blobs = [
        [220, 145, 70, 55],
        [260, 220, 42, 40],
        [290, 310, 50, 75],
        [520, 140, 105, 52],
        [545, 250, 62, 82],
        [685, 165, 125, 65],
        [795, 330, 55, 40],
      ];
      for (const [cx, cy, rx, ry] of blobs) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    },
    bucket
  );
}

function makeDiceTexture(dots: number, bucket: THREE.Texture[]): THREE.CanvasTexture {
  return makeCanvasTex(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#F8FAFF';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#9DC0F9';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, s - 16, s - 16);
      ctx.fillStyle = '#0B57D0';
      const pip = (x: number, y: number) => {
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fill();
      };
      const c = 128;
      const lo = 64;
      const hi = 192;
      if (dots === 1) pip(c, c);
      if (dots === 2) {
        pip(lo, lo);
        pip(hi, hi);
      }
      if (dots === 3) {
        pip(lo, lo);
        pip(c, c);
        pip(hi, hi);
      }
      if (dots === 4) {
        pip(lo, lo);
        pip(hi, lo);
        pip(lo, hi);
        pip(hi, hi);
      }
      if (dots === 5) {
        pip(lo, lo);
        pip(hi, lo);
        pip(c, c);
        pip(lo, hi);
        pip(hi, hi);
      }
      if (dots === 6) {
        pip(lo, lo);
        pip(hi, lo);
        pip(lo, c);
        pip(hi, c);
        pip(lo, hi);
        pip(hi, hi);
      }
    },
    bucket
  );
}

function makeVaseTexture(bucket: THREE.Texture[]): THREE.CanvasTexture {
  return makeCanvasTex(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#E8F3FF';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#0B57D0';
      ctx.fillRect(0, 26, s, 22);
      ctx.fillRect(0, s - 48, s, 22);
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 5;
      for (let x = 32; x < s; x += 64) {
        ctx.beginPath();
        ctx.arc(x, s / 2, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(x, s / 2, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    bucket
  );
}

function makeTargetTexture(bucket: THREE.Texture[]): THREE.CanvasTexture {
  return makeCanvasTex(
    256,
    256,
    (ctx, s) => {
      const rings = [
        [120, '#F8FAFF'],
        [96, '#0B57D0'],
        [70, '#EF4444'],
        [44, '#FBBF24'],
        [20, '#FFFFFF'],
      ] as const;
      ctx.fillStyle = '#0B57D0';
      ctx.fillRect(0, 0, s, s);
      for (const [r, color] of rings) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(128, 128, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    bucket
  );
}

function disposeChildren(root: THREE.Object3D, textures: THREE.Texture[]) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m) m.dispose();
      });
    }
  });
  while (root.children.length > 0) {
    root.remove(root.children[0]);
  }
  while (textures.length > 0) {
    textures.pop()?.dispose();
  }
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function populateTopicDiorama(
  topicId: string,
  hero: THREE.Group,
  orbit: THREE.Group,
  accentHex: string,
  textures: THREE.Texture[]
) {
  const blueMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.28, metalness: 0.35 });
  const skyMat = new THREE.MeshStandardMaterial({ color: '#60A5FA', roughness: 0.25, metalness: 0.22 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.22, metalness: 0.35 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.22, metalness: 0.84 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.28, metalness: 0.72 });
  const paperMat = new THREE.MeshStandardMaterial({ color: '#F5F7FC', roughness: 0.65, metalness: 0.04 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.35, metalness: 0.15 });
  const coralMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.32, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#BAE6FD',
    roughness: 0.06,
    metalness: 0.05,
    transmission: 0.68,
    thickness: 0.3,
  });

  switch (topicId) {
    // ===== MATEMATIK (7) =====
    case 'mat-sayilar': {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 0.56), silverMat);
      bridge.position.y = 0.28;
      hero.add(bridge);
      const steps = [-1.2, -0.7, -0.2, 0.3, 0.8, 1.3];
      steps.forEach((sx, i) => {
        const h = 0.26 + i * 0.18;
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, h, 0.32),
          sx < 0 ? coralMat : blueMat
        );
        bar.position.set(sx, 0.35 + h / 2, 0);
        hero.add(bar);
      });
      // Fractional Pie Disk rotating above
      const pie1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.16, 28, 1, false, 0, Math.PI * 1.3),
        brassMat
      );
      pie1.position.set(0, 1.85, 0);
      pie1.rotation.x = 0.5;
      orbit.add(pie1);
      const pie2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.16, 28, 1, false, Math.PI * 1.3, Math.PI * 0.7),
        skyMat
      );
      pie2.position.set(0, 1.85, 0);
      pie2.rotation.x = 0.5;
      orbit.add(pie2);
      break;
    }

    case 'mat-cebir': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 1.45, 24), brassMat);
      stand.position.y = 0.72;
      hero.add(stand);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.12), brassMat);
      beam.position.y = 1.45;
      hero.add(beam);
      // Left pan (3 x-cubes)
      const panL = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.08, 24), silverMat);
      panL.position.set(-1.02, 1.15, 0);
      hero.add(panL);
      [-0.18, 0.0, 0.18].forEach((ox) => {
        const xBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), blueMat);
        xBox.position.set(-1.02 + ox, 1.3, 0);
        hero.add(xBox);
      });
      // Right pan (2 x-cubes + weight sphere)
      const panR = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.08, 24), silverMat);
      panR.position.set(1.02, 1.15, 0);
      hero.add(panR);
      [-0.15, 0.12].forEach((ox) => {
        const xBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), blueMat);
        xBox.position.set(1.02 + ox, 1.3, 0);
        hero.add(xBox);
      });
      const weightOrb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), brassMat);
      weightOrb.position.set(1.02, 1.56, 0);
      orbit.add(weightOrb);
      break;
    }

    case 'mat-donusum': {
      const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 1.65), brassMat);
      mirrorFrame.position.set(0, 0.96, 0);
      hero.add(mirrorFrame);
      const mirrorPane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.72, 1.48), glassMat);
      mirrorPane.position.set(0, 0.96, 0);
      hero.add(mirrorPane);
      // Original L-Prism on left
      const origA = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 0.36), blueMat);
      origA.position.set(-0.75, 0.46, 0.18);
      hero.add(origA);
      const origB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.36), skyMat);
      origB.position.set(-0.42, 0.18, 0.18);
      hero.add(origB);
      // Reflected twin L-Prism on right
      const refA = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 0.36), cyanMat);
      refA.position.set(0.75, 0.46, 0.18);
      hero.add(refA);
      const refB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.36), skyMat);
      refB.position.set(0.42, 0.18, 0.18);
      hero.add(refB);
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), brassMat);
      marker.position.set(0, 2.08, 0);
      orbit.add(marker);
      break;
    }

    case 'mat-geo-nicelik': {
      // 3x2x3 Unit-Cube Prism Stack + Liter Cube
      for (let ix = 0; ix < 3; ix++) {
        for (let iy = 0; iy < 3; iy++) {
          for (let iz = 0; iz < 2; iz++) {
            const unit = new THREE.Mesh(
              new THREE.BoxGeometry(0.34, 0.34, 0.34),
              (ix + iy + iz) % 2 === 0 ? blueMat : skyMat
            );
            unit.position.set(-0.55 + ix * 0.38, 0.18 + iy * 0.38, -0.2 + iz * 0.38);
            hero.add(unit);
          }
        }
      }
      const literCube = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), glassMat);
      literCube.position.set(1.02, 0.32, 0.15);
      hero.add(literCube);
      const topPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), brassMat);
      topPrism.position.set(0, 1.85, 0);
      orbit.add(topPrism);
      break;
    }

    case 'mat-geo-sekil': {
      // Elevated 3D Triangle Frame with Median/Altitude rods + Circle Ring
      const triPrism = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.45, 3), blueMat);
      triPrism.position.set(-0.4, 0.74, 0);
      hero.add(triPrism);
      const altitudeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 12), brassMat);
      altitudeRod.position.set(-0.4, 0.84, 0);
      hero.add(altitudeRod);
      const circleRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 16, 48), brassMat);
      circleRing.position.set(0.9, 0.95, 0);
      orbit.add(circleRing);
      const circleDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 36), skyMat);
      circleDisk.rotation.x = Math.PI / 2;
      circleDisk.position.set(0.9, 0.95, 0);
      orbit.add(circleDisk);
      break;
    }

    case 'mat-istatistik': {
      // Adjacent 3D Histogram Bars (no gaps!)
      const heights = [0.45, 0.95, 1.45, 1.15, 0.68];
      heights.forEach((h, i) => {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, h, 0.52),
          i % 2 === 0 ? blueMat : skyMat
        );
        bar.position.set(-0.76 + i * 0.38, h / 2, 0);
        hero.add(bar);
      });
      const bellArch = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 12, 48, Math.PI), brassMat);
      bellArch.position.set(0, 0.85, 0.32);
      hero.add(bellArch);
      const dataCube = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), brassMat);
      dataCube.position.set(0, 1.95, 0);
      orbit.add(dataCube);
      break;
    }

    case 'mat-olasilik': {
      const diceMats = [1, 2, 3, 4, 5, 6].map(
        (d) =>
          new THREE.MeshStandardMaterial({
            map: makeDiceTexture(d, textures),
            roughness: 0.25,
            metalness: 0.1,
          })
      );
      const die = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.84), diceMats);
      die.position.set(0, 1.65, 0);
      orbit.add(die);
      // Probability Urn with colored spheres
      const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.65, 0.65, 28, 1, true), glassMat);
      urn.position.set(0, 0.34, 0);
      hero.add(urn);
      const orbSpecs: Array<[number, number, number, THREE.Material]> = [
        [-0.25, 0.26, 0.15, blueMat],
        [0.25, 0.26, -0.1, brassMat],
        [0.0, 0.28, 0.25, paperMat],
        [-0.1, 0.5, -0.15, blueMat],
        [0.18, 0.5, 0.15, brassMat],
      ];
      orbSpecs.forEach(([x, y, z, m]) => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), m);
        s.position.set(x, y, z);
        hero.add(s);
      });
      break;
    }

    // ===== TÜRKÇE (6) =====
    case 'tur-gelisim': {
      // Rising Knowledge Staircase + Blooming Apex Orb
      for (let i = 0; i < 5; i++) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.25 + i * 0.26, 0.72),
          i % 2 === 0 ? blueMat : skyMat
        );
        step.position.set(-0.9 + i * 0.45, (0.25 + i * 0.26) / 2, 0);
        hero.add(step);
      }
      const apexOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), brassMat);
      apexOrb.position.set(0.9, 1.85, 0);
      orbit.add(apexOrb);
      break;
    }

    case 'tur-hilal': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 0.9), silverMat);
      plinth.position.y = 0.14;
      hero.add(plinth);
      const crescent = new THREE.Mesh(
        new THREE.TorusGeometry(0.86, 0.11, 18, 48, Math.PI * 1.48),
        brassMat
      );
      crescent.position.set(-0.08, 1.25, 0);
      crescent.rotation.z = 0.85;
      hero.add(crescent);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), brassMat);
      star.position.set(0.45, 1.45, 0);
      orbit.add(star);
      break;
    }

    case 'tur-iletisim': {
      // Twin Acoustic Sound Pillars + Resonance Rings
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.2, 24), blueMat);
      pL.position.set(-0.95, 0.6, 0);
      hero.add(pL);
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.2, 24), skyMat);
      pR.position.set(0.95, 0.6, 0);
      hero.add(pR);
      [0.35, 0.6, 0.85].forEach((rad, i) => {
        const wave = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.035, 12, 40), i === 1 ? brassMat : cyanMat);
        wave.position.set(0, 1.15, 0);
        wave.rotation.y = i * 0.4;
        orbit.add(wave);
      });
      break;
    }

    case 'tur-sanat': {
      const vaseMat = new THREE.MeshStandardMaterial({
        map: makeVaseTexture(textures),
        roughness: 0.2,
        metalness: 0.1,
      });
      const vaseBody = new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 20), vaseMat);
      vaseBody.scale.set(1, 1.35, 1);
      vaseBody.position.set(-0.35, 0.72, 0);
      hero.add(vaseBody);
      const vaseNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.45, 24), blueMat);
      vaseNeck.position.set(-0.35, 1.42, 0);
      hero.add(vaseNeck);
      const easelFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.1), brassMat);
      easelFrame.position.set(0.85, 0.75, -0.2);
      easelFrame.rotation.y = -0.35;
      hero.add(easelFrame);
      const ebruBrush = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 12), cyanMat);
      ebruBrush.position.set(0, 1.9, 0);
      ebruBrush.rotation.z = 0.75;
      orbit.add(ebruBrush);
      break;
    }

    case 'tur-okuma': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.9, 24), blueMat);
      stand.position.y = 0.45;
      hero.add(stand);
      const cover = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.09, 1.05), brassMat);
      cover.position.set(0, 0.92, 0);
      cover.rotation.x = 0.32;
      hero.add(cover);
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.94), paperMat);
      pL.position.set(-0.36, 0.98, 0);
      pL.rotation.x = 0.32;
      pL.rotation.z = 0.09;
      hero.add(pL);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.94), paperMat);
      pR.position.set(0.36, 0.98, 0);
      pR.rotation.x = 0.32;
      pR.rotation.z = -0.09;
      hero.add(pR);
      const bookmarkGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), cyanMat);
      bookmarkGem.position.set(0, 1.75, 0);
      orbit.add(bookmarkGem);
      break;
    }

    case 'tur-hak': {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.6, 20), silverMat);
      pillar.position.y = 0.8;
      hero.add(pillar);
      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.1), brassMat);
      crossArm.position.y = 1.56;
      hero.add(crossArm);
      const panL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.08, 24), brassMat);
      panL.position.set(-0.92, 1.15, 0);
      hero.add(panL);
      const panR = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.08, 24), brassMat);
      panR.position.set(0.92, 1.15, 0);
      hero.add(panR);
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), blueMat);
      crown.position.y = 1.88;
      orbit.add(crown);
      break;
    }

    // ===== FEN BİLİMLERİ (7) =====
    case 'fen-uzay': {
      const earth = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 32, 24),
        new THREE.MeshStandardMaterial({ map: makeGlobeTexture(textures), roughness: 0.38, metalness: 0.12 })
      );
      earth.position.set(0, 1.15, 0);
      hero.add(earth);
      const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 12, 64), silverMat);
      orbitRing.position.set(0, 1.15, 0);
      orbitRing.rotation.x = 1.2;
      hero.add(orbitRing);
      // Orbiting Solar-Wing Satellite
      const satBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), brassMat);
      satBody.position.set(1.15, 1.15, 0);
      orbit.add(satBody);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.04), blueMat);
      wingL.position.set(1.15, 1.15, 0.32);
      orbit.add(wingL);
      break;
    }

    case 'fen-kuvvet': {
      // Inclined Potential-to-Kinetic Ramp + Newton's Cradle Spheres
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.65), blueMat);
      ramp.position.set(0, 0.65, 0);
      ramp.rotation.z = -0.35;
      hero.add(ramp);
      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.55), silverMat);
      prop.position.set(-0.85, 0.48, 0);
      hero.add(prop);
      [-0.5, 0.0, 0.5].forEach((bx, idx) => {
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 24, 18),
          idx === 0 ? brassMat : skyMat
        );
        ball.position.set(bx, 1.05 - bx * 0.35, 0);
        hero.add(ball);
      });
      const kineticRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 12, 36), brassMat);
      kineticRing.position.set(0, 1.85, 0);
      orbit.add(kineticRing);
      break;
    }

    case 'fen-sistemler': {
      // Spine & Neuron Synapse Tower
      for (let i = 0; i < 6; i++) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36 - i * 0.02, 0.4 - i * 0.02, 0.18, 20),
          i % 2 === 0 ? silverMat : blueMat
        );
        disc.position.set(Math.sin(i * 0.6) * 0.12, 0.16 + i * 0.25, 0);
        hero.add(disc);
      }
      const neuronCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), cyanMat);
      neuronCore.position.set(0, 1.85, 0);
      hero.add(neuronCore);
      for (let a = 0; a < 4; a++) {
        const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), brassMat);
        const ang = (a * Math.PI) / 2;
        pulse.position.set(Math.cos(ang) * 0.65, 1.85, Math.sin(ang) * 0.65);
        orbit.add(pulse);
      }
      break;
    }

    case 'fen-isik': {
      // Optical Bench with Convex Glass Lens & Refracting Light Beams
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.65), silverMat);
      bench.position.y = 0.08;
      hero.add(bench);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.72, 20), blueMat);
      stand.position.y = 0.42;
      hero.add(stand);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.55, 28, 22), glassMat);
      lens.scale.set(0.32, 1, 1);
      lens.position.set(0, 1.15, 0);
      hero.add(lens);
      // Incoming parallel beam + refracted focal rays
      const beamIn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 12), brassMat);
      beamIn.rotation.z = Math.PI / 2;
      beamIn.position.set(-0.7, 1.15, 0);
      hero.add(beamIn);
      const beamOut = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 16), brassMat);
      beamOut.rotation.z = Math.PI / 2;
      beamOut.position.set(0.65, 1.15, 0);
      hero.add(beamOut);
      const focusOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), brassMat);
      focusOrb.position.set(1.22, 1.15, 0);
      orbit.add(focusOrb);
      break;
    }

    case 'fen-madde': {
      // 3D Bohr Atom Model (Proton/Neutron Nucleus + Orbiting Electrons)
      const nucleusOffsets = [
        [0, 1.25, 0],
        [0.18, 1.35, 0.12],
        [-0.18, 1.18, -0.1],
        [0.1, 1.12, -0.18],
      ];
      nucleusOffsets.forEach(([x, y, z], i) => {
        const p = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 20, 16),
          i % 2 === 0 ? coralMat : blueMat
        );
        p.position.set(x, y, z);
        hero.add(p);
      });
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.03, 12, 56), skyMat);
      ringA.position.set(0, 1.25, 0);
      ringA.rotation.set(0.85, 0.35, 0);
      orbit.add(ringA);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 12, 56), brassMat);
      ringB.position.set(0, 1.25, 0);
      ringB.rotation.set(-0.75, 0.55, 0.3);
      orbit.add(ringB);
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 14), cyanMat);
      e1.position.set(1.05, 1.25, 0);
      orbit.add(e1);
      break;
    }

    case 'fen-elektrik': {
      // Twin Electrostatic Domes & Circuit Arc
      [-0.82, 0.82].forEach((x, idx) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.05, 24), silverMat);
        col.position.set(x, 0.52, 0);
        hero.add(col);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 24, 20),
          idx === 0 ? coralMat : blueMat
        );
        dome.position.set(x, 1.25, 0);
        hero.add(dome);
      });
      const spark = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.06), brassMat);
      spark.position.set(0, 1.25, 0);
      hero.add(spark);
      const chargeBolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), brassMat);
      chargeBolt.position.set(0, 1.75, 0);
      orbit.add(chargeBolt);
      break;
    }

    case 'fen-geridonusum': {
      // 3 Eco Recycling Pods (Paper Blue, Glass Emerald, Metal Amber)
      const pods: Array<[number, number, THREE.Material]> = [
        [-0.85, 0.2, blueMat],
        [0, -0.35, emeraldMat],
        [0.85, 0.2, brassMat],
      ];
      pods.forEach(([px, pz, mat]) => {
        const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.95, 24), mat);
        bin.position.set(px, 0.48, pz);
        hero.add(bin);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 24), silverMat);
        lid.position.set(px, 1.0, pz);
        hero.add(lid);
      });
      const ecoRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.07, 14, 48), emeraldMat);
      ecoRing.position.set(0, 1.75, 0);
      orbit.add(ecoRing);
      break;
    }

    // ===== SOSYAL BİLGİLER (6) =====
    case 'sos-birlikte': {
      // Circle of 6 Interconnected Community Pillars
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI * 2) / 6;
        const p = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 0.95, 20),
          i % 2 === 0 ? blueMat : skyMat
        );
        p.position.set(Math.cos(a) * 0.85, 0.48, Math.sin(a) * 0.85);
        hero.add(p);
      }
      const unityRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 14, 48), brassMat);
      unityRing.rotation.x = Math.PI / 2;
      unityRing.position.y = 0.98;
      hero.add(unityRing);
      const heartGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), brassMat);
      heartGem.position.y = 1.55;
      orbit.add(heartGem);
      break;
    }

    case 'sos-cografya': {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.42, 24), brassMat);
      stand.position.y = 0.21;
      hero.add(stand);
      const gimbal = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 16, 64, Math.PI * 1.25), brassMat);
      gimbal.position.set(0, 1.35, 0);
      gimbal.rotation.z = -0.35;
      hero.add(gimbal);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.76, 36, 28),
        new THREE.MeshStandardMaterial({ map: makeGlobeTexture(textures), roughness: 0.38, metalness: 0.12 })
      );
      globe.position.set(0, 1.35, 0);
      globe.rotation.z = 0.41;
      orbit.add(globe);
      break;
    }

    case 'sos-miras': {
      // Ancient Temple Columns & Architrave + Fairy Chimney cone
      [-0.78, 0.78].forEach((x) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.25, 16), silverMat);
        col.position.set(x, 0.62, -0.15);
        hero.add(col);
      });
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.22, 0.48), silverMat);
      lintel.position.set(0, 1.35, -0.15);
      hero.add(lintel);
      const chimney = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 16), brassMat);
      chimney.position.set(0, 0.45, 0.45);
      hero.add(chimney);
      const heritageStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), brassMat);
      heritageStar.position.set(0, 1.85, -0.15);
      orbit.add(heritageStar);
      break;
    }

    case 'sos-demokrasi': {
      // Civic Dome Pavilion + Ballot Box Pedestal
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.22, 32), silverMat);
      base.position.y = 0.11;
      hero.add(base);
      const ballot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.7), blueMat);
      ballot.position.y = 0.55;
      hero.add(ballot);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.88, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2),
        brassMat
      );
      dome.position.y = 1.45;
      hero.add(dome);
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), skyMat);
      crown.position.y = 2.48;
      orbit.add(crown);
      break;
    }

    case 'sos-ekonomi': {
      // Rotating Gear Cogwheel + Trade Container Stack
      const cog = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.15, 12, 16), brassMat);
      cog.position.set(-0.6, 0.95, 0);
      orbit.add(cog);
      const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.55, 0.58), blueMat);
      box1.position.set(0.7, 0.28, 0);
      hero.add(box1);
      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.54), skyMat);
      box2.position.set(0.7, 0.82, 0);
      hero.add(box2);
      break;
    }

    case 'sos-teknoloji': {
      // Digital Relay Tower + Data Halo Rings
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.75, 16), blueMat);
      spire.position.y = 0.88;
      hero.add(spire);
      [0.45, 0.72, 0.98].forEach((rad, i) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.035, 12, 48), i === 1 ? brassMat : cyanMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 1.65 - i * 0.28;
        orbit.add(ring);
      });
      break;
    }

    // ===== DİN KÜLTÜRÜ (5) =====
    case 'din-inanc': {
      // Cosmic Harmony Orrery (Sun + Earth + Moon)
      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 22), brassMat);
      sun.position.set(0, 1.25, 0);
      hero.add(sun);
      const track = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.03, 12, 56), silverMat);
      track.rotation.x = Math.PI / 2;
      track.position.y = 1.25;
      hero.add(track);
      const planet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), blueMat);
      planet.position.set(1.15, 1.25, 0);
      orbit.add(planet);
      break;
    }

    case 'din-ibadet': {
      // 8-Pointed Geometric Star Pool + Charity Chests
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.2, 1.55), blueMat);
      s1.position.y = 0.1;
      hero.add(s1);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.2, 1.55), skyMat);
      s2.position.y = 0.12;
      s2.rotation.y = Math.PI / 4;
      hero.add(s2);
      const fountainCore = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.72, 24), brassMat);
      fountainCore.position.y = 0.56;
      hero.add(fountainCore);
      const droplet = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), cyanMat);
      droplet.position.y = 1.45;
      orbit.add(droplet);
      break;
    }

    case 'din-ahlak': {
      // 4 Pillars Courtyard + Golden Astrolabe Lantern
      [
        [-0.78, -0.78],
        [0.78, -0.78],
        [-0.78, 0.78],
        [0.78, 0.78],
      ].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.35, 16), silverMat);
        p.position.set(px, 0.68, pz);
        hero.add(p);
      });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2),
        blueMat
      );
      dome.position.y = 1.38;
      hero.add(dome);
      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), brassMat);
      lantern.position.y = 0.85;
      orbit.add(lantern);
      break;
    }

    case 'din-kuran': {
      // Carved Blue Arch + Illuminated Rahle Book Stand
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 16, 48, Math.PI), blueMat);
      arch.position.set(0, 0.75, -0.35);
      hero.add(arch);
      const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.28), blueMat);
      baseL.position.set(-1.1, 0.42, -0.35);
      hero.add(baseL);
      const baseR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.28), blueMat);
      baseR.position.set(1.1, 0.42, -0.35);
      hero.add(baseR);
      const rahle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.78), brassMat);
      rahle.position.set(0, 0.55, 0.25);
      rahle.rotation.x = 0.28;
      hero.add(rahle);
      const starGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), brassMat);
      starGem.position.set(0, 1.45, 0.1);
      orbit.add(starGem);
      break;
    }

    case 'din-dunyadinleri': {
      // 5 Interfaith Unity Pillars arranged in pentagon
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        const p = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.2, 1.05, 16),
          i % 2 === 0 ? blueMat : brassMat
        );
        p.position.set(Math.cos(a) * 0.9, 0.52, Math.sin(a) * 0.9);
        hero.add(p);
      }
      const centerOrb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), skyMat);
      centerOrb.position.y = 1.45;
      orbit.add(centerOrb);
      break;
    }

    // ===== İNGİLİZCE (10) =====
    case 'eng-u1': {
      // Twin Stylized Character Figures + Personality Cube
      const fig1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.55, 8, 16), blueMat);
      fig1.position.set(-0.62, 0.55, 0);
      hero.add(fig1);
      const fig2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.55, 8, 16), cyanMat);
      fig2.position.set(0.62, 0.55, 0);
      hero.add(fig2);
      const traitCube = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), brassMat);
      traitCube.position.set(0, 1.62, 0);
      orbit.add(traitCube);
      break;
    }

    case 'eng-u2': {
      // Archery Target + Arrow + Stadium Torch
      const targetMat = new THREE.MeshStandardMaterial({
        map: makeTargetTexture(textures),
        roughness: 0.3,
        metalness: 0.1,
      });
      const targetStand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 0.9, 16), silverMat);
      targetStand.position.set(0, 0.45, -0.2);
      hero.add(targetStand);
      const board = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 32), targetMat);
      board.rotation.x = Math.PI / 2;
      board.position.set(0, 1.15, -0.15);
      hero.add(board);
      const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 12), brassMat);
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0, 1.15, 0.45);
      orbit.add(arrow);
      break;
    }

    case 'eng-u3': {
      // Nobel Trophy Cup & Historical Timeline Pillars
      const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.35, 24), silverMat);
      cupBase.position.y = 0.18;
      hero.add(cupBase);
      const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.24, 0.75, 24), brassMat);
      cupBowl.position.y = 0.78;
      hero.add(cupBowl);
      const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 28), brassMat);
      medal.rotation.x = Math.PI / 2;
      medal.position.y = 1.68;
      orbit.add(medal);
      break;
    }

    case 'eng-u4': {
      // Savanna Outcrop & Geometric Acacia Tree
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 0.32, 12), silverMat);
      rock.position.y = 0.16;
      hero.add(rock);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.05, 16), brassMat);
      trunk.position.set(-0.2, 0.65, 0);
      hero.add(trunk);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.55, 0.24, 24), emeraldMat);
      canopy.position.set(-0.2, 1.28, 0);
      hero.add(canopy);
      const wildlifeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), cyanMat);
      wildlifeGem.position.set(0.65, 1.5, 0);
      orbit.add(wildlifeGem);
      break;
    }

    case 'eng-u5': {
      // Broadcast TV Screen & Dish Antenna
      const tvCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.98, 0.35), blueMat);
      tvCabinet.position.y = 0.68;
      hero.add(tvCabinet);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.75, 0.38), cyanMat);
      screen.position.y = 0.68;
      hero.add(screen);
      const dish = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 12, 36), brassMat);
      dish.position.y = 1.65;
      orbit.add(dish);
      break;
    }

    case 'eng-u6': {
      // Layered Celebration Cake + Floating Balloons
      const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.88, 0.42, 32), paperMat);
      tier1.position.y = 0.21;
      hero.add(tier1);
      const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.6, 0.36, 32), skyMat);
      tier2.position.y = 0.6;
      hero.add(tier2);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 12), brassMat);
      candle.position.y = 0.95;
      hero.add(candle);
      [-0.75, 0.75].forEach((bx, idx) => {
        const balloon = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 20, 16),
          idx === 0 ? coralMat : brassMat
        );
        balloon.position.set(bx, 1.55, 0);
        orbit.add(balloon);
      });
      break;
    }

    case 'eng-u7': {
      // Friendly Future Robot + Hover Ring
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.55), blueMat);
      torso.position.y = 0.75;
      hero.add(torso);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.46), silverMat);
      head.position.y = 1.44;
      hero.add(head);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.48), cyanMat);
      visor.position.y = 1.45;
      hero.add(visor);
      const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.045, 12, 48), brassMat);
      hoverRing.rotation.x = Math.PI / 2;
      hoverRing.position.y = 0.22;
      orbit.add(hoverRing);
      break;
    }

    case 'eng-u8': {
      // Mini Smart City Block (Museum Dome + Clock Tower + Bakery)
      const museum = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 0.75), silverMat);
      museum.position.set(-0.55, 0.31, 0);
      hero.add(museum);
      const mDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        blueMat
      );
      mDome.position.set(-0.55, 0.62, 0);
      hero.add(mDome);
      const clockTower = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.55, 0.45), blueMat);
      clockTower.position.set(0.62, 0.78, 0);
      hero.add(clockTower);
      const clockSpire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.45, 4), brassMat);
      clockSpire.position.set(0.62, 1.78, 0);
      clockSpire.rotation.y = Math.PI / 4;
      hero.add(clockSpire);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), cyanMat);
      beacon.position.set(0, 2.05, 0);
      orbit.add(beacon);
      break;
    }

    case 'eng-u9': {
      // Wind Turbine & Blue Solar Array
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.55, 16), silverMat);
      mast.position.set(-0.45, 0.78, 0);
      hero.add(mast);
      // 3 rotor blades rotating around hub in orbit group
      const hub = new THREE.Group();
      hub.position.set(-0.45, 1.55, 0.14);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.04), paperMat);
        const ang = (b * Math.PI * 2) / 3;
        blade.position.set(Math.cos(ang) * 0.36, Math.sin(ang) * 0.36, 0);
        blade.rotation.z = ang - Math.PI / 2;
        hub.add(blade);
      }
      orbit.add(hub);
      const solar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.65), blueMat);
      solar.position.set(0.68, 0.45, 0.15);
      solar.rotation.x = 0.45;
      hero.add(solar);
      break;
    }

    case 'eng-u10':
    default: {
      // Multi-Planet Solar System Model (Sun + Earth + Ringed Saturn + Mars)
      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), brassMat);
      sun.position.set(0, 1.25, 0);
      hero.add(sun);
      const saturn = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), cyanMat);
      saturn.position.set(1.15, 1.25, 0);
      orbit.add(saturn);
      const satRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.04, 12, 40), silverMat);
      satRing.position.set(1.15, 1.25, 0);
      satRing.rotation.set(1.15, 0.25, 0);
      orbit.add(satRing);
      const mars = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), coralMat);
      mars.position.set(-0.95, 1.25, 0.35);
      orbit.add(mars);
      break;
    }
  }

  enableShadows(hero);
  enableShadows(orbit);
}

export function buildBeta3DSubjectScene(
  scene: THREE.Scene,
  initialTopicId: string,
  accentHex: string,
  isDark: boolean
): Beta3DSceneHandles {
  const staticTextures: THREE.Texture[] = [];
  const dioramaTextures: THREE.Texture[] = [];

  const disposablesGroup = new THREE.Group();
  scene.add(disposablesGroup);

  const floorMesh = new THREE.Mesh(
    new THREE.CircleGeometry(18, 64),
    new THREE.MeshStandardMaterial({
      map: makeFloorGridTexture(isDark, staticTextures),
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  disposablesGroup.add(floorMesh);

  const centerpieceGroup = new THREE.Group();
  centerpieceGroup.position.set(0, 0, -0.35);
  disposablesGroup.add(centerpieceGroup);

  // Pedestal base
  const lowerStep = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.85, 0.24, 48),
    new THREE.MeshStandardMaterial({
      color: isDark ? '#1A2742' : '#D3E3FD',
      roughness: 0.45,
      metalness: 0.15,
    })
  );
  lowerStep.position.y = 0.12;
  lowerStep.castShadow = true;
  lowerStep.receiveShadow = true;
  centerpieceGroup.add(lowerStep);

  const upperStep = new THREE.Mesh(
    new THREE.CylinderGeometry(2.05, 2.25, 0.24, 48),
    new THREE.MeshStandardMaterial({
      map: makePedestalTopTexture(accentHex, isDark, staticTextures),
      roughness: 0.35,
      metalness: 0.2,
    })
  );
  upperStep.position.y = 0.36;
  upperStep.castShadow = true;
  upperStep.receiveShadow = true;
  centerpieceGroup.add(upperStep);

  const accentRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.08, 0.045, 16, 64),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.28, metalness: 0.65 })
  );
  accentRim.rotation.x = Math.PI / 2;
  accentRim.position.y = 0.48;
  centerpieceGroup.add(accentRim);

  const heroSpinnerGroup = new THREE.Group();
  heroSpinnerGroup.position.set(0, 0.48, 0);
  centerpieceGroup.add(heroSpinnerGroup);

  const orbitGroup = new THREE.Group();
  orbitGroup.position.set(0, 0.48, 0);
  centerpieceGroup.add(orbitGroup);

  // Build initial topic-specific diorama
  let currentLoadedTopicId = '';
  const setTopicDiorama = (topicId: string) => {
    if (topicId === currentLoadedTopicId) return;
    currentLoadedTopicId = topicId;
    disposeChildren(heroSpinnerGroup, dioramaTextures);
    disposeChildren(orbitGroup, dioramaTextures);
    populateTopicDiorama(topicId, heroSpinnerGroup, orbitGroup, accentHex, dioramaTextures);
  };
  setTopicDiorama(initialTopicId);

  // 4 Interactive Option Monoliths (A, B, C, D)
  const letters = ['A', 'B', 'C', 'D'];
  const optionCards: THREE.Group[] = [];
  const optionCrystals: THREE.Mesh[] = [];
  const optionRingMeshes: THREE.Mesh[] = [];
  const arcRadius = 3.05;
  const arcAngles = [-0.66, -0.22, 0.22, 0.66];

  letters.forEach((letter, idx) => {
    const angle = arcAngles[idx];
    const x = Math.sin(angle) * arcRadius;
    const z = Math.cos(angle) * arcRadius - 0.35;

    const cardGroup = new THREE.Group();
    cardGroup.position.set(x, 0, z);
    cardGroup.lookAt(0, 0, -0.35);
    cardGroup.userData = { optionIndex: idx };

    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.54, 0.22, 32),
      new THREE.MeshStandardMaterial({
        color: isDark ? '#192742' : '#D3E3FD',
        roughness: 0.35,
        metalness: 0.2,
      })
    );
    baseMesh.position.y = 0.11;
    baseMesh.userData = { optionIndex: idx };
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    cardGroup.add(baseMesh);

    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.032, 12, 40),
      new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.25, metalness: 0.6 })
    );
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.22;
    ringMesh.userData = { optionIndex: idx };
    cardGroup.add(ringMesh);
    optionRingMeshes.push(ringMesh);

    const tileFrontMat = new THREE.MeshStandardMaterial({
      map: makeOptionBadgeTexture(letter, accentHex, isDark, staticTextures),
      roughness: 0.28,
      metalness: 0.12,
    });
    const tileSideMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.32,
      metalness: 0.35,
    });
    const badgeCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.58, 0.14),
      [tileSideMat, tileSideMat, tileSideMat, tileSideMat, tileFrontMat, tileFrontMat]
    );
    badgeCube.position.y = 0.58;
    badgeCube.userData = { optionIndex: idx };
    badgeCube.castShadow = true;
    badgeCube.receiveShadow = true;
    cardGroup.add(badgeCube);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({ color: '#60A5FA', roughness: 0.18, metalness: 0.45 })
    );
    crystal.position.y = 1.08;
    crystal.userData = { optionIndex: idx };
    crystal.castShadow = true;
    cardGroup.add(crystal);
    optionCrystals.push(crystal);

    disposablesGroup.add(cardGroup);
    optionCards.push(cardGroup);
  });

  const dispose = () => {
    disposeChildren(disposablesGroup, dioramaTextures);
    while (staticTextures.length > 0) {
      staticTextures.pop()?.dispose();
    }
    scene.remove(disposablesGroup);
  };

  return {
    centerpieceGroup,
    heroSpinnerGroup,
    orbitGroup,
    optionCards,
    optionCrystals,
    optionRingMeshes,
    setTopicDiorama,
    dispose,
  };
}
