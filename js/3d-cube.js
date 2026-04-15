import * as THREE from 'three';

let scene, camera, renderer;
let solidCube = null;
let crackMeshes = [];
let containerElement;
let currentProgress = 0;
let isMobile = false;
let isTablet = false;
let pixelRatio = 1;
let animationId = null;
let lastTime = 0;

const TARGET_FPS_MOBILE = 30;
const TARGET_FPS_TABLET = 45;
const TARGET_FPS_DESKTOP = 60;
let targetFPS = TARGET_FPS_DESKTOP;

/**
 * Определение устройства
 */
function detectDevice() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ua = navigator.userAgent.toLowerCase();
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const gpu = navigator.hardwareConcurrency || 4;

    if (width < 600 || height < 400 || gpu <= 2) return 'mobile';
    if (width < 1024 || (width < 1200 && isTouchDevice) || /android|iphone|ipod|ipad|tablet/.test(ua)) return 'tablet';
    return 'desktop';
}

/**
 * Текстура бетона
 */
function createConcreteTexture(size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#b0b0a8';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 50; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const rx = 3 + Math.random() * 10;
        const ry = 2 + Math.random() * 8;
        const brightness = 50 + Math.random() * 30;
        ctx.fillStyle = `rgb(${brightness}, ${brightness}, ${brightness - 3})`;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.random() * Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    for (let i = 0; i < 120; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 1 + Math.random() * 4;
        const brightness = 70 + Math.random() * 35;
        ctx.fillStyle = `rgb(${brightness}, ${brightness}, ${brightness})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    for (let i = 0; i < 300; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 1 + Math.random() * 3;
        const brightness = 170 + Math.random() * 50;
        ctx.fillStyle = `rgba(${brightness}, ${brightness}, ${brightness - 5}, 0.35)`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 16;
        data[i] = Math.max(0, Math.min(255, data[i] + noise));
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
    }
    ctx.putImageData(imageData, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = isMobile ? 4 : 8;
    return texture;
}

function createBumpMap(size = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
        const noise = (Math.random() - 0.5) * 30;
        const val = Math.max(0, Math.min(255, 128 + noise));
        data[i] = data[i + 1] = data[i + 2] = val;
    }
    ctx.putImageData(imageData, 0, 0);
    return new THREE.CanvasTexture(canvas);
}

function createConcreteMaterial() {
    const texSize = isMobile ? 128 : (isTablet ? 256 : 512);
    const texture = createConcreteTexture(texSize);
    const bumpMap = createBumpMap(texSize);
    return new THREE.MeshStandardMaterial({
        map: texture,
        bumpMap: bumpMap,
        bumpScale: 0.03,
        roughness: 0.88,
        metalness: 0.0,
        color: 0xb0b0a8
    });
}

/**
 * Материал трещины
 */
function createCrackMaterial() {
    return new THREE.MeshStandardMaterial({
        color: 0x1a1a18,
        roughness: 1.0,
        metalness: 0.0,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide
    });
}

/**
 * Создание трещины на грани куба
 */
function createCrack(normal, posX, posZ, startProgress, endProgress) {
    const points = [];
    const numSegments = 10 + Math.floor(Math.random() * 8);
    const length = 0.15 + Math.random() * 0.35;

    let curX = posX;
    let curY = posZ;

    points.push(new THREE.Vector2(curX, curY));

    const mainAngle = Math.random() * Math.PI * 2;

    for (let i = 0; i < numSegments; i++) {
        const angle = mainAngle + (Math.random() - 0.5) * Math.PI * 0.8;
        const stepLen = length / numSegments * (0.6 + Math.random() * 0.8);
        curX += Math.cos(angle) * stepLen;
        curY += Math.sin(angle) * stepLen;
        curX = Math.max(-0.48, Math.min(0.48, curX));
        curY = Math.max(-0.48, Math.min(0.48, curY));
        points.push(new THREE.Vector2(curX, curY));
    }

    const width = 0.004 + Math.random() * 0.008;
    const vertices = [];
    const indices = [];

    for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 0.001;
        const nx = -dy / len * width * 0.5;
        const ny = dx / len * width * 0.5;

        const baseIdx = vertices.length / 3;
        vertices.push(p1.x + nx, p1.y + ny, 0);
        vertices.push(p1.x - nx, p1.y - ny, 0);
        vertices.push(p2.x + nx, p2.y + ny, 0);
        vertices.push(p2.x - nx, p2.y - ny, 0);

        indices.push(baseIdx, baseIdx + 1, baseIdx + 2);
        indices.push(baseIdx + 1, baseIdx + 3, baseIdx + 2);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = createCrackMaterial();
    const mesh = new THREE.Mesh(geometry, material);

    const up = new THREE.Vector3(0, 0, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(up, normal);
    mesh.quaternion.copy(q);

    const offset = 0.504;
    mesh.position.copy(normal.clone().multiplyScalar(offset));

    const tangent = new THREE.Vector3();
    if (Math.abs(normal.y) < 0.5) {
        tangent.crossVectors(normal, new THREE.Vector3(0, 1, 0)).normalize();
    } else {
        tangent.set(1, 0, 0);
    }
    const bitangent = new THREE.Vector3().crossVectors(normal, tangent).normalize();

    mesh.position.add(tangent.clone().multiplyScalar(posX));
    mesh.position.add(bitangent.clone().multiplyScalar(posZ));

    mesh.visible = false;
    scene.add(mesh);

    return {
        mesh: mesh,
        startProgress: startProgress,
        endProgress: endProgress
    };
}

/**
 * Создание трещин на всех 6 гранях
 */
function createCracks() {
    crackMeshes = [];

    const faces = [
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(0, 0, -1),
    ];

    // 8-12 трещин на грань = 48-72 трещины
    const cracksPerFace = 8 + Math.floor(Math.random() * 5);
    let crackIndex = 0;

    faces.forEach(face => {
        const numOnFace = cracksPerFace;
        for (let i = 0; i < numOnFace; i++) {
            const positionX = (Math.random() - 0.5) * 0.9;
            const positionZ = (Math.random() - 0.5) * 0.9;

            const t = crackIndex / (faces.length * cracksPerFace);
            const startProgress = 0.15 + t * 0.70;
            const endProgress = startProgress + 0.015 + Math.random() * 0.035;

            const crack = createCrack(face, positionX, positionZ, startProgress, endProgress);
            crackMeshes.push(crack);
            crackIndex++;
        }
    });

    crackMeshes.sort((a, b) => a.startProgress - b.startProgress);
}

/**
 * Создание монолитного куба
 */
function createSolidCube() {
    const geometry = new THREE.BoxGeometry(1, 1, 1, 8, 8, 8);
    const material = createConcreteMaterial();

    solidCube = new THREE.Mesh(geometry, material);
    solidCube.castShadow = !isMobile;
    solidCube.receiveShadow = !isMobile;
    scene.add(solidCube);

    solidCube.userData.initialPositions = geometry.attributes.position.array.slice();
}

/**
 * Обновление прогресса — куб ЦЕЛЫЙ, только трещины появляются
 */
export function setProgress(progress) {
    if (progress < 0 || progress > 1) return;
    currentProgress = progress;

    // Лёгкая тряска камеры при высокой нагрузке
    if (camera && progress > 0.85) {
        const shakeIntensity = ((progress - 0.85) / 0.15) * 0.04;
        camera.position.x = 2.5 + (Math.random() - 0.5) * shakeIntensity;
        camera.position.y = 2 + (Math.random() - 0.5) * shakeIntensity;
    } else if (camera) {
        camera.position.x = 2.5;
        camera.position.y = 2;
    }

    // Появление трещин
    crackMeshes.forEach(crack => {
        if (progress >= crack.endProgress) {
            crack.mesh.visible = true;
            crack.mesh.material.opacity = 0.95;
        } else if (progress >= crack.startProgress) {
            crack.mesh.visible = true;
            const t = (progress - crack.startProgress) / (crack.endProgress - crack.startProgress);
            crack.mesh.material.opacity = t * 0.95;
        } else {
            crack.mesh.visible = false;
            crack.mesh.material.opacity = 0;
        }
    });

    // Куб остаётся целым — лёгкая деформация при нагрузке
    if (solidCube) {
        const positions = solidCube.geometry.attributes.position;
        const initialPositions = solidCube.userData.initialPositions;

        if (progress > 0.5) {
            const deformIntensity = Math.min(1, (progress - 0.5) / 0.5);

            for (let i = 0; i < positions.count; i++) {
                const ix = initialPositions[i * 3];
                const iy = initialPositions[i * 3 + 1];
                const iz = initialPositions[i * 3 + 2];

                const centerY = iy;
                const squeezeFactor = Math.cos(centerY * Math.PI);

                const squeezeXZ = 1 + squeezeFactor * deformIntensity * 0.12;
                const squeezeY = 1 - deformIntensity * 0.06;

                const noise = deformIntensity * 0.004;

                positions.setXYZ(
                    i,
                    ix * squeezeXZ + (Math.random() - 0.5) * noise,
                    iy * squeezeY,
                    iz * squeezeXZ + (Math.random() - 0.5) * noise
                );
            }

            positions.needsUpdate = true;
            solidCube.geometry.computeVertexNormals();

            // Куб темнеет при нагрузке
            const darkening = deformIntensity * 0.12;
            solidCube.material.color.setRGB(
                0.69 - darkening,
                0.69 - darkening,
                0.66 - darkening * 0.8
            );
        } else {
            // Сброс
            solidCube.material.color.setRGB(0.69, 0.69, 0.66);
            solidCube.material.opacity = 1;
            solidCube.material.transparent = false;

            for (let i = 0; i < positions.count; i++) {
                positions.setXYZ(i,
                    initialPositions[i * 3],
                    initialPositions[i * 3 + 1],
                    initialPositions[i * 3 + 2]
                );
            }
            positions.needsUpdate = true;
            solidCube.geometry.computeVertexNormals();
        }
    }
}

/**
 * Очистка
 */
export function dispose3D() {
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
    if (renderer) {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode) {
            renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
    }
    if (solidCube) {
        solidCube.geometry?.dispose();
        solidCube.material?.dispose();
        solidCube = null;
    }
    crackMeshes.forEach(crack => {
        if (crack.mesh) {
            crack.mesh.geometry?.dispose();
            crack.mesh.material?.dispose();
        }
    });
    crackMeshes = [];
    scene = null;
    camera = null;
    renderer = null;
    currentProgress = 0;
}

/**
 * Инициализация
 */
export function init3D(container) {
    containerElement = container;

    const device = detectDevice();
    isMobile = device === 'mobile';
    isTablet = device === 'tablet';
    targetFPS = device === 'mobile' ? TARGET_FPS_MOBILE : (device === 'tablet' ? TARGET_FPS_TABLET : TARGET_FPS_DESKTOP);
    pixelRatio = isMobile ? 1 : (isTablet ? Math.min(window.devicePixelRatio, 1.5) : Math.min(window.devicePixelRatio, 2));

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2a3f48);
    scene.fog = isMobile ? null : new THREE.Fog(0x2a3f48, 8, 20);

    const aspect = container.clientWidth / container.clientHeight;
    camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 100);
    camera.position.set(2.5, 2, 3.5);
    camera.lookAt(0, 0, 0);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.4);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(3, 5, 2);
    if (!isMobile) {
        dirLight.castShadow = true;
        dirLight.shadow.mapSize.width = 512;
        dirLight.shadow.mapSize.height = 512;
        dirLight.shadow.camera.near = 0.5;
        dirLight.shadow.camera.far = 20;
        dirLight.shadow.camera.left = -5;
        dirLight.shadow.camera.right = 5;
        dirLight.shadow.camera.top = 5;
        dirLight.shadow.camera.bottom = -5;
        dirLight.shadow.bias = -0.001;
    }
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x8899aa, 0.3);
    fillLight.position.set(-2, 2, -1);
    scene.add(fillLight);

    if (!isMobile) {
        const rimLight = new THREE.DirectionalLight(0xaabbcc, 0.2);
        rimLight.position.set(0, 1, -3);
        scene.add(rimLight);
    }

    renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        powerPreference: 'high-performance',
        alpha: false
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(pixelRatio);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = isMobile ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    if (!isMobile) {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.appendChild(renderer.domElement);

    createSolidCube();
    createCracks();

    animate();
}

/**
 * Анимационный цикл — камера статична
 */
function animate(currentTime = 0) {
    animationId = requestAnimationFrame(animate);

    const delta = currentTime - lastTime;
    const frameInterval = 1000 / targetFPS;

    if (delta < frameInterval) return;
    lastTime = currentTime - (delta % frameInterval);

    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

/**
 * Ресайз
 */
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        if (camera && renderer && containerElement) {
            const width = containerElement.clientWidth;
            const height = containerElement.clientHeight;
            const device = detectDevice();
            const newPixelRatio = device === 'mobile' ? 1 : (device === 'tablet' ? Math.min(window.devicePixelRatio, 1.5) : Math.min(window.devicePixelRatio, 2));
            renderer.setSize(width, height);
            renderer.setPixelRatio(newPixelRatio);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
        }
    }, 100);
});
