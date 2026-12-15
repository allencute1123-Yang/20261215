---
title: 程式設計與實習（一）：小鎮電玩店（三小時實作）　作業筆記

---


# 程式設計與實習（一）：小鎮電玩店（三小時實作）　作業筆記

:::info
🌐 **作品網站（可直接執行）**：https://allencute1123-yang.github.io/20261215/
📦 **程式碼壓縮檔下載**：https://allencute1123-yang.github.io/20261215/%E7%B9%B3%E4%BA%A4/%E5%B0%8F%E9%8E%AE%E9%9B%BB%E7%8E%A9%E5%BA%97_20261215/%E5%B0%8F%E9%8E%AE%E9%9B%BB%E7%8E%A9%E5%BA%97_20261215_%E7%A8%8B%E5%BC%8F%E7%A2%BC.zip
💻 **GitHub 原始碼**：https://github.com/allencute1123-Yang/20261215
:::

## 詢問AI_1

> 需求卡｜結果：成功｜2026/12/15 09:58:05

:::success
```tex!
【角色】你是熟悉 three.js 和p5.js網頁遊戲的程式老師，請用大一同學聽得懂的話說明你做了什麼
【本專案需求書】
1. 用 three.js 做一塊 3D 小鎮街區：有道路、至少 3 棟房子和一些樹，其中一棟是「電玩店」，招牌要看得出是電玩店。
2. 主角可以在小鎮裡走動，走路時手腳會擺動，相機跟在主角後面；主角不能穿過房子，也不能走出小鎮。
3. 主角靠近電玩店門口時，畫面提示可以開門；開門時門要真的轉開，主角再走進去。
4. 進到店裡後，畫面換成 game 資料夾的 p5.js 電動玩具遊戲（角色闖關測驗）。
5. 在遊戲裡答完三位關主的題目、走到遊戲最右邊的「出口」，就回到 three.js 小鎮。
6. 回到小鎮時，主角從電玩店的門跑出來，畫面上顯示闖關完成和得分。
7. 手機上也能玩：要有方向按鈕和開門按鈕。
8. 每段程式都有中文註解，最後放上 GitHub Pages。
【目標】依照本專案需求書，做出一個 3D 小鎮網頁：主角可以走進電玩店玩 p5.js 遊戲，闖關完成後從店裡跑出來，可以繼續行走於城市中
【使用對象】大一同學與老師，用電腦（鍵盤）和手機（觸控）試玩
【內容】40×40 草地、十字道路、4 棟顏色不同的房子（方塊加四角錐屋頂）、18 棵不同顏色的樹；電玩店是深紫色大房子，屋頂招牌用 CanvasTexture 寫「GAME 電玩店」（霓虹粉紅字）；主角用方塊身體、球形頭、圓柱手腳組成，戴紅色帽子；遊戲在 game/index.html
【版面】網頁全螢幕；相機在主角後上方跟隨；提示文字在畫面下方中央；遊戲用全螢幕 iframe 蓋在 3D 畫面上；過關橫幅在畫面上方中央；手機時左下角放 ↑↓←→ 按鈕、右下角放圓形「E」按鈕，提示文字改放畫面上方
【互動】方向鍵或 WASD 走路和轉彎，碰到房子停住；走到電玩店門口 2 公尺內顯示「按 E 開門」；
按 E：門繞著門邊轉開 → 主角自動走進門裡、畫面變黑 → 顯示 game/index.html（載入後讓遊戲取得鍵盤焦點）；
遊戲走到出口時會送出 postMessage 訊息 { type: "game-cleared", score }：收到後關掉遊戲，主角從門裡往外跑、跳一下舉起雙手，上方跳出「闖關完成！得分 n / 3」，然後門關上、可以繼續走

【回覆方式】
請提供修改後「完整」的檔案內容（不要只給片段），並註明檔名；最後用繁體中文三行以內說明你改了什麼。
```
:::

## 詢問後_程式碼_1
::::spoiler 按下顯示_程式碼_1
:::info
**index.html**
```html=
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>3D 小鎮與電玩店冒險</title>
  <style>
    /* 版面重設：讓 3D 畫布滿版顯示，並防止手機瀏覽器滑動干擾操作 */
    * {
      box-sizing: border-box;
      user-select: none;
      -webkit-user-select: none;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #111;
      font-family: "Microsoft JhengHei", "PingFang TC", sans-serif;
    }

    /* Three.js 3D 渲染畫布 */
    #town-canvas {
      display: block;
      width: 100%;
      height: 100%;
    }

    /* 畫面提示文字（電腦版預設在下方中央） */
    #hint-box {
      position: fixed;
      bottom: 32px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 15, 25, 0.85);
      color: #fff;
      padding: 12px 24px;
      border-radius: 30px;
      font-size: 18px;
      font-weight: bold;
      letter-spacing: 1px;
      border: 2px solid #ff4da6;
      box-shadow: 0 4px 15px rgba(255, 77, 166, 0.4);
      pointer-events: none;
      transition: opacity 0.2s ease;
      z-index: 10;
      white-space: nowrap;
    }
    .hidden {
      opacity: 0 !important;
    }

    /* 過關橫幅（畫面上方中央） */
    #clear-banner {
      position: fixed;
      top: 24px;
      left: 50%;
      transform: translateX(-50%);
      background: linear-gradient(135deg, #ff2a85, #7928ca);
      color: #fff;
      padding: 14px 32px;
      border-radius: 16px;
      font-size: 22px;
      font-weight: bold;
      border: 2px solid #ffe600;
      box-shadow: 0 6px 25px rgba(0, 0, 0, 0.5);
      z-index: 20;
      pointer-events: none;
      transition: opacity 0.4s ease, transform 0.4s ease;
      white-space: nowrap;
    }
    #clear-banner.banner-hide {
      opacity: 0;
      transform: translate(-50%, -20px);
    }

    /* 進店轉場黑幕 */
    #fade-overlay {
      position: fixed;
      inset: 0;
      background: #000;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.5s ease;
      z-index: 30;
    }
    #fade-overlay.active {
      opacity: 1;
      pointer-events: auto;
    }

    /* 全螢幕 p5.js 遊戲 iframe */
    #game-frame {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      border: none;
      display: none;
      z-index: 40;
      background: #000;
    }

    /* 手機觸控按鈕容器（預設隱藏，透過媒體查詢或觸控偵測顯示） */
    #mobile-controls {
      display: none;
    }

    /* 手機版或小螢幕排版調整 */
    @media (max-width: 900px), (pointer: coarse) {
      #mobile-controls {
        display: block;
      }
      /* 手機版提示文字改放畫面上方，避免被虛擬按鍵遮住 */
      #hint-box {
        bottom: auto;
        top: 20px;
        font-size: 16px;
        padding: 10px 20px;
      }
      #clear-banner {
        top: 72px;
        font-size: 18px;
        padding: 10px 22px;
      }
    }

    /* 左下角十字方向鍵 */
    #dpad {
      position: fixed;
      bottom: 24px;
      left: 24px;
      width: 150px;
      height: 150px;
      z-index: 15;
    }
    .dpad-btn {
      position: absolute;
      width: 48px;
      height: 48px;
      background: rgba(255, 255, 255, 0.25);
      border: 2px solid rgba(255, 255, 255, 0.6);
      border-radius: 12px;
      color: #fff;
      font-size: 20px;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;
      backdrop-filter: blur(4px);
      touch-action: none;
    }
    .dpad-btn:active, .dpad-btn.pressed {
      background: rgba(255, 77, 166, 0.7);
      transform: scale(0.94);
    }
    #btn-up    { top: 0; left: 51px; }
    #btn-down  { bottom: 0; left: 51px; }
    #btn-left  { top: 51px; left: 0; }
    #btn-right { top: 51px; right: 0; }

    /* 右下角圓形「E」互動按鈕 */
    #btn-action {
      position: fixed;
      bottom: 42px;
      right: 32px;
      width: 76px;
      height: 76px;
      border-radius: 50%;
      background: rgba(255, 42, 133, 0.75);
      border: 3px solid #fff;
      color: #fff;
      font-size: 28px;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
      z-index: 15;
      touch-action: none;
    }
    #btn-action:active {
      transform: scale(0.92);
      background: #ff2a85;
    }
  </style>
</head>
<body>
  <!-- 3D 小鎮主畫布 -->
  <canvas id="town-canvas"></canvas>

  <!-- 互動提示文字 -->
  <div id="hint-box" class="hidden">按 E 開門</div>

  <!-- 闖關完成橫幅 -->
  <div id="clear-banner" class="banner-hide">闖關完成！得分 0 / 3</div>

  <!-- 手機虛擬控制器 -->
  <div id="mobile-controls">
    <div id="dpad">
      <div class="dpad-btn" id="btn-up">↑</div>
      <div class="dpad-btn" id="btn-down">↓</div>
      <div class="dpad-btn" id="btn-left">←</div>
      <div class="dpad-btn" id="btn-right">→</div>
    </div>
    <div id="btn-action">E</div>
  </div>

  <!-- 黑幕轉場層 -->
  <div id="fade-overlay"></div>

  <!-- p5.js 電動玩具遊戲視窗 -->
  <iframe id="game-frame" title="電玩店挑戰"></iframe>

  <!-- 引入 Three.js CDN -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="main.js"></script>
</body>
</html>
```
:::
:::info
**main.js**
```javascript=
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
// 40x40 綠色草地
const groundGeo = new THREE.PlaneGeometry(40, 40);
const groundMat = new THREE.MeshLambertMaterial({ color: 0x56a846 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2; // 躺平在 XZ 平面
ground.receiveShadow = true;
scene.add(ground);

// 十字柏油道路（南北向與東西向各一條）
const roadMat = new THREE.MeshLambertMaterial({ color: 0x3b3f46 });
const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(5, 40), roadMat);
roadNS.rotation.x = -Math.PI / 2;
roadNS.position.y = 0.01; // 略高於草地避免閃爍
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
  if (Math.abs(i) < 3) continue; // 十字路口中央不畫線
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
// 4. 建造房子（3 棟一般民宅 + 1 棟深紫色電玩店）與碰撞箱清單
// ============================================================================
const obstacles = []; // 存放建築物的矩形碰撞邊界 { minX, maxX, minZ, maxZ }

/**
 * 建立一般房子（方塊主體 + 四角錐屋頂）
 */
function createHouse(x, z, w, h, d, wallColor, roofColor, rotY = 0) {
  const houseGroup = new THREE.Group();
  houseGroup.position.set(x, 0, z);
  houseGroup.rotation.y = rotY;

  // 房子主體
  const wallGeo = new THREE.BoxGeometry(w, h, d);
  const wallMat = new THREE.MeshLambertMaterial({ color: wallColor });
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.y = h / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  houseGroup.add(wall);

  // 四角錐屋頂（ConeGeometry 設定 4 邊即為四角錐）
  const roofRadius = Math.max(w, d) * 0.78;
  const roofHeight = h * 0.65;
  const roofGeo = new THREE.ConeGeometry(roofRadius, roofHeight, 4);
  const roofMat = new THREE.MeshLambertMaterial({ color: roofColor });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = h + roofHeight / 2;
  roof.rotation.y = Math.PI / 4; // 轉 45 度讓底邊對齊方塊牆壁
  roof.castShadow = true;
  houseGroup.add(roof);

  // 裝飾用門與窗戶
  const doorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 2.0, 0.15),
    new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
  );
  doorMesh.position.set(0, 1.0, d / 2 + 0.05);
  houseGroup.add(doorMesh);

  scene.add(houseGroup);

  // 註冊碰撞盒（依據旋轉角度計算實際寬深）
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

// 放置 3 棟顏色不同的民宅（分別位於三個象限）
createHouse(-10, -10, 5.5, 3.6, 5.0, 0xf4d35e, 0xd9534f, 0);          // 鵝黃牆 + 紅屋頂
createHouse(10, 10, 5.5, 3.8, 5.5, 0x70c1b3, 0x247ba0, Math.PI);     // 薄荷綠牆 + 藍屋頂
createHouse(-10, 10, 5.0, 3.5, 5.5, 0xff9f1c, 0x8338ec, Math.PI / 2); // 橘色牆 + 紫屋頂

// ----------------------------------------------------------------------------
// 建造第 4 棟：深紫色大房子「GAME 電玩店」（位於右上方象限，門口朝南面向道路）
// ----------------------------------------------------------------------------
const arcadePos = { x: 10, z: -10 };
const arcadeSize = { w: 7.5, h: 4.6, d: 6.5 };
const arcadeGroup = new THREE.Group();
arcadeGroup.position.set(arcadePos.x, 0, arcadePos.z);

// 深紫色建築主體
const arcadeWall = new THREE.Mesh(
  new THREE.BoxGeometry(arcadeSize.w, arcadeSize.h, arcadeSize.d),
  new THREE.MeshLambertMaterial({ color: 0x2b1055 })
);
arcadeWall.position.y = arcadeSize.h / 2;
arcadeWall.castShadow = true;
arcadeWall.receiveShadow = true;
arcadeGroup.add(arcadeWall);

// 四角錐屋頂
const arcadeRoof = new THREE.Mesh(
  new THREE.ConeGeometry(6.0, 2.6, 4),
  new THREE.MeshLambertMaterial({ color: 0x160730 })
);
arcadeRoof.position.y = arcadeSize.h + 1.3;
arcadeRoof.rotation.y = Math.PI / 4;
arcadeRoof.castShadow = true;
arcadeGroup.add(arcadeRoof);

// 使用 CanvasTexture 製作霓虹粉紅字「GAME 電玩店」屋頂招牌
function createArcadeSignTexture() {
  const signCanvas = document.createElement("canvas");
  signCanvas.width = 512;
  signCanvas.height = 160;
  const ctx = signCanvas.getContext("2d");

  // 深黑紫底板與霓虹外框
  ctx.fillStyle = "#0e051d";
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "#ff2a85";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  // 霓虹粉紅發光文字
  ctx.font = "bold 58px 'Microsoft JhengHei', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#ff2a85";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#ff77b7";
  ctx.fillText("GAME 電玩店", 256, 82);

  return new THREE.CanvasTexture(signCanvas);
}

const signBoard = new THREE.Mesh(
  new THREE.BoxGeometry(5.6, 1.7, 0.3),
  new THREE.MeshBasicMaterial({ map: createArcadeSignTexture() })
);
signBoard.position.set(0, arcadeSize.h + 0.9, arcadeSize.d / 2 + 0.2);
arcadeGroup.add(signBoard);

// 門框與黑色門洞（門打開時會看到裡面）
const doorHole = new THREE.Mesh(
  new THREE.PlaneGeometry(1.6, 2.5),
  new THREE.MeshBasicMaterial({ color: 0x05020a })
);
doorHole.position.set(0, 1.25, arcadeSize.d / 2 + 0.02);
arcadeGroup.add(doorHole);

// 可旋轉的門（建立樞紐 Pivot 放在門的左側邊緣，實現「繞著門邊轉開」）
const doorPivot = new THREE.Group();
// 門洞中心在 z = arcadeSize.d / 2 + 0.04，寬度 1.6，所以門軸在 x = -0.8
doorPivot.position.set(-0.8, 0, arcadeSize.d / 2 + 0.05);

const doorPanel = new THREE.Mesh(
  new THREE.BoxGeometry(1.6, 2.5, 0.12),
  new THREE.MeshLambertMaterial({ color: 0xff2a85 })
);
// 讓門板的左邊剛好貼齊 Pivot 原點
doorPanel.position.set(0.8, 1.25, 0);
doorPivot.add(doorPanel);
arcadeGroup.add(doorPivot);

scene.add(arcadeGroup);

// 註冊電玩店碰撞盒
obstacles.push({
  minX: arcadePos.x - arcadeSize.w / 2 - 0.4,
  maxX: arcadePos.x + arcadeSize.w / 2 + 0.4,
  minZ: arcadePos.z - arcadeSize.d / 2 - 0.4,
  maxZ: arcadePos.z + arcadeSize.d / 2 + 0.4
});

// 電玩店門口互動座標（門正前方）
const doorTriggerPos = new THREE.Vector3(arcadePos.x, 0, arcadePos.z + arcadeSize.d / 2 + 0.8);

// ============================================================================
// 5. 種植 18 棵不同顏色的樹
// ============================================================================
const treePositions = [
  [-17, -17], [-14, -4], [-4, -15], [-17, 4], [-16, 16], [-4, 16],
  [4, 16], [16, 16], [17, 4], [17, -4], [17, -16], [4, -17],
  [-6, -4], [4, 5], [-5, 5], [15, -13], [-15, -15], [14, 15]
];
const leafColors = [0x2d6a4f, 0x40916c, 0x52b788, 0x74c69d, 0x8ac926, 0xffca3a];

treePositions.forEach(([tx, tz], idx) => {
  const tree = new THREE.Group();
  tree.position.set(tx, 0, tz);

  // 棕色樹幹
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8),
    new THREE.MeshLambertMaterial({ color: 0x6f4e37 })
  );
  trunk.position.y = 0.8;
  trunk.castShadow = true;
  tree.add(trunk);

  // 圓錐樹冠（循環套用不同顏色）
  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.3, 2.8, 8),
    new THREE.MeshLambertMaterial({ color: leafColors[idx % leafColors.length] })
  );
  leaves.position.y = 2.6;
  leaves.castShadow = true;
  tree.add(leaves);

  scene.add(tree);

  // 樹幹小型碰撞箱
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

// 身體（方塊）
const bodyMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.7, 0.85, 0.45),
  new THREE.MeshLambertMaterial({ color: 0x3a86ff })
);
bodyMesh.position.y = 1.05;
bodyMesh.castShadow = true;
player.add(bodyMesh);

// 頭部（球體）
const headMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.36, 16, 16),
  new THREE.MeshLambertMaterial({ color: 0xffd1a9 })
);
headMesh.position.y = 1.82;
headMesh.castShadow = true;
player.add(headMesh);

// 紅色帽子（帽冠 + 帽簷）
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

// 建立四肢（使用 Pivot 群組讓關節從肩膀與大腿根部擺動）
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

// 綁定手機觸控按鍵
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
// 8. 狀態機與進店 / 出店過場動畫邏輯
// ============================================================================
// 狀態說明：
// "explore"  : 自由探索小鎮
// "entering" : 開門並走進電玩店
// "playing"  : 正在玩 p5.js 遊戲
// "exiting"  : 過關後跑出電玩店、跳躍歡呼並關門
let gameState = "explore";
let stateTimer = 0;
let walkCycle = 0;

const hintBox = document.getElementById("hint-box");
const clearBanner = document.getElementById("clear-banner");
const fadeOverlay = document.getElementById("fade-overlay");
const gameFrame = document.getElementById("game-frame");

/**
 * 檢查是否符合開門條件（距離電玩店門口 2 公尺內）
 */
function tryOpenDoor() {
  if (gameState !== "explore") return;
  const dist = player.position.distanceTo(doorTriggerPos);
  if (dist <= 2.0) {
    gameState = "entering";
    stateTimer = 0;
    hintBox.classList.add("hidden");
    // 讓主角面向電玩店門內（朝北 -Z 方向，即 rotation.y = Math.PI）
    player.rotation.y = Math.PI;
  }
}

/**
 * 啟動全螢幕 p5.js 遊戲並自動聚焦鍵盤
 */
function launchMiniGame() {
  gameState = "playing";
  gameFrame.src = "game/index.html";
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
  if (data && data.type === "game-cleared") {
    const score = data.score ?? 3;

    // 1. 關閉遊戲 iframe 並淡出黑幕
    gameFrame.style.display = "none";
    gameFrame.src = "about:blank";
    fadeOverlay.classList.remove("active");

    // 2. 將主角放在門內準備往外跑，門保持敞開
    player.position.set(arcadePos.x, 0, arcadePos.z + arcadeSize.d / 2 - 0.3);
    player.rotation.y = 0; // 面向南方（店外）
    doorPivot.rotation.y = -Math.PI * 0.55;

    // 3. 顯示上方過關橫幅
    clearBanner.textContent = `闖關完成！得分 ${score} / 3`;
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
  // 限制不能走出 40x40 小鎮邊界（保留 1 公尺緩衝）
  if (nextX < -19 || nextX > 19 || nextZ < -19 || nextZ > 19) {
    return true;
  }
  // 檢查是否撞到房子或樹幹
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

      // 分軸檢測碰撞，讓主角碰到牆壁時能順暢滑行而不會卡死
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
      // 站立時手腳自然回正
      leftArm.rotation.x *= 0.85;
      rightArm.rotation.x *= 0.85;
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
    }

    // 判斷是否靠近電玩店門口 2 公尺內，顯示提示文字
    const distToDoor = player.position.distanceTo(doorTriggerPos);
    if (distToDoor <= 2.0) {
      hintBox.classList.remove("hidden");
    } else {
      hintBox.classList.add("hidden");
    }

  } else if (gameState === "entering") {
    // --- 進店動畫流程 ---
    stateTimer += dt;

    // 0 ~ 0.6 秒：門繞著門邊向外轉開
    if (stateTimer < 0.6) {
      const progress = stateTimer / 0.6;
      doorPivot.rotation.y = -Math.PI * 0.55 * progress;
    }
    // 0.6 ~ 1.4 秒：主角邁步走進電玩店
    else if (stateTimer < 1.4) {
      doorPivot.rotation.y = -Math.PI * 0.55;
      player.position.z -= 2.2 * dt;
      walkCycle += dt * 12;
      const swing = Math.sin(walkCycle) * 0.6;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;

      // 走到一半開始淡出黑幕
      if (stateTimer > 0.9) {
        fadeOverlay.classList.add("active");
      }
    }
    // 1.4 秒後：切換至 p5.js 遊戲
    else {
      launchMiniGame();
    }

  } else if (gameState === "exiting") {
    // --- 過關出店與歡呼動畫流程 ---
    stateTimer += dt;

    // 0 ~ 0.7 秒：主角從店裡往外跑出來
    if (stateTimer < 0.7) {
      player.position.z += 2.6 * dt;
      walkCycle += dt * 14;
      const swing = Math.sin(walkCycle) * 0.7;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;
    }
    // 0.7 ~ 1.4 秒：跳一下並高舉雙手歡呼，同時門慢慢關上
    else if (stateTimer < 1.4) {
      const jumpProgress = (stateTimer - 0.7) / 0.7;
      // 拋物線跳躍高度
      player.position.y = Math.sin(jumpProgress * Math.PI) * 1.1;
      // 雙手高舉（繞 X 軸旋轉將手臂舉過頭頂）
      leftArm.rotation.x = -Math.PI * 0.85;
      rightArm.rotation.x = -Math.PI * 0.85;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;

      // 門關上
      doorPivot.rotation.y = -Math.PI * 0.55 * (1 - jumpProgress);
    }
    // 1.4 秒後：落地恢復自由探索
    else {
      player.position.y = 0;
      doorPivot.rotation.y = 0;
      leftArm.rotation.x = 0;
      rightArm.rotation.x = 0;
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
```
:::
::::

![貼圖_1]()

---


## 作業檢核清單

> 完成 7 / 8 項（打包時間：2026/12/15 11:46:00）

- [x] 有詢問 AI 的筆記紀錄（1 段）
- [x] 驗收條件全部通過（5 / 5）
- [ ] 筆記有網頁截圖（0 張）
- [x] 反思三題都寫了（3 / 3）
- [x] GitHub Pages 網址打得開，電腦和手機都能玩　*自行勾選*
- [x] 程式每一段都有中文註解　*自行勾選*
- [x] 筆記裡有每一次詢問 AI 的提示和截圖　*自行勾選*
- [x] 繳交資料夾已上傳到學校作業區　*自行勾選*
