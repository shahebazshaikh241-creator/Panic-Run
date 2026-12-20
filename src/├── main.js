import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { createPhysicsWorld } from './physics.js';
import { createRenderer } from './renderer.js';

let { scene, camera, renderer } = createRenderer();
let world = createPhysicsWorld();

let lanes = [-2.2, 0, 2.2];
let currentLane = 1;
let playerGroup, playerBody;
let leftArm, rightArm, leftLeg, rightLeg;
let obstacles = [];
let coins = [];
let score = 0;
let relicCount = 0;
let gameActive = false;
let gameSpeed = 0.45;
let isJumping = false;
let animTimer = 0;

// Environment Setup
function setupEnvironment() {
    const groundGeo = new THREE.PlaneGeometry(12, 400);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x070b14, roughness: 0.9, metalness: 0.1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -150);
    scene.add(ground);

    for (let i = -1; i <= 1; i += 2) {
        const lineGeo = new THREE.BoxGeometry(0.1, 0.04, 400);
        const lineMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
        const line = new THREE.Mesh(lineGeo, lineMat);
        line.position.set(i * 1.1, 0.02, -150);
        scene.add(line);
    }
}

// Advanced 3D Humanoid Character Setup (Temple Run Style Rig)
function setupPlayer() {
    playerGroup = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x0044aa, roughness: 0.2, metalness: 0.8 });
    const limbMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.6 });

    // Torso
    const torsoGeo = new THREE.BoxGeometry(0.6, 0.8, 0.35);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = 0.9;
    playerGroup.add(torso);

    // Head
    const headGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.5;
    playerGroup.add(head);

    // Limbs with Pivot Groups for Natural Runner Animation
    const armGeo = new THREE.BoxGeometry(0.18, 0.7, 0.18);
    
    leftArm = new THREE.Group();
    const lArmMesh = new THREE.Mesh(armGeo, limbMat);
    lArmMesh.position.y = -0.3;
    leftArm.add(lArmMesh);
    leftArm.position.set(-0.42, 1.2, 0);
    playerGroup.add(leftArm);

    rightArm = new THREE.Group();
    const rArmMesh = new THREE.Mesh(armGeo, limbMat);
    rArmMesh.position.y = -0.3;
    rightArm.add(rArmMesh);
    rightArm.position.set(0.42, 1.2, 0);
    playerGroup.add(rightArm);

    const legGeo = new THREE.BoxGeometry(0.2, 0.75, 0.2);

    leftLeg = new THREE.Group();
    const lLegMesh = new THREE.Mesh(legGeo, limbMat);
    lLegMesh.position.y = -0.35;
    leftLeg.add(lLegMesh);
    leftLeg.position.set(-0.18, 0.5, 0);
    playerGroup.add(leftLeg);

    rightLeg = new THREE.Group();
    const rLegMesh = new THREE.Mesh(legGeo, limbMat);
    rLegMesh.position.y = -0.35;
    rightLeg.add(rLegMesh);
    rightLeg.position.set(0.18, 0.5, 0);
    playerGroup.add(rightLeg);

    scene.add(playerGroup);

    // Physics Box Collider for Character
    const shape = new CANNON.Box(new CANNON.Vec3(0.35, 0.9, 0.3));
    playerBody = new CANNON.Body({ mass: 5, shape: shape, position: new CANNON.Vec3(lanes[currentLane], 2, 0) });
    world.addBody(playerBody);
}

// Spawner Logic
function spawnEntities() {
    if (!gameActive) return;
    const laneIndex = Math.floor(Math.random() * 3);
    const zPos = -140;

    if (Math.random() > 0.4) {
        const obsGeo = new THREE.BoxGeometry(1.4, 1.1, 0.6);
        const obsMat = new THREE.MeshStandardMaterial({ color: 0xff0055, emissive: 0xaa0033, metalness: 0.6 });
        const obstacle = new THREE.Mesh(obsGeo, obsMat);
        obstacle.position.set(lanes[laneIndex], 0.55, zPos);
        scene.add(obstacle);
        obstacles.push(obstacle);
    } else {
        const coinGeo = new THREE.IcosahedronGeometry(0.4, 1);
        const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xff8800, metalness: 0.9 });
        const coin = new THREE.Mesh(coinGeo, coinMat);
        coin.position.set(lanes[laneIndex], 1.1, zPos);
        scene.add(coin);
        coins.push(coin);
    }
}

// Controls
window.addEventListener('keydown', (e) => {
    if (!gameActive) return;
    if ((e.key === 'ArrowLeft' || e.key === 'a') && currentLane > 0) currentLane--;
    if ((e.key === 'ArrowRight' || e.key === 'd') && currentLane < 2) currentLane++;
    if (e.key === ' ' && !isJumping) {
        playerBody.velocity.y = 12;
        isJumping = true;
    }
});

function startGame() {
    document.getElementById('modal-screen').style.display = 'none';
    obstacles.forEach(o => scene.remove(o));
    coins.forEach(c => scene.remove(c));
    obstacles = [];
    coins = [];
    score = 0;
    relicCount = 0;
    gameSpeed = 0.5;
    currentLane = 1;
    playerBody.position.set(lanes[1], 3, 0);
    gameActive = true;

    clearInterval(window.spawner);
    window.spawner = setInterval(spawnEntities, 750);
}

document.getElementById('start-btn').addEventListener('click', startGame);

// Main Animation & Game Loop
const clock = new THREE.Clock();
function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    world.step(1 / 60, delta, 3);

    if (gameActive) {
        score += 1;
        gameSpeed += 0.00025;
        document.getElementById('score-val').innerText = Math.floor(score);
        document.getElementById('coins-val').innerText = relicCount;

        // Smooth Lane Switching & Position Sync
        playerBody.position.x += (lanes[currentLane] - playerBody.position.x) * 0.25;
        playerGroup.position.copy(playerBody.position);
        playerGroup.position.y -= 0.9; // Align feet with ground

        // Dynamic Running Animation Cycle
        if (!isJumping) {
            animTimer += delta * gameSpeed * 25;
            leftArm.rotation.x = Math.sin(animTimer) * 0.8;
            rightArm.rotation.x = -Math.sin(animTimer) * 0.8;
            leftLeg.rotation.x = -Math.sin(animTimer) * 0.9;
            rightLeg.rotation.x = Math.sin(animTimer) * 0.9;
            playerGroup.rotation.z = Math.sin(animTimer * 0.5) * 0.05; // Slight body lean
        } else {
            // Jump Pose
            leftArm.rotation.x = -1.5;
            rightArm.rotation.x = -1.5;
            leftLeg.rotation.x = 0.4;
            rightLeg.rotation.x = -0.4;
            playerGroup.rotation.z = 0;
        }

        if (playerBody.position.y <= 1.0) {
            playerBody.position.y = 1.0;
            isJumping = false;
        }

        // Obstacle Collision Check
        for (let i = obstacles.length - 1; i >= 0; i--) {
            obstacles[i].position.z += gameSpeed;

            if (Math.abs(obstacles[i].position.z - playerGroup.position.z) < 0.8 &&
                Math.abs(obstacles[i].position.x - playerGroup.position.x) < 0.7 &&
                playerGroup.position.y < 1.3) {
                gameActive = false;
                clearInterval(window.spawner);
                document.getElementById('modal-screen').style.display = 'flex';
            }

            if (obstacles[i].position.z > 10) {
                scene.remove(obstacles[i]);
                obstacles.splice(i, 1);
            }
        }

        // Coin Collection Check
        for (let i = coins.length - 1; i >= 0; i--) {
            coins[i].position.z += gameSpeed;
            coins[i].rotation.y += 0.08;

            if (Math.abs(coins[i].position.z - playerGroup.position.z) < 0.8 &&
                Math.abs(coins[i].position.x - playerGroup.position.x) < 0.8) {
                relicCount++;
                scene.remove(coins[i]);
                coins.splice(i, 1);
            } else if (coins[i].position.z > 10) {
                scene.remove(coins[i]);
                coins.splice(i, 1);
            }
        }
    }

    renderer.render(scene, camera);
}

setupEnvironment();
setupPlayer();
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
