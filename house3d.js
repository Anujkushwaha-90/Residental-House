import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ==========================================
// 1. Setup Scene, Camera, and Renderer
// ==========================================

const canvas = document.getElementById('canvas3d');
const container = canvas.parentElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080c14);
scene.fog = new THREE.FogExp2(0x080c14, 0.015);

// Camera Setup
const camera = new THREE.PerspectiveCamera(
  45,
  container.clientWidth / container.clientHeight,
  0.1,
  1000
);
camera.position.set(18, 14, 25);

// Renderer Setup
const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Orbit Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxPolarAngle = Math.PI / 2 - 0.05; // Don't go below ground
controls.minDistance = 8;
controls.maxDistance = 50;
controls.target.set(0, 3.5, 0);

// ==========================================
// 2. Lighting System
// ==========================================

const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
sunLight.position.set(15, 30, 15);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 60;
const d = 15;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x8b5cf6, 0.4);
fillLight.position.set(-15, 10, -15);
scene.add(fillLight);

const floorLight = new THREE.PointLight(0xf59e0b, 0.5, 30);
floorLight.position.set(0, 4, 0);
scene.add(floorLight);

// ==========================================
// 3. Build House Structure (3D Objects)
// ==========================================

const roomMeshes = [];
let selectedRoomMesh = null;
let hoveredRoomMesh = null;

// Materials
const colorPalette = {
  vacant: 0xf59e0b,     // Amber
  occupied: 0x6366f1,    // Indigo
  personal: 0x06b6d4,    // Cyan
  selected: 0xd946ef,    // Magenta
  hover: 0xffffff,
  concrete: 0x1e293b,
  slabs: 0x334155
};

// Floor Platform
const groundGeo = new THREE.BoxGeometry(26, 0.4, 14);
const groundMat = new THREE.MeshStandardMaterial({
  color: colorPalette.concrete,
  roughness: 0.8,
  metalness: 0.2
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.position.y = -0.2;
ground.receiveShadow = true;
scene.add(ground);

// Floor Slabs
function createSlab(y) {
  const slabGeo = new THREE.BoxGeometry(22.4, 0.2, 8.4);
  const slabMat = new THREE.MeshStandardMaterial({
    color: colorPalette.slabs,
    roughness: 0.6,
    metalness: 0.3
  });
  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.position.y = y;
  slab.receiveShadow = true;
  slab.castShadow = true;
  scene.add(slab);
}

createSlab(0);
createSlab(2.5);
createSlab(5.0);
createSlab(7.5);

// Structural Columns
function createPillar(x, z, h) {
  const pillarGeo = new THREE.BoxGeometry(0.4, h, 0.4);
  const pillarMat = new THREE.MeshStandardMaterial({ color: colorPalette.slabs, roughness: 0.7 });
  const pillar = new THREE.Mesh(pillarGeo, pillarMat);
  pillar.position.set(x, h/2, z);
  pillar.castShadow = true;
  pillar.receiveShadow = true;
  scene.add(pillar);
}

const pillarCoords = [
  [-11, -4], [-11, 4],
  [11, -4], [11, 4],
  [0, -4], [0, 4]
];
pillarCoords.forEach(coords => {
  createPillar(coords[0], coords[1], 7.5);
});

// Roof Pyramid canopy
const roofGeo = new THREE.ConeGeometry(7, 2, 4);
const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });
const roof = new THREE.Mesh(roofGeo, roofMat);
roof.rotation.y = Math.PI / 4;
roof.position.set(0, 8.5, 0);
roof.scale.set(2.2, 1, 1.2);
roof.castShadow = true;
scene.add(roof);

// ==========================================
// 3.5 Load Sample 3D Model (GLTF)
// ==========================================
const gltfLoader = new GLTFLoader();
const sampleModelUrl = 'https://unpkg.com/three@0.160.0/examples/models/gltf/Soldier.glb';
gltfLoader.load(sampleModelUrl, (gltf) => {
  const model = gltf.scene;
  model.scale.set(3, 3, 3);
  model.position.set(0, 0, 12); // Place it directly in front of the house
  
  // Enable shadows for the model
  model.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  
  scene.add(model);
}, undefined, (error) => {
  console.warn('GLTF load failed, using fallback 3D model.', error);
  // Fallback: A simple 3D Gem/Box
  const fallbackGeo = new THREE.OctahedronGeometry(1.5, 0);
  const fallbackMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.2, metalness: 0.8 });
  const fallbackMesh = new THREE.Mesh(fallbackGeo, fallbackMat);
  fallbackMesh.position.set(0, 2, 12);
  fallbackMesh.castShadow = true;
  scene.add(fallbackMesh);
  
  // Animate the fallback
  function animateFallback() {
    requestAnimationFrame(animateFallback);
    fallbackMesh.rotation.y += 0.02;
    fallbackMesh.rotation.x += 0.01;
  }
  animateFallback();
});


// Create Rooms
const roomsConfig = [
  { roomNo: "101", floor: 1, idx: 0, status: "occupied" },
  { roomNo: "102", floor: 1, idx: 1, status: "occupied" },
  { roomNo: "103", floor: 1, idx: 2, status: "vacant" },
  { roomNo: "104", floor: 1, idx: 3, status: "occupied" },
  { roomNo: "105", floor: 1, idx: 4, status: "occupied" },

  { roomNo: "201", floor: 2, idx: 0, status: "personal" },
  { roomNo: "202", floor: 2, idx: 1, status: "personal" },
  { roomNo: "203", floor: 2, idx: 2, status: "personal" },
  { roomNo: "204", floor: 2, idx: 3, status: "personal" },
  { roomNo: "205", floor: 2, idx: 4, status: "personal" },

  { roomNo: "301", floor: 3, idx: 0, status: "occupied" },
  { roomNo: "302", floor: 3, idx: 1, status: "vacant" },
  { roomNo: "303", floor: 3, idx: 2, status: "occupied" },
  { roomNo: "304", floor: 3, idx: 3, status: "occupied" },
  { roomNo: "305", floor: 3, idx: 4, status: "occupied" }
];

const roomW = 3.6;
const roomH = 2.1;
const roomD = 7.0;
const roomSpacing = 4.2;

roomsConfig.forEach(conf => {
  const x = (conf.idx - 2) * roomSpacing;
  const y = (conf.floor - 1) * 2.5 + 1.25;
  const z = 0;

  const roomGeo = new THREE.BoxGeometry(roomW, roomH, roomD);
  const roomMat = new THREE.MeshStandardMaterial({
    color: colorPalette[conf.status],
    transparent: true,
    opacity: 0.65,
    roughness: 0.3,
    metalness: 0.1,
    side: THREE.DoubleSide
  });

  const mesh = new THREE.Mesh(roomGeo, roomMat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  
  mesh.userData = {
    roomNo: conf.roomNo,
    floor: conf.floor,
    status: conf.status,
    defaultColor: colorPalette[conf.status],
    center: new THREE.Vector3(x, y, z)
  };

  const edges = new THREE.EdgesGeometry(roomGeo);
  const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.15
  }));
  mesh.add(line);

  scene.add(mesh);
  roomMeshes.push(mesh);
});

function syncRoomColorsWithApp() {
  const savedRooms = JSON.parse(localStorage.getItem('resivault_rooms'));
  if (!savedRooms) return;

  roomMeshes.forEach(mesh => {
    const freshRoom = savedRooms.find(r => r.roomNo === mesh.userData.roomNo);
    if (freshRoom && freshRoom.status !== mesh.userData.status) {
      mesh.userData.status = freshRoom.status;
      mesh.userData.defaultColor = colorPalette[freshRoom.status];
      if (mesh !== selectedRoomMesh) {
        mesh.material.color.setHex(mesh.userData.defaultColor);
      }
    }
  });
}

// ==========================================
// 4. Raycasting & Interaction Logic
// ==========================================

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const cameraTargetPos = new THREE.Vector3().copy(controls.target);
const cameraTargetLook = new THREE.Vector3().copy(controls.target);
let isAnimatingCamera = false;

function onMouseMove(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(roomMeshes);

  if (intersects.length > 0) {
    const hitMesh = intersects[0].object;
    
    if (hoveredRoomMesh !== hitMesh) {
      if (hoveredRoomMesh && hoveredRoomMesh !== selectedRoomMesh) {
        hoveredRoomMesh.material.color.setHex(hoveredRoomMesh.userData.defaultColor);
        hoveredRoomMesh.material.opacity = 0.65;
      }

      hoveredRoomMesh = hitMesh;
      document.body.style.cursor = 'pointer';

      if (hoveredRoomMesh !== selectedRoomMesh) {
        hoveredRoomMesh.material.color.setHex(colorPalette.hover);
        hoveredRoomMesh.material.opacity = 0.95;
      }
    }
  } else {
    if (hoveredRoomMesh) {
      if (hoveredRoomMesh !== selectedRoomMesh) {
        hoveredRoomMesh.material.color.setHex(hoveredRoomMesh.userData.defaultColor);
        hoveredRoomMesh.material.opacity = 0.65;
      }
      hoveredRoomMesh = null;
      document.body.style.cursor = 'auto';
    }
  }
}

function selectRoom3D(roomNo, triggerFocus = true) {
  const mesh = roomMeshes.find(m => m.userData.roomNo === roomNo);
  
  if (selectedRoomMesh === mesh) return;

  if (selectedRoomMesh) {
    selectedRoomMesh.material.color.setHex(selectedRoomMesh.userData.defaultColor);
    selectedRoomMesh.material.opacity = 0.65;
  }

  selectedRoomMesh = mesh;

  if (selectedRoomMesh) {
    selectedRoomMesh.material.color.setHex(colorPalette.selected);
    selectedRoomMesh.material.opacity = 0.95;

    window.selectRoom(roomNo);

    if (triggerFocus) {
      const roomCenter = selectedRoomMesh.userData.center;
      cameraTargetLook.copy(roomCenter);
      cameraTargetPos.set(roomCenter.x + 8, roomCenter.y + 6, roomCenter.z + 14);
      isAnimatingCamera = true;
    }
  } else {
    window.selectRoom(null);
  }
}

function onClick(event) {
  if (event.type === 'mouseup' && isDragging) return;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(roomMeshes);

  if (intersects.length > 0) {
    const hitMesh = intersects[0].object;
    selectRoom3D(hitMesh.userData.roomNo, true);
  }
}

let isDragging = false;
let startX = 0;
let startY = 0;

function onMouseDown(e) {
  isDragging = false;
  startX = e.clientX;
  startY = e.clientY;
}

function onMouseUp(e) {
  const diffX = Math.abs(e.clientX - startX);
  const diffY = Math.abs(e.clientY - startY);
  if (diffX > 5 || diffY > 5) {
    isDragging = true;
  }
  onClick(e);
}

// ==========================================
// 5. Dynamic Events and Animation Loop
// ==========================================

window.addEventListener("roomSelectTrigger", (e) => {
  const roomNo = e.detail.roomNo;
  selectRoom3D(roomNo, true);
});

// Auto-focus on tenant room upon loading portal
function checkForTenantFocusOnStart() {
  const currentUser = JSON.parse(localStorage.getItem('resivault_user'));
  if (currentUser && currentUser.role === "tenant" && currentUser.roomNo) {
    // Delay slightly to let standard scene finish loading
    setTimeout(() => {
      selectRoom3D(currentUser.roomNo, true);
    }, 500);
  }
}

function onWindowResize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

window.addEventListener('resize', onWindowResize);
renderer.domElement.addEventListener('mousemove', onMouseMove);
renderer.domElement.addEventListener('mousedown', onMouseDown);
renderer.domElement.addEventListener('mouseup', onMouseUp);

// Sync room colors ONLY when data changes (performance fix)
// Previously this ran 60×/second inside animate(). Now event-driven.
window.addEventListener('roomDataUpdated', () => {
  syncRoomColorsWithApp();
});

// Initial sync on load
syncRoomColorsWithApp();

// Render animation loop
function animate() {
  requestAnimationFrame(animate);

  // Smooth camera zoom/pan interpolation
  if (isAnimatingCamera) {
    controls.target.lerp(cameraTargetLook, 0.08);
    camera.position.lerp(cameraTargetPos, 0.08);

    if (controls.target.distanceTo(cameraTargetLook) < 0.01 && camera.position.distanceTo(cameraTargetPos) < 0.01) {
      isAnimatingCamera = false;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

// Start
animate();
checkForTenantFocusOnStart();
