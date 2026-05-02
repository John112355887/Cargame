class WorldSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.laneCount = options.laneCount ?? 4;
    this.roadWidth = options.roadWidth ?? 6.8;
    this.segmentLength = options.segmentLength ?? 12;
    this.segmentCount = options.segmentCount ?? 12;

    this.roadHalfWidth = this.roadWidth / 2;
    this.laneWidth = this.roadWidth / this.laneCount;

    this.curveStep = options.curveStep ?? 4.0;
    this.centerClamp = options.centerClamp ?? 5.2;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.segments = [];

    this.decorPool = [
      { decor: "forest", weight: 6 },
      { decor: "town", weight: 4 },
      { decor: "lake", weight: 2 },
      { decor: "mountain", weight: 2 }
    ];

    this.turnState = {
      dir: 0,
      remaining: 0
    };
  }

  weightedRandom(list) {
    const total = list.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    for (const item of list) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return list[list.length - 1];
  }

  clampCenterX(x) {
    return THREE.MathUtils.clamp(x, -this.centerClamp, this.centerClamp);
  }

  randomHouseColor() {
    const colors = [0xffb703, 0xff7b7b, 0x90be6d, 0x8ecae6, 0xf4a261, 0xffd166];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  chooseDecor() {
    return this.weightedRandom(this.decorPool).decor;
  }

  chooseSpec() {
    if (this.turnState.remaining > 0) {
      this.turnState.remaining--;
      return {
        turn: this.turnState.dir,
        decor: this.chooseDecor()
      };
    }

    if (Math.random() < 0.35) {
      this.turnState.dir = Math.random() < 0.5 ? -1 : 1;
      this.turnState.remaining = 1 + Math.floor(Math.random() * 2);
      this.turnState.remaining--;
      return {
        turn: this.turnState.dir,
        decor: this.chooseDecor()
      };
    }

    this.turnState.dir = 0;
    this.turnState.remaining = 0;
    return {
      turn: 0,
      decor: this.chooseDecor()
    };
  }

  build(baseZ = 72) {
    this.group.clear();
    this.segments = [];

    let currentX = 0;

    for (let i = 0; i < this.segmentCount; i++) {
      const spec = this.chooseSpec();
      currentX = this.clampCenterX(
        currentX + spec.turn * this.curveStep + (Math.random() - 0.5) * 0.2
      );

      const seg = this.createSegment(spec, currentX);
      seg.position.set(currentX, 0, baseZ - i * this.segmentLength);
      seg.userData.centerX = currentX;
      seg.userData.decor = spec.decor;
      seg.userData.turn = spec.turn;

      this.group.add(seg);
      this.segments.push(seg);
    }
  }

  createSegment(spec, centerX) {
    const segment = new THREE.Group();
    segment.userData.centerX = centerX;
    segment.userData.decor = spec.decor;
    segment.userData.turn = spec.turn;

    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x2b2f35,
      roughness: 1,
      metalness: 0
    });

    const shoulderMat = new THREE.MeshStandardMaterial({
      color: 0x6f695d,
      roughness: 1,
      metalness: 0
    });

    const laneMat = new THREE.MeshStandardMaterial({
      color: 0xf5f5f5,
      roughness: 0.7,
      metalness: 0
    });

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(this.roadWidth, 0.12, this.segmentLength),
      roadMat
    );
    segment.add(road);

    const shoulderL = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.08, this.segmentLength),
      shoulderMat
    );
    shoulderL.position.set(-(this.roadHalfWidth + 0.525), -0.02, 0);
    segment.add(shoulderL);

    const shoulderR = shoulderL.clone();
    shoulderR.position.x = this.roadHalfWidth + 0.525;
    segment.add(shoulderR);

    for (let i = 1; i < this.laneCount; i++) {
      const x = -this.roadHalfWidth + i * this.laneWidth;
      for (let d = 0; d < 5; d++) {
        const dash = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.02, 1.4),
          laneMat
        );
        dash.position.set(x, 0.07, -this.segmentLength / 2 + 1.3 + d * 2.3);
        segment.add(dash);
      }
    }

    const decorGroup = new THREE.Group();
    segment.userData.decorGroup = decorGroup;
    segment.add(decorGroup);

    this.addDecor(decorGroup, spec.decor);

    return segment;
  }

  addDecor(group, decorType) {
    const leftX = -(this.roadHalfWidth + 6.0);
    const rightX = this.roadHalfWidth + 6.0;

    const createTree = () => {
      const g = new THREE.Group();

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.18, 1.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x7b4b2d, roughness: 1 })
      );
      trunk.position.y = 0.6;
      g.add(trunk);

      const leaves = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.78, 0),
        new THREE.MeshStandardMaterial({ color: 0x1ea84b, roughness: 1 })
      );
      leaves.position.y = 1.55;
      g.add(leaves);

      return g;
    };

    const createBush = () => {
      const bush = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.48 + Math.random() * 0.18, 0),
        new THREE.MeshStandardMaterial({ color: 0x168f3f, roughness: 1 })
      );
      bush.position.y = 0.35;
      return bush;
    };

    const createRock = () => {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.35 + Math.random() * 0.2, 0),
        new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 1 })
      );
      rock.position.y = 0.2;
      return rock;
    };

    const createHouse = () => {
      const g = new THREE.Group();

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 2.0, 2.8),
        new THREE.MeshStandardMaterial({
          color: this.randomHouseColor(),
          roughness: 0.95
        })
      );
      body.position.y = 1.0;
      g.add(body);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.0, 1.2, 4),
        new THREE.MeshStandardMaterial({ color: 0x8d4b2d, roughness: 1 })
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 2.45;
      g.add(roof);

      return g;
    };

    const createTallBuilding = () => {
      const floors = 4 + Math.floor(Math.random() * 4);
      const height = 2.8 + floors * 0.95;

      const g = new THREE.Group();

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, height, 3.4),
        new THREE.MeshStandardMaterial({
          color: this.randomHouseColor(),
          roughness: 0.9
        })
      );
      body.position.y = height / 2;
      g.add(body);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 0.2, 3.0),
        new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 1 })
      );
      roof.position.y = height + 0.1;
      g.add(roof);

      return g;
    };

    const createMountain = (scale = 1) => {
      const m = new THREE.Mesh(
        new THREE.ConeGeometry(4.5 * scale, 7.8 * scale, 6),
        new THREE.MeshStandardMaterial({ color: 0x6f86a6, roughness: 1 })
      );
      m.position.y = 3.9 * scale;
      return m;
    };

    const createLake = () => {
      const lake = new THREE.Mesh(
        new THREE.CircleGeometry(4.2, 32),
        new THREE.MeshStandardMaterial({
          color: 0x29b6ff,
          roughness: 0.15,
          metalness: 0.2,
          transparent: true,
          opacity: 0.92
        })
      );
      lake.rotation.x = -Math.PI / 2;
      lake.position.y = 0.02;
      return lake;
    };

    const addScatter = (count, fn, xBase, spread, zStart) => {
      for (let i = 0; i < count; i++) {
        const obj = fn();
        obj.position.set(
          xBase + (Math.random() - 0.5) * spread,
          0,
          zStart + (Math.random() - 0.5) * this.segmentLength * 0.9
        );
        group.add(obj);
      }
    };

    if (decorType === "forest") {
      addScatter(12, createTree, leftX - 1.5, 5.2, -5);
      addScatter(12, createTree, rightX + 1.5, 5.2, 5);
      addScatter(12, createBush, leftX - 0.5, 6.0, 0);
      addScatter(12, createBush, rightX + 0.5, 6.0, 0);
      addScatter(6, createRock, leftX - 0.8, 5.4, -2);
      addScatter(6, createRock, rightX + 0.8, 5.4, 2);
    } else if (decorType === "town") {
      addScatter(4, createTallBuilding, leftX - 0.8, 4.0, -4);
      addScatter(4, createTallBuilding, rightX + 0.8, 4.0, 4);
      addScatter(4, createHouse, leftX + 0.8, 4.4, 1);
      addScatter(4, createHouse, rightX - 0.8, 4.4, -1);
    } else if (decorType === "lake") {
      const lake = createLake();
      lake.position.set(leftX - 0.8, 0, 0);
      group.add(lake);

      addScatter(5, createTree, rightX + 1.0, 4.0, 0);
      addScatter(6, createBush, rightX + 2.0, 4.0, -2);
      addScatter(3, createMountain, rightX + 5.0, 2.0, 2);
    } else if (decorType === "mountain") {
      addScatter(4, createMountain, leftX - 1.4, 3.6, -2);
      addScatter(4, createMountain, rightX + 1.4, 3.6, 2);
      addScatter(5, createTree, leftX - 0.6, 4.8, 2);
      addScatter(5, createTree, rightX + 0.6, 4.8, -2);
    }
  }

  getRoadCenterXAtZ(z) {
    if (this.segments.length === 0) return 0;

    const sorted = [...this.segments].sort((a, b) => b.position.z - a.position.z);

    if (z >= sorted[0].position.z) {
      return sorted[0].userData.centerX ?? 0;
    }

    if (z <= sorted[sorted.length - 1].position.z) {
      return sorted[sorted.length - 1].userData.centerX ?? 0;
    }

    for (let i = 0; i < sorted.length - 1; i++) {
      const front = sorted[i];
      const back = sorted[i + 1];

      if (front.position.z >= z && z >= back.position.z) {
        const t = (z - back.position.z) / (front.position.z - back.position.z);
        const cx0 = back.userData.centerX ?? 0;
        const cx1 = front.userData.centerX ?? 0;
        return cx0 * (1 - t) + cx1 * t;
      }
    }

    return 0;
  }

  getRoadHeadingAtZ(z) {
    const eps = 0.5;
    const x1 = this.getRoadCenterXAtZ(z - eps);
    const x2 = this.getRoadCenterXAtZ(z + eps);
    const dx = x2 - x1;
    return Math.atan2(dx, eps * 2);
  }

  getLaneCentersAtZ(z) {
    const cx = this.getRoadCenterXAtZ(z);
    const centers = [];
    for (let i = 0; i < this.laneCount; i++) {
      centers.push(cx - this.roadHalfWidth + this.laneWidth * (i + 0.5));
    }
    return centers;
  }

  recycleSegment(seg, newSpec, newCenterX, newZ) {
    seg.clear();

    const rebuilt = this.createSegment(newSpec, newCenterX);
    while (rebuilt.children.length > 0) {
      seg.add(rebuilt.children[0]);
    }

    seg.position.set(newCenterX, 0, newZ);
    seg.userData.centerX = newCenterX;
    seg.userData.decor = newSpec.decor;
    seg.userData.turn = newSpec.turn;
  }

  update(speed, dt, playerZ) {
    if (!this.segments.length) return;

    const move = speed * dt;
    const threshold = playerZ + this.segmentLength * 2.0;

    for (const seg of this.segments) {
      seg.position.z += move;
    }

    const getBackmost = () => {
      let backmost = this.segments[0];
      for (let i = 1; i < this.segments.length; i++) {
        if (this.segments[i].position.z < backmost.position.z) {
          backmost = this.segments[i];
        }
      }
      return backmost;
    };

    for (const seg of this.segments) {
      if (seg.position.z > threshold) {
        const backmost = getBackmost();
        const newSpec = this.chooseSpec();
        const newCenterX = this.clampCenterX(
          (backmost.userData.centerX ?? 0) +
          newSpec.turn * this.curveStep +
          (Math.random() - 0.5) * 0.2
        );
        const newZ = backmost.position.z - this.segmentLength;

        this.recycleSegment(seg, newSpec, newCenterX, newZ);
      }
    }
  }
}

window.WorldSystem = WorldSystem;