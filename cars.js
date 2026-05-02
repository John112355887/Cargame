class CarSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.laneCount = options.laneCount ?? 4;
    this.roadWidth = options.roadWidth ?? 6.8;
    this.laneWidth = this.roadWidth / this.laneCount;
    this.carHalfWidth = 0.7;

    this.player = null;
    this.aiCars = [];

    this.buildCars();
  }

  randomColor() {
    const colors = [
      0xff3b30,
      0xff9500,
      0xffcc00,
      0x34c759,
      0x00c7be,
      0x0a84ff,
      0x5e5ce6,
      0xff2d55
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  createSedan(color) {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.42,
      metalness: 0.18
    });

    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.9,
      metalness: 0.05
    });

    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x9fdcff,
      roughness: 0.15,
      metalness: 0.08,
      transparent: true,
      opacity: 0.78
    });

    const underMat = new THREE.MeshStandardMaterial({
      color: 0x2b2b2b,
      roughness: 1
    });

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.28, 0.52, 2.62),
      bodyMat
    );
    body.position.y = 0.52;
    group.add(body);

    const hood = new THREE.Mesh(
      new THREE.BoxGeometry(1.14, 0.2, 0.96),
      bodyMat
    );
    hood.position.set(0, 0.67, 0.96);
    group.add(hood);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.44, 1.02),
      glassMat
    );
    cabin.position.set(0, 0.93, -0.02);
    group.add(cabin);

    const trunk = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.18, 0.64),
      bodyMat
    );
    trunk.position.set(0, 0.69, -0.96);
    group.add(trunk);

    const frontSplitter = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.08, 0.16),
      underMat
    );
    frontSplitter.position.set(0, 0.35, 1.18);
    group.add(frontSplitter);

    const rearBumper = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.08, 0.12),
      underMat
    );
    rearBumper.position.set(0, 0.42, -1.27);
    group.add(rearBumper);

    const spoiler = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.08, 0.12),
      bodyMat
    );
    spoiler.position.set(0, 1.08, -1.16);
    group.add(spoiler);

    const mirrorGeo = new THREE.BoxGeometry(0.12, 0.08, 0.08);
    const mirrorL = new THREE.Mesh(mirrorGeo, darkMat);
    mirrorL.position.set(-0.72, 0.82, 0.2);
    group.add(mirrorL);

    const mirrorR = mirrorL.clone();
    mirrorR.position.x = 0.72;
    group.add(mirrorR);

    const headLightMat = new THREE.MeshStandardMaterial({
      color: 0xfff4ce,
      emissive: 0xffe08a,
      emissiveIntensity: 0.55
    });

    const lightL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.05), headLightMat);
    lightL.position.set(-0.4, 0.6, 1.25);
    group.add(lightL);

    const lightR = lightL.clone();
    lightR.position.x = 0.4;
    group.add(lightR);

    const tailMat = new THREE.MeshStandardMaterial({
      color: 0xff4d4d,
      emissive: 0x8b0000,
      emissiveIntensity: 0.45
    });

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.05), tailMat);
    tailL.position.set(-0.4, 0.6, -1.28);
    group.add(tailL);

    const tailR = tailL.clone();
    tailR.position.x = 0.4;
    group.add(tailR);

    const wheelGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.19, 16);
    const wheelPositions = [
      [-0.54, 0.21, 0.88],
      [0.54, 0.21, 0.88],
      [-0.54, 0.21, -0.88],
      [0.54, 0.21, -0.88]
    ];

    wheelPositions.forEach(([x, y, z]) => {
      const wheel = new THREE.Mesh(wheelGeo, darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, y, z);
      group.add(wheel);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12),
        underMat
      );
      hub.rotation.z = Math.PI / 2;
      hub.position.set(x, y, z);
      group.add(hub);
    });

    group.rotation.y = Math.PI;
    group.scale.set(1.08, 1.08, 1.08);

    group.userData.radius = 0.82;
    group.userData.mass = 1.0;
    group.userData.velocityX = 0;
    group.userData.velocityZ = 0;
    group.userData.targetLaneIndex = 1;
    group.userData.aiThinkTimer = 0;
    group.userData.speedFactor = 1;
    group.userData.baseZ = 0;

    return group;
  }

  clearExistingCars() {
    if (this.player) this.scene.remove(this.player);
    for (const ai of this.aiCars) this.scene.remove(ai);
    this.player = null;
    this.aiCars = [];
  }

  buildCars() {
    this.clearExistingCars();

    this.player = this.createSedan(this.randomColor());
    this.scene.add(this.player);

    for (let i = 0; i < 7; i++) {
      const ai = this.createSedan(this.randomColor());
      this.aiCars.push(ai);
      this.scene.add(ai);
    }
  }

  getLaneCenters(roadCenterX) {
    const centers = [];
    for (let i = 0; i < this.laneCount; i++) {
      centers.push(roadCenterX - this.roadWidth / 2 + this.laneWidth * (i + 0.5));
    }
    return centers;
  }

  getNearestLaneIndex(x, laneCenters) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < laneCenters.length; i++) {
      const d = Math.abs(x - laneCenters[i]);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  resetRaceGrid(roadCenterX = 0) {
    const laneCenters = this.getLaneCenters(roadCenterX);

    const slots = [
      { lane: 1, z: -2.0 },
      { lane: 2, z: -2.0 },
      { lane: 1, z: -5.3 },
      { lane: 2, z: -5.3 },
      { lane: 0, z: -3.7 },
      { lane: 3, z: -3.7 },
      { lane: 0, z: -7.0 },
      { lane: 3, z: -7.0 }
    ];

    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }

    const playerIndex = Math.floor(Math.random() * slots.length);
    const playerSlot = slots[playerIndex];

    this.player.position.set(laneCenters[playerSlot.lane], 0, playerSlot.z);
    this.player.userData.baseZ = playerSlot.z;
    this.player.userData.targetLaneIndex = playerSlot.lane;
    this.player.userData.velocityX = 0;
    this.player.userData.velocityZ = 0;
    this.player.rotation.set(0, Math.PI, 0);

    let aiIndex = 0;
    for (let i = 0; i < slots.length; i++) {
      if (i === playerIndex) continue;

      const ai = this.aiCars[aiIndex++];
      const slot = slots[i];

      ai.position.set(laneCenters[slot.lane], 0, slot.z);
      ai.userData.targetLaneIndex = slot.lane;
      ai.userData.velocityX = 0;
      ai.userData.velocityZ = 0;
      ai.userData.speedFactor = 0.88 + Math.random() * 0.22;
      ai.userData.bonusSpeed = 1.8 + Math.random() * 2.8;
      ai.userData.wobble = Math.random() * Math.PI * 2;
      ai.userData.aiThinkTimer = 0.3 + Math.random() * 1.2;
      ai.rotation.set(0, Math.PI, 0);
    }

    return this.player.position.z;
  }

  updatePlayer(dt, canMove, roadCenterX, steerInput) {
    const laneCenters = this.getLaneCenters(roadCenterX);

    this.player.position.z = this.player.userData.baseZ;

    if (canMove) {
      this.player.userData.velocityX += steerInput * 26 * dt;
      this.player.userData.velocityX *= Math.pow(0.88, dt * 60);

      const maxVX = 6.2;
      this.player.userData.velocityX = THREE.MathUtils.clamp(
        this.player.userData.velocityX,
        -maxVX,
        maxVX
      );

      this.player.position.x += this.player.userData.velocityX * dt;
    } else {
      this.player.userData.velocityX *= Math.pow(0.82, dt * 60);
    }

    const minX = roadCenterX - this.roadWidth / 2 + this.carHalfWidth;
    const maxX = roadCenterX + this.roadWidth / 2 - this.carHalfWidth;

    if (this.player.position.x < minX) {
      this.player.position.x = minX;
      this.player.userData.velocityX *= -0.25;
    }

    if (this.player.position.x > maxX) {
      this.player.position.x = maxX;
      this.player.userData.velocityX *= -0.25;
    }

    this.player.rotation.z = THREE.MathUtils.lerp(
      this.player.rotation.z,
      -this.player.userData.velocityX * 0.035,
      0.14
    );

    const nearestLane = this.getNearestLaneIndex(this.player.position.x, laneCenters);
    this.player.userData.targetLaneIndex = nearestLane;
  }

  getLaneIndexForVehicle(vehicle, world) {
    const laneCenters = this.getLaneCenters(world.getRoadCenterXAtZ(vehicle.position.z));
    return this.getNearestLaneIndex(vehicle.position.x, laneCenters);
  }

  findGapAhead(ai, laneIndex, world, vehicles) {
    let minGap = 99;

    for (const other of vehicles) {
      if (other === ai) continue;

      const laneCenters = this.getLaneCenters(world.getRoadCenterXAtZ(other.position.z));
      const otherLane = this.getNearestLaneIndex(other.position.x, laneCenters);
      if (otherLane !== laneIndex) continue;

      const dz = other.position.z - ai.position.z;
      if (dz > 0) minGap = Math.min(minGap, dz);
    }

    return minGap;
  }

  chooseBestLane(ai, world, vehicles) {
    const currentLaneCenters = this.getLaneCenters(world.getRoadCenterXAtZ(ai.position.z));
    const currentLane = this.getNearestLaneIndex(ai.position.x, currentLaneCenters);

    let bestLane = currentLane;
    let bestScore = -Infinity;

    for (let lane = 0; lane < this.laneCount; lane++) {
      let aheadGap = 99;
      let behindGap = 99;

      for (const other of vehicles) {
        if (other === ai) continue;

        const laneCenters = this.getLaneCenters(world.getRoadCenterXAtZ(other.position.z));
        const otherLane = this.getNearestLaneIndex(other.position.x, laneCenters);
        if (otherLane !== lane) continue;

        const dz = other.position.z - ai.position.z;
        if (dz >= 0) aheadGap = Math.min(aheadGap, dz);
        else behindGap = Math.min(behindGap, -dz);
      }

      const lanePenalty = Math.abs(lane - currentLane) * 0.45;
      const score = Math.min(aheadGap, behindGap) - lanePenalty;

      if (aheadGap > 5.5 && behindGap > 2.5 && score > bestScore) {
        bestScore = score;
        bestLane = lane;
      }
    }

    return bestLane;
  }

  respawnAI(ai, playerZ, world) {
    const laneCenters = this.getLaneCenters(world.getRoadCenterXAtZ(playerZ));
    const lane = Math.floor(Math.random() * this.laneCount);

    ai.position.z = playerZ - 42 - Math.random() * 18;
    ai.position.x = laneCenters[lane];
    ai.userData.targetLaneIndex = lane;
    ai.userData.velocityX = 0;
    ai.userData.velocityZ = 0;
    ai.userData.speedFactor = 0.88 + Math.random() * 0.22;
    ai.userData.bonusSpeed = 1.8 + Math.random() * 2.8;
    ai.userData.wobble = Math.random() * Math.PI * 2;
    ai.userData.aiThinkTimer = 0.3 + Math.random() * 1.2;
  }

  updateAI(dt, roadSpeed, world, vehicles, racing, playerZ) {
    for (const ai of this.aiCars) {
      const laneCenters = this.getLaneCenters(world.getRoadCenterXAtZ(ai.position.z));

      if (!racing) {
        const targetX = laneCenters[ai.userData.targetLaneIndex ?? 1];
        ai.position.x = THREE.MathUtils.lerp(ai.position.x, targetX, 0.12);
        ai.rotation.z = THREE.MathUtils.lerp(ai.rotation.z, 0, 0.1);
        continue;
      }

      ai.userData.aiThinkTimer -= dt;

      const currentLane = this.getNearestLaneIndex(ai.position.x, laneCenters);
      const gapAhead = this.findGapAhead(ai, currentLane, world, vehicles);

      if (ai.userData.aiThinkTimer <= 0) {
        ai.userData.aiThinkTimer = 0.45 + Math.random() * 0.8;

        let chosenLane = currentLane;

        if (gapAhead < 7.5) {
          chosenLane = this.chooseBestLane(ai, world, vehicles);
        } else if (Math.random() < 0.15) {
          chosenLane = this.chooseBestLane(ai, world, vehicles);
        }

        ai.userData.targetLaneIndex = chosenLane;
      }

      const targetLane = ai.userData.targetLaneIndex ?? currentLane;
      const targetX = laneCenters[targetLane];

      const roadFactor = 0.92 + ai.userData.speedFactor * 0.18;
      let targetSpeed = roadSpeed * roadFactor + ai.userData.bonusSpeed;

      if (gapAhead < 4.5) targetSpeed *= 0.48;
      else if (gapAhead < 7.5) targetSpeed *= 0.72;

      if (Math.abs(targetX - ai.position.x) > 0.1) {
        ai.userData.velocityX += Math.sign(targetX - ai.position.x) * 8.5 * dt;
      } else {
        ai.userData.velocityX *= Math.pow(0.85, dt * 60);
      }

      ai.userData.velocityX = THREE.MathUtils.clamp(ai.userData.velocityX, -4.2, 4.2);
      ai.position.x += ai.userData.velocityX * dt;
      ai.position.z += targetSpeed * dt;
      ai.rotation.z = THREE.MathUtils.lerp(ai.rotation.z, ai.userData.velocityX * -0.05, 0.08);

      const roadCenterX = world.getRoadCenterXAtZ(ai.position.z);
      const minX = roadCenterX - this.roadWidth / 2 + this.carHalfWidth;
      const maxX = roadCenterX + this.roadWidth / 2 - this.carHalfWidth;

      if (ai.position.x < minX) {
        ai.position.x = minX;
        ai.userData.velocityX *= -0.25;
      }

      if (ai.position.x > maxX) {
        ai.position.x = maxX;
        ai.userData.velocityX *= -0.25;
      }

      if (ai.position.z > playerZ + 28) {
        this.respawnAI(ai, playerZ, world);
      }
    }
  }
}

window.CarSystem = CarSystem;