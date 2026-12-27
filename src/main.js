import * as THREE from 'three';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87a8c0);
scene.fog = new THREE.Fog(0x87a8c0, 35, 150);

const camera = new THREE.PerspectiveCamera(
  70, innerWidth / innerHeight, 0.1, 300
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;

document.body.appendChild(renderer.domElement);

scene.add(
  new THREE.HemisphereLight(0xffffff, 0x39434d, 2)
);

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-30, 60, 30);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const materials = new Map();

function material(color) {
  if (!materials.has(color)) {
    materials.set(color,
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.85
      })
    );
  }
  return materials.get(color);
}

function box(x, y, z, sx, sy, sz, color, parent = scene) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    material(color)
  );

  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  return mesh;
}

// Земля
box(0, -0.5, 0, 180, 1, 180, 0x56634f);

// Дороги
box(0, 0.02, 0, 180, 0.05, 13, 0x292d31);
box(0, 0.03, 0, 13, 0.05, 180, 0x292d31);

// Разметка
for (let i = -80; i < 90; i += 12) {
  box(i, 0.07, 0, 5, 0.025, 0.18, 0xe4d9b5);
  box(0, 0.07, i, 0.18, 0.025, 5, 0xe4d9b5);
}

// Здания
const colors = [
  0x89939b, 0xb4a28b, 0x687b8a,
  0xa5a5a0, 0x6d737a
];

for (let x = -65; x <= 65; x += 22) {
  for (let z = -65; z <= 65; z += 22) {
    if (Math.abs(x) < 18 || Math.abs(z) < 18) continue;
    if (Math.abs(x + 20) < 15 &&
        Math.abs(z + 20) < 15) continue;

    const h = 8 + Math.random() * 25;
    const w = 8 + Math.random() * 5;

    box(x, h / 2, z, w, h, w,
      colors[Math.floor(Math.random() * colors.length)]
    );

    for (let y = 3; y < h - 1; y += 3) {
      box(x, y, z + w / 2 + 0.02,
        1.3, 1.4, 0.06, 0x9dd4e9);
    }
  }
}

// Больница
box(-20, 5, -20, 17, 10, 15, 0xe5e8e8);
box(-20, 10.5, -20, 19, 1, 17, 0xc83e3e);
box(-20, 6, -12.3, 7, 1.5, 0.2, 0xd83d3d);

// Персонаж
const player = new THREE.Group();
scene.add(player);

const skin = 0xd9a47c;
const clothes = 0x263b57;
const pants = 0x20252d;
const shoes = 0x171717;

box(0, 1.35, 0, 0.65, 0.85, 0.35, clothes, player);
box(0, 2.05, 0, 0.42, 0.42, 0.42, skin, player);

const leftArm = box(
  -0.48, 1.35, 0, 0.2, 0.8, 0.22, skin, player
);

const rightArm = box(
  0.48, 1.35, 0, 0.2, 0.8, 0.22, skin, player
);

const leftLeg = box(
  -0.19, 0.45, 0, 0.23, 0.85, 0.25, pants, player
);

const rightLeg = box(
  0.19, 0.45, 0, 0.23, 0.85, 0.25, pants, player
);

box(-0.19, 0.08, 0.08, 0.28, 0.16, 0.4, shoes, player);
box(0.19, 0.08, 0.08, 0.28, 0.16, 0.4, shoes, player);

// Аптечка
const medkit = new THREE.Group();
scene.add(medkit);

box(0, 0, 0, 0.8, 0.45, 0.55, 0xe9e9e9, medkit);
box(0, 0, 0.29, 0.15, 0.35, 0.03, 0xe43b3b, medkit);
box(0, 0, 0.29, 0.35, 0.12, 0.04, 0xe43b3b, medkit);

medkit.position.set(4, 0.35, 4);

// Пострадавший
const victim = new THREE.Group();
scene.add(victim);

box(0, 0, 0, 0.6, 0.9, 0.35, 0x8b3d3d, victim);

const head = new THREE.Mesh(
  new THREE.SphereGeometry(0.22, 16, 16),
  material(skin)
);

head.position.y = 0.55;
victim.add(head);

victim.rotation.z = Math.PI / 2;
victim.position.set(-5, 0.35, 5);

let hasMedkit = false;
let rescued = false;
let ragdoll = false;
let health = 100;

const message = document.getElementById('message');
const status = document.getElementById('status');

let moveX = 0;
let moveY = 0;
let joystickActive = false;

const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');

function joystickMove(event) {
  const rect = joystick.getBoundingClientRect();
  const dx = event.clientX - rect.left - rect.width / 2;
  const dy = event.clientY - rect.top - rect.height / 2;

  const distance = Math.min(38, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);

  const x = Math.cos(angle) * distance;
  const y = Math.sin(angle) * distance;

  stick.style.transform = `translate(${x}px, ${y}px)`;

  moveX = x / 38;
  moveY = y / 38;
}

joystick.addEventListener('pointerdown', event => {
  joystickActive = true;
  joystick.setPointerCapture(event.pointerId);
  joystickMove(event);
});

joystick.addEventListener('pointermove', event => {
  if (joystickActive) joystickMove(event);
});

function resetJoystick() {
  joystickActive = false;
  moveX = 0;
  moveY = 0;
  stick.style.transform = 'translate(0, 0)';
}

joystick.addEventListener('pointerup', resetJoystick);
joystick.addEventListener('pointercancel', resetJoystick);

const keys = {};

addEventListener('keydown', event => {
  keys[event.key.toLowerCase()] = true;
});

addEventListener('keyup', event => {
  keys[event.key.toLowerCase()] = false;
});

// Ragdoll
document.getElementById('ragdoll').onclick = () => {
  ragdoll = !ragdoll;

  message.textContent = ragdoll
    ? 'Режим RAGDOLL включён'
    : 'Ты снова стоишь';
};

// Взаимодействие
document.getElementById('interact').onclick = () => {
  const d1 = player.position.distanceTo(medkit.position);
  const d2 = player.position.distanceTo(victim.position);

  if (!hasMedkit && d1 < 3) {
    hasMedkit = true;
    scene.remove(medkit);
    message.textContent = 'Аптечка найдена!';
    return;
  }

  if (hasMedkit && !rescued && d2 < 3) {
    rescued = true;
    scene.remove(victim);
    message.textContent = 'Пострадавший спасён!';
    health = 100;
    status.textContent = 'Здоровье: ' + health;
    return;
  }

  message.textContent = 'Подойди ближе к объекту';
};

// Игровой цикл
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  const forward =
    moveY + (keys['s'] ? 1 : 0) - (keys['w'] ? 1 : 0);

  const sideways =
    moveX + (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0);

  const direction = new THREE.Vector3(
    sideways, 0, forward
  );

  if (direction.length() > 1) direction.normalize();

  const speed = ragdoll ? 1.2 : 4;

  player.position.addScaledVector(direction, speed * delta);

  player.position.x = THREE.MathUtils.clamp(
    player.position.x, -85, 85
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z, -85, 85
  );

  if (direction.length() > 0.05) {
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }

  if (!ragdoll) {
    const swing = direction.length() > 0.05
      ? Math.sin(clock.elapsedTime * 9) * 0.45
      : 0;

    leftArm.rotation.x = swing;
    rightArm.rotation.x = -swing;
    leftLeg.rotation.x = -swing;
    rightLeg.rotation.x = swing;

    player.rotation.z = 0;
  } else {
    player.rotation.z = 0.8;
    leftArm.rotation.x = 1.5;
    rightArm.rotation.x = -1.5;
    leftLeg.rotation.x = 0.8;
    rightLeg.rotation.x = -0.8;
  }

  const offset = new THREE.Vector3(0, 5, -8);
  offset.applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    player.rotation.y
  );

  const target = player.position.clone().add(offset);
  camera.position.lerp(target, 0.08);

  camera.lookAt(
    player.position.x,
    player.position.y + 1,
    player.position.z
  );

  renderer.render(scene, camera);
}

animate();

document.getElementById('loading').style.display = 'none';

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
