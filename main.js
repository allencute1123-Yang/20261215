// ============================================================================
// 1. 基本場景、相機與渲染器設定
// ============================================================================
const canvas = document.getElementById("town-canvas");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // 晴朗天空藍
scene.fog = new THREE.Fog(0x87ceeb, 25, 65);   // 遠景微霧增加立體感

// 透視相機：視角 60 度，近裁剪 0.1，遠裁剪 100
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);

// 網頁渲染器：開啟抗鋸齒與陰影
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

// ============================================================================
// 2. 光源佈置（環境光 + 太陽光方向光）
// ============================================================================
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfff5e4, 0.8);
dirLight.position.set(15, 25, 15);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.left = -25;
dirLight.shadow.camera.right = 25;
dirLight.shadow.camera.top = 25;
dirLight.shadow.camera.bottom = -25;
scene.add(dirLight);

// ============================================================================
// 3. 打造 40x40 草地與十字道路
// ============================================================================
const groundGeo = new THREE.PlaneGeometry(40, 40);
const groundMat = new THREE.MeshLambertMaterial({ color: 0x56a846 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 十字柏油道路（南北向與東西向各一條）
const roadMat = new THREE.MeshLambertMaterial({ color: 0x3b3f46 });
const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(5, 40), roadMat);
roadNS.rotation.x = -Math.PI / 2;
roadNS.position.y = 0.01;
roadNS.receiveShadow = true;
scene.add(roadNS);

const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(40, 5), roadMat);
roadEW.rotation.x = -Math.PI / 2;
roadEW.position.y = 0.01;
roadEW.receiveShadow = true;
scene.add(roadEW);

// 道路白色虛線裝飾
const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (let i = -18; i <= 18; i += 3) {
  if (Math.abs(i) < 3) continue;
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 1.4), stripeMat);
  s1.rotation.x = -Math.PI / 2;
  s1.position.set(0, 0.02, i);
  scene.add(s1);

  const s2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.25), stripeMat);
  s2.rotation.x = -Math.PI / 2;
  s2.position.set(i, 0.02, 0);
  scene.add(s2);
}

// ============================================================================
// 4. 建造房子（1 棟一般民宅 + 3 棟可進入的主題店家）與碰撞箱清單
// ============================================================================
const obstacles = []; // 存放建築物與樹幹的矩形碰撞邊界 { minX, maxX, minZ, maxZ }
const shops = [];     // 存放所有可開門進入的店家資料

/**
 * 建立一般民宅（無互動功能）
 */
function createHouse(x, z, w, h, d, wallColor, roofColor, rotY = 0) {
  const houseGroup = new THREE.Group();
  houseGroup.position.set(x, 0, z);
  houseGroup.rotation.y = rotY;

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color: wallColor })
  );
  wall.position.y = h / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  houseGroup.add(wall);

  const roofRadius = Math.max(w, d) * 0.78;
  const roofHeight = h * 0.65;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(roofRadius, roofHeight, 4),
    new THREE.MeshLambertMaterial({ color: roofColor })
  );
  roof.position.y = h + roofHeight / 2;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  houseGroup.add(roof);

  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.0, 0.15),
    new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
  );
  doorMesh.position.set(0, 1.0, d / 2 + 0.05);
  houseGroup.add(doorMesh);

  scene.add(houseGroup);

  const isRotated = Math.abs(Math.sin(rotY)) > 0.5;
  const realW = isRotated ? d : w;
  const realD = isRotated ? w : d;
  obstacles.push({
    minX: x - realW / 2 - 0.4,
    maxX: x + realW / 2 + 0.4,
    minZ: z - realD / 2 - 0.4,
    maxZ: z + realD / 2 + 0.4
  });
}

/**
 * 用 CanvasTexture 繪製店家屋頂發光招牌
 */
function createSignTexture(text, bgColor, borderColor, textColor) {
  const signCanvas = document.createElement("canvas");
  signCanvas.width = 512;
  signCanvas.height = 160;
  const ctx = signCanvas.getContext("2d");

  // 招牌底色與邊框
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  // 發光文字
  ctx.font = "bold 54px 'Microsoft JhengHei', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = borderColor;
  ctx.shadowBlur = 20;
  ctx.fillStyle = textColor;
  ctx.fillText(text, 256, 82);

  return new THREE.CanvasTexture(signCanvas);
}

/**
 * 建立可進入的主題店家（包含招牌、可繞軸旋轉的門、門口互動點與關卡網址）
 */
function createInteractiveShop(config) {
  const {
    id, name, gameUrl, x, z, w, h, d, rotY,
    wallColor, roofColor, doorColor,
    signText, signBg, signBorder, signTextColor
  } = config;

  const shopGroup = new THREE.Group();
  shopGroup.position.set(x, 0, z);
  shopGroup.rotation.y = rotY;

  // 建築主體
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color: wallColor })
  );
  wall.position.y = h / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  shopGroup.add(wall);

  // 四角錐屋頂
  const roofRadius = Math.max(w, d) * 0.78;
  const roofHeight = h * 0.58;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(roofRadius, roofHeight, 4),
    new THREE.MeshLambertMaterial({ color: roofColor })
  );
  roof.position.y = h + roofHeight / 2;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  shopGroup.add(roof);

  // 屋頂招牌
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.7, 0.3),
    new THREE.MeshBasicMaterial({
      map: createSignTexture(signText, signBg, signBorder, signTextColor)
    })
  );
  signBoard.position.set(0, h + 0.9, d / 2 + 0.2);
  shopGroup.add(signBoard);

  // 黑色門洞（門開時露出的內部空間）
  const doorHole = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 2.5),
    new THREE.MeshBasicMaterial({ color: 0x05020a })
  );
  doorHole.position.set(0, 1.25, d / 2 + 0.02);
  shopGroup.add(doorHole);

  // 可旋轉的門（樞紐放在門左側邊緣）
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.8, 0, d / 2 + 0.05);

  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 2.5, 0.12),
    new THREE.MeshLambertMaterial({ color: doorColor })
  );
  doorPanel.position.set(0.8, 1.25, 0);
  doorPivot.add(doorPanel);
  shopGroup.add(doorPivot);

  scene.add(shopGroup);

  // 依據旋轉角度計算世界座標中的碰撞盒
  const isRotated = Math.abs(Math.sin(rotY)) > 0.5;
  const realW = isRotated ? d : w;
  const realD = isRotated ? w : d;
  obstacles.push({
    minX: x - realW / 2 - 0.4,
    maxX: x + realW / 2 + 0.4,
    minZ: z - realD / 2 - 0.4,
    maxZ: z + realD / 2 + 0.4
  });

  // 計算世界座標中的「門口觸發點」與「門內目標點」
  // 局部座標中，建築正面朝向 +Z 方向
  const forwardVec = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const triggerPos = new THREE.Vector3(x, 0, z).addScaledVector(forwardVec, d / 2 + 0.8);
  const insidePos  = new THREE.Vector3(x, 0, z).addScaledVector(forwardVec, d / 2 - 0.4);

  shops.push({
    id,
    name,
    gameUrl,
    borderColor: signBorder,
    doorPivot,
    forwardVec,
    enterYaw: rotY + Math.PI, // 進門時主角面向店內（與正面方向相反）
    exitYaw: rotY,            // 出門時主角面向店外（與正面方向相同）
    triggerPos,
    insidePos
  });
}

// ----------------------------------------------------------------------------
// 放置 4 棟建築（3 棟主題店家 + 1 棟普通民宅，分佈在四個象限）
// ----------------------------------------------------------------------------

// 1. 右上方象限：GAME 電玩店（深紫色，門口朝南面向東西向道路）
createInteractiveShop({
  id: "arcade",
  name: "電玩店",
  gameUrl: "game/index.html",
  x: 10, z: -10, w: 7.5, h: 4.6, d: 6.5, rotY: 0,
  wallColor: 0x2b1055, roofColor: 0x160730, doorColor: 0xff2a85,
  signText: "GAME 電玩店", signBg: "#0e051d", signBorder: "#ff2a85", signTextColor: "#ff77b7"
});

// 2. 左上方象限：數學文具店（天藍色，門口朝南面向東西向道路）
createInteractiveShop({
  id: "math",
  name: "數學文具店",
  gameUrl: "game/index.html?subject=math",
  x: -10, z: -10, w: 7.0, h: 4.4, d: 6.0, rotY: 0,
  wallColor: 0x1d4ed8, roofColor: 0x1e3a8a, doorColor: 0x38bdf8,
  signText: "數學 文具店", signBg: "#081c3a", signBorder: "#38bdf8", signTextColor: "#bae6fd"
});

// 3. 左下方象限：國文餐廳（暖橘紅中式風格，門口朝東面向南北向道路）
createInteractiveShop({
  id: "chinese",
  name: "國文餐廳",
  gameUrl: "game/index.html?subject=chinese",
  x: -10, z: 10, w: 7.0, h: 4.4, d: 6.0, rotY: Math.PI / 2,
  wallColor: 0xb91c1c, roofColor: 0x7f1d1d, doorColor: 0xfbbf24,
  signText: "國文 餐廳", signBg: "#2b0909", signBorder: "#fbbf24", signTextColor: "#fef08a"
});

// 4. 右下方象限：普通小鎮民宅（薄荷綠牆 + 藍屋頂，門口朝北）
createHouse(10, 10, 5.5, 3.8, 5.5, 0x70c1b3, 0x247ba0, Math.PI);

// ============================================================================
// 5. 種植 18 棵不同顏色的樹（避開所有店家門口動線）
// ============================================================================
const treePositions = [
  [-17, -17], [-16, -4], [-4, -15], [-17, 4], [-16, 16], [-4, 16],
  [4, 16], [16, 16], [17, 4], [17, -4], [17, -16], [4, -17],
  [-4, -4], [4, 5], [-4, 5], [15, -13], [-15, -15], [14, 15]
];
const leafColors = [0x2d6a4f, 0x40916c, 0x52b788, 0x74c69d, 0x8ac926, 0xffca3a];

treePositions.forEach(([tx, tz], idx) => {
  const tree = new THREE.Group();
  tree.position.set(tx, 0, tz);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8),
    new THREE.MeshLambertMaterial({ color: 0x6f4e37 })
  );
  trunk.position.y = 0.8;
  trunk.castShadow = true;
  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.3, 2.8, 8),
    new THREE.MeshLambertMaterial({ color: leafColors[idx % leafColors.length] })
  );
  leaves.position.y = 2.6;
  leaves.castShadow = true;
  tree.add(leaves);

  scene.add(tree);

  obstacles.push({
    minX: tx - 0.5,
    maxX: tx + 0.5,
    minZ: tz - 0.5,
    maxZ: tz + 0.5
  });
});

// ============================================================================
// 6. 打造主角模型（方塊身體、球形頭、圓柱手腳 + 紅色帽子）
// ============================================================================
const player = new THREE.Group();
player.position.set(0, 0, 5); // 出生在十字路口南方道路上

const bodyMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.7, 0.85, 0.45),
  new THREE.MeshLambertMaterial({ color: 0x3a86ff })
);
bodyMesh.position.y = 1.05;
bodyMesh.castShadow = true;
player.add(bodyMesh);

const headMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.36, 16, 16),
  new THREE.MeshLambertMaterial({ color: 0xffd1a9 })
);
headMesh.position.y = 1.82;
headMesh.castShadow = true;
player.add(headMesh);

const hatGroup = new THREE.Group();
hatGroup.position.set(0, 2.08, 0);
const hatCrown = new THREE.Mesh(
  new THREE.CylinderGeometry(0.34, 0.37, 0.25, 16),
  new THREE.MeshLambertMaterial({ color: 0xe63946 })
);
const hatBrim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.45, 0.45, 0.06, 16),
  new THREE.MeshLambertMaterial({ color: 0xe63946 })
);
hatBrim.position.set(0, -0.1, 0.08);
hatGroup.add(hatCrown, hatBrim);
player.add(hatGroup);

function createLimb(x, y, radius, length, color) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 10),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.position.y = -length / 2;
  mesh.castShadow = true;
  pivot.add(mesh);
  player.add(pivot);
  return pivot;
}

const leftArm  = createLimb(-0.48, 1.42, 0.11, 0.65, 0xffd1a9);
const rightArm = createLimb(0.48, 1.42, 0.11, 0.65, 0xffd1a9);
const leftLeg  = createLimb(-0.2, 0.65, 0.13, 0.65, 0x1d3557);
const rightLeg = createLimb(0.2, 0.65, 0.13, 0.65, 0x1d3557);

scene.add(player);

// ============================================================================
// 7. 輸入控制（支援鍵盤 WASD / 方向鍵 / E 鍵，以及手機虛擬按鈕）
// ============================================================================
const keys = { forward: false, backward: false, left: false, right: false };

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "w" || e.key === "ArrowUp")    keys.forward = true;
  if (k === "s" || e.key === "ArrowDown")  keys.backward = true;
  if (k === "a" || e.key === "ArrowLeft")  keys.left = true;
  if (k === "d" || e.key === "ArrowRight") keys.right = true;
  if (k === "e") tryOpenDoor();
});

window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (k === "w" || e.key === "ArrowUp")    keys.forward = false;
  if (k === "s" || e.key === "ArrowDown")  keys.backward = false;
  if (k === "a" || e.key === "ArrowLeft")  keys.left = false;
  if (k === "d" || e.key === "ArrowRight") keys.right = false;
});

function bindTouchBtn(id, keyName) {
  const btn = document.getElementById(id);
  const start = (e) => { e.preventDefault(); keys[keyName] = true; btn.classList.add("pressed"); };
  const end   = (e) => { e.preventDefault(); keys[keyName] = false; btn.classList.remove("pressed"); };
  btn.addEventListener("touchstart", start, { passive: false });
  btn.addEventListener("touchend", end, { passive: false });
  btn.addEventListener("mousedown", start);
  btn.addEventListener("mouseup", end);
  btn.addEventListener("mouseleave", end);
}

bindTouchBtn("btn-up", "forward");
bindTouchBtn("btn-down", "backward");
bindTouchBtn("btn-left", "left");
bindTouchBtn("btn-right", "right");

const actionBtn = document.getElementById("btn-action");
actionBtn.addEventListener("touchstart", (e) => { e.preventDefault(); tryOpenDoor(); }, { passive: false });
actionBtn.addEventListener("click", () => tryOpenDoor());

// ============================================================================
// 8. 狀態機與多店家進店 / 出店過場動畫邏輯
// ============================================================================
let gameState = "explore"; // "explore" | "entering" | "playing" | "exiting"
let stateTimer = 0;
let walkCycle = 0;
let nearbyShop = null; // 目前靠近的店家物件
let activeShop = null; // 目前正在進入或遊玩的店家物件

const hintBox = document.getElementById("hint-box");
const clearBanner = document.getElementById("clear-banner");
const fadeOverlay = document.getElementById("fade-overlay");
const gameFrame = document.getElementById("game-frame");

/**
 * 找出目前距離主角 2.2 公尺內最近的店家
 */
function findNearbyShop() {
  let closest = null;
  let minDist = 2.2;
  for (const shop of shops) {
    const dist = player.position.distanceTo(shop.triggerPos);
    if (dist <= minDist) {
      minDist = dist;
      closest = shop;
    }
  }
  return closest;
}

/**
 * 嘗試打開眼前店家的門
 */
function tryOpenDoor() {
  if (gameState !== "explore" || !nearbyShop) return;
  activeShop = nearbyShop;
  gameState = "entering";
  stateTimer = 0;
  hintBox.classList.add("hidden");
  // 讓主角面向該店家的門內方向
  player.rotation.y = activeShop.enterYaw;
}

/**
 * 啟動對應店家的全螢幕 p5.js 遊戲並自動聚焦鍵盤
 */
function launchMiniGame() {
  if (!activeShop) return;
  gameState = "playing";
  gameFrame.src = activeShop.gameUrl;
  gameFrame.style.display = "block";
  gameFrame.onload = () => {
    gameFrame.focus();
    if (gameFrame.contentWindow) {
      gameFrame.contentWindow.focus();
    }
  };
}

/**
 * 監聽來自 game/index.html 的過關 postMessage 訊息
 */
window.addEventListener("message", (event) => {
  const data = event.data;
  if (data && data.type === "game-cleared" && activeShop) {
    const score = data.score ?? 3;

    // 1. 關閉遊戲 iframe 並淡出黑幕
    gameFrame.style.display = "none";
    gameFrame.src = "about:blank";
    fadeOverlay.classList.remove("active");

    // 2. 將主角放在該店家門內準備往外跑，門保持敞開
    player.position.copy(activeShop.insidePos);
    player.rotation.y = activeShop.exitYaw;
    activeShop.doorPivot.rotation.y = -Math.PI * 0.55;

    // 3. 顯示上方過關橫幅（帶入店名與分數）
    clearBanner.textContent = `${activeShop.name}闖關完成！得分 ${score} / 3`;
    clearBanner.classList.remove("banner-hide");
    setTimeout(() => {
      clearBanner.classList.add("banner-hide");
    }, 4500);

    // 4. 進入跑出並歡呼狀態
    gameState = "exiting";
    stateTimer = 0;
  }
});

// ============================================================================
// 9. 碰撞偵測與主動畫迴圈
// ============================================================================
function checkCollision(nextX, nextZ) {
  if (nextX < -19 || nextX > 19 || nextZ < -19 || nextZ > 19) {
    return true;
  }
  for (const box of obstacles) {
    if (nextX > box.minX && nextX < box.maxX && nextZ > box.minZ && nextZ < box.maxZ) {
      return true;
    }
  }
  return false;
}

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (gameState === "explore") {
    // --- 自由探索模式 ---
    const turnSpeed = 2.6;
    const moveSpeed = 6.0;
    let isMoving = false;

    if (keys.left)  player.rotation.y += turnSpeed * dt;
    if (keys.right) player.rotation.y -= turnSpeed * dt;

    let moveDir = 0;
    if (keys.forward)  moveDir += 1;
    if (keys.backward) moveDir -= 1;

    if (moveDir !== 0) {
      isMoving = true;
      const dx = Math.sin(player.rotation.y) * moveSpeed * moveDir * dt;
      const dz = Math.cos(player.rotation.y) * moveSpeed * moveDir * dt;
      const nextX = player.position.x + dx;
      const nextZ = player.position.z + dz;

      if (!checkCollision(nextX, player.position.z)) player.position.x = nextX;
      if (!checkCollision(player.position.x, nextZ)) player.position.z = nextZ;
    }

    // 手腳擺動動畫
    if (isMoving) {
      walkCycle += dt * 10;
      const swing = Math.sin(walkCycle) * 0.6;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;
    } else {
      leftArm.rotation.x *= 0.85;
      rightArm.rotation.x *= 0.85;
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
    }

    // 偵測是否靠近任何一間店家的門口，動態顯示對應店名提示
    nearbyShop = findNearbyShop();
    if (nearbyShop) {
      hintBox.textContent = `按 E 進入${nearbyShop.name}`;
      hintBox.style.borderColor = nearbyShop.borderColor;
      hintBox.classList.remove("hidden");
    } else {
      hintBox.classList.add("hidden");
    }

  } else if (gameState === "entering" && activeShop) {
    // --- 進店動畫流程 ---
    stateTimer += dt;

    // 0 ~ 0.6 秒：該店家的門繞著門邊向外轉開
    if (stateTimer < 0.6) {
      const progress = stateTimer / 0.6;
      activeShop.doorPivot.rotation.y = -Math.PI * 0.55 * progress;
    }
    // 0.6 ~ 1.4 秒：主角沿著門內方向邁步走進店裡
    else if (stateTimer < 1.4) {
      activeShop.doorPivot.rotation.y = -Math.PI * 0.55;
      player.position.addScaledVector(activeShop.forwardVec, -2.2 * dt);

      walkCycle += dt * 12;
      const swing = Math.sin(walkCycle) * 0.6;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;

      if (stateTimer > 0.9) {
        fadeOverlay.classList.add("active");
      }
    }
    // 1.4 秒後：切換至對應科目的 p5.js 遊戲
    else {
      launchMiniGame();
    }

  } else if (gameState === "exiting" && activeShop) {
    // --- 過關出店與歡呼動畫流程 ---
    stateTimer += dt;

    // 0 ~ 0.7 秒：主角沿著店家正前方跑出門外
    if (stateTimer < 0.7) {
      player.position.addScaledVector(activeShop.forwardVec, 2.6 * dt);

      walkCycle += dt * 14;
      const swing = Math.sin(walkCycle) * 0.7;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;
    }
    // 0.7 ~ 1.4 秒：跳一下並高舉雙手歡呼，同時該店家的門慢慢關上
    else if (stateTimer < 1.4) {
      const jumpProgress = (stateTimer - 0.7) / 0.7;
      player.position.y = Math.sin(jumpProgress * Math.PI) * 1.1;
      leftArm.rotation.x = -Math.PI * 0.85;
      rightArm.rotation.x = -Math.PI * 0.85;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;

      activeShop.doorPivot.rotation.y = -Math.PI * 0.55 * (1 - jumpProgress);
    }
    // 1.4 秒後：落地恢復自由探索
    else {
      player.position.y = 0;
      activeShop.doorPivot.rotation.y = 0;
      leftArm.rotation.x = 0;
      rightArm.rotation.x = 0;
      activeShop = null;
      gameState = "explore";
    }
  }

  // 相機平滑跟隨在主角後上方
  const camOffset = new THREE.Vector3(0, 3.8, -6.2);
  camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
  const targetCamPos = player.position.clone().add(camOffset);
  camera.position.lerp(targetCamPos, 0.12);

  // 相機注視主角胸口上方
  const lookTarget = player.position.clone().add(new THREE.Vector3(0, 1.5, 0));
  camera.lookAt(lookTarget);

  renderer.render(scene, camera);
}

// 視窗縮放自適應
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();