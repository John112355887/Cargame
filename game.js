class Game {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.clock = new THREE.Clock();

    this.menu = document.getElementById("menu");
    this.startBtn = document.getElementById("startBtn");
    this.hud = document.getElementById("hud");
    this.speedBox = document.getElementById("speedBox");
    this.countdown = document.getElementById("countdown");
    this.countdownText = document.getElementById("countdownText");

    this.input = new InputManager();

    this.world = null;
    this.cars = null;

    this.state = "menu";
    this.canMove = false;

    this.baseSpeed = 18;
    this.roadSpeed = 0;
    this.maxSpeed = 32;
    this.minSpeed = 6.5;

    this.roadWidth = 6.8;
    this.laneCount = 4;

    this.started = false;

    this.viewYaw = 0;
    this.viewPitch = 0;
  }

  init() {
    this.createScene();
    this.createSystems();
    this.bindEvents();
    this.animate();
  }

  createScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8ad6ff);
    this.scene.fog = new THREE.Fog(0x9ddcff, 24, 160);

    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      400
    );
    this.camera.position.set(0, 6, 11);
    this.camera.lookAt(0, 1.2, -1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.body.appendChild(this.renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 1.3);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 2.0);
    sun.position.set(5, 12, 8);
    this.scene.add(sun);

    const hemi = new THREE.HemisphereLight(0x9ed8ff, 0x5ca24a, 0.95);
    this.scene.add(hemi);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 700),
      new THREE.MeshStandardMaterial({ color: 0x5ca84c, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    this.scene.add(ground);

    const skySphere = new THREE.Mesh(
      new THREE.SphereGeometry(240, 32, 16),
      new THREE.MeshBasicMaterial({ color: 0x8ad6ff, side: THREE.BackSide })
    );
    this.scene.add(skySphere);

    for (let i = 0; i < 10; i++) {
      const mountain = new THREE.Mesh(
        new THREE.ConeGeometry(8 + Math.random() * 8, 14 + Math.random() * 8, 6),
        new THREE.MeshStandardMaterial({ color: 0x7387a2, roughness: 1 })
      );
      mountain.position.set(-70 + i * 16, 7, -120 - Math.random() * 100);
      this.scene.add(mountain);
    }
  }

  createSystems() {
    this.world = new WorldSystem(this.scene, {
      laneCount: this.laneCount,
      roadWidth: this.roadWidth,
      segmentCount: 12,
      segmentLength: 12,
      curveStep: 4.0,
      centerClamp: 5.2
    });

    this.world.build(72);

    this.cars = new CarSystem(this.scene, {
      laneCount: this.laneCount,
      roadWidth: this.roadWidth
    });

    this.resetRace();
  }

  resetRace() {
    const roadCenterX = this.world.getRoadCenterXAtZ(0);
    this.cars.resetRaceGrid(roadCenterX);
    this.input.clear();
    this.roadSpeed = 0;
  }

  bindEvents() {
    this.startBtn.addEventListener("click", () => {
      if (this.started) return;
      this.started = true;
      this.beginCountdown();
    });

    window.addEventListener("resize", () => {
      if (!this.camera || !this.renderer) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  beginCountdown() {
    this.menu.style.display = "none";
    this.hud.style.display = "block";
    this.countdown.style.display = "flex";
    this.state = "countdown";
    this.canMove = false;
    this.roadSpeed = 0;
    this.input.clear();
    document.body.style.cursor = "none";

    try {
      this.renderer.domElement.requestPointerLock();
    } catch (_) {}

    const steps = ["3", "2", "1", "GO!"];
    let i = 0;
    this.countdownText.textContent = steps[i];

    const timer = setInterval(() => {
      i++;
      if (i < steps.length) {
        this.countdownText.textContent = steps[i];
      } else {
        clearInterval(timer);
        this.countdown.style.display = "none";
        this.countdownText.textContent = "";
        this.state = "racing";
        this.canMove = true;
        this.roadSpeed = this.baseSpeed;
      }
    }, 850);
  }

  updateSpeed(dt) {
    if (this.state !== "racing") {
      this.roadSpeed = 0;
      return;
    }

    if (this.input.isDown("w")) {
      this.roadSpeed += 18 * dt;
    } else {
      this.roadSpeed -= 4.2 * dt;
    }

    if (this.input.isDown("s")) {
      this.roadSpeed -= 26 * dt;
    }

    this.roadSpeed = THREE.MathUtils.clamp(this.roadSpeed, this.minSpeed, this.maxSpeed);
  }

  resolveCollision(a, b) {
    const dx = a.position.x - b.position.x;
    const dz = a.position.z - b.position.z;

    const closeZ = Math.abs(dz) < 1.8;
    const closeX = Math.abs(dx) < 1.6;
    if (!closeZ || !closeX) return;

    const overlap = 1.6 - Math.abs(dx);
    if (overlap <= 0) return;

    const pushDir = dx >= 0 ? 1 : -1;

    a.position.x += pushDir * overlap * 0.5;
    b.position.x -= pushDir * overlap * 0.5;

    const relVX = (a.userData.velocityX || 0) - (b.userData.velocityX || 0);
    const impulse = -relVX * 0.45;

    a.userData.velocityX += impulse * pushDir;
    b.userData.velocityX -= impulse * pushDir;

    a.userData.velocityX *= 0.94;
    b.userData.velocityX *= 0.94;
  }

  resolveAllCollisions() {
    const vehicles = [this.cars.player, ...this.cars.aiCars];

    for (let i = 0; i < vehicles.length; i++) {
      for (let j = i + 1; j < vehicles.length; j++) {
        this.resolveCollision(vehicles[i], vehicles[j]);
      }
    }
  }

  clampCarToRoad(car) {
    const roadCenterX = this.world.getRoadCenterXAtZ(car.position.z);
    const minX = roadCenterX - this.roadWidth / 2 + 0.7;
    const maxX = roadCenterX + this.roadWidth / 2 - 0.7;

    if (car.position.x < minX) {
      car.position.x = minX;
      car.userData.velocityX *= -0.2;
    }

    if (car.position.x > maxX) {
      car.position.x = maxX;
      car.userData.velocityX *= -0.2;
    }
  }

  updateCamera(mouseDX, mouseDY) {
    const p = this.cars.player;
    const roadAngle = this.world.getRoadHeadingAtZ(p.position.z);

    this.viewYaw += mouseDX * 0.0016;
    this.viewPitch += mouseDY * 0.0012;

    this.viewYaw *= 0.9;
    this.viewPitch *= 0.88;

    this.viewYaw = THREE.MathUtils.clamp(this.viewYaw, -0.28, 0.28);
    this.viewPitch = THREE.MathUtils.clamp(this.viewPitch, -0.18, 0.18);

    const camAngle = roadAngle + this.viewYaw;

    const behindX = -Math.sin(camAngle);
    const behindZ = Math.cos(camAngle);

    const dist = 10.5;
    const height = 5.8;

    this.camera.position.x = THREE.MathUtils.lerp(
      this.camera.position.x,
      p.position.x + behindX * dist,
      0.1
    );

    this.camera.position.y = THREE.MathUtils.lerp(
      this.camera.position.y,
      height - this.viewPitch * 5.5,
      0.08
    );

    this.camera.position.z = THREE.MathUtils.lerp(
      this.camera.position.z,
      p.position.z + behindZ * dist,
      0.1
    );

    const lookAhead = 12;
    this.camera.lookAt(
      p.position.x - behindX * lookAhead,
      1.2 + this.viewPitch * 2.0,
      p.position.z - behindZ * lookAhead
    );
  }

  update() {
    const dt = Math.min(this.clock.getDelta(), 0.033);
    const playerZ = this.cars.player.position.z;

    const mouse = this.input.consumeMouseDelta();
    const steerFromMouse = mouse.dx * 0.018;
    const steerFromKeys = (this.input.isDown("d") ? 1 : 0) - (this.input.isDown("a") ? 1 : 0);
    const steerInput = steerFromMouse + steerFromKeys * 1.1;

    if (this.state === "racing") {
      this.updateSpeed(dt);

      this.world.update(this.roadSpeed, dt, playerZ);

      const roadCenterX = this.world.getRoadCenterXAtZ(playerZ);
      this.cars.updatePlayer(dt, this.canMove, roadCenterX, steerInput);

      const allVehicles = [this.cars.player, ...this.cars.aiCars];
      this.cars.updateAI(dt, this.roadSpeed, this.world, allVehicles, true, playerZ);

      this.resolveAllCollisions();

      this.clampCarToRoad(this.cars.player);
      for (const ai of this.cars.aiCars) {
        this.clampCarToRoad(ai);
      }

      this.speedBox.textContent = `速度：${this.roadSpeed.toFixed(1)}`;
      this.updateCamera(mouse.dx, mouse.dy);
    } else if (this.state === "countdown") {
      const roadCenterX = this.world.getRoadCenterXAtZ(playerZ);
      this.cars.updatePlayer(dt, false, roadCenterX, 0);
      this.cars.updateAI(dt, 0, this.world, [this.cars.player, ...this.cars.aiCars], false, playerZ);
      this.updateCamera(mouse.dx * 0.4, mouse.dy * 0.4);
      this.speedBox.textContent = `速度：0.0`;
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    if (this.scene && this.camera && this.renderer) {
      this.update();
      this.renderer.render(this.scene, this.camera);
    }
  }
}

window.Game = Game;