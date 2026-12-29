// The 3D duck, built from simple shapes with Three.js
const THREE_URL =
  "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";

// How far the duck turns for each view, in radians (1.57 is a quarter turn)
const ANGLES = { login: -0.6, left: 1.25, front: 0, right: -1.25 };

let targetAngle = 0;

// Tells the duck which way to face. The animation below does the turning
export function turnDuck(view) {
  targetAngle = ANGLES[view];
}

// Pulls the back of the body upwards, so the tail grows smoothly out of it
function shapeTail(body) {
  const points = body.geometry.attributes.position;
  const normals = body.geometry.attributes.normal; // used for the shading
  const oldNormals = normals.clone();
  const isTail = (i) => points.getZ(i) < -0.2;

  for (let i = 0; i < points.count; i++) {
    if (!isTail(i)) continue;
    const y = points.getY(i);
    const back = (-points.getZ(i) - 0.2) / 0.8; // 0 = middle, 1 = very back
    const top = Math.min(Math.max((y + 0.75) / 0.75, 0), 1); // 0 = underneath
    points.setY(i, y + 1.15 * back ** 3 * top ** 2);
  }

  // Update the shading, but only where the shape changed
  body.geometry.computeVertexNormals();
  for (let i = 0; i < points.count; i++) {
    if (!isTail(i)) {
      normals.setXYZ(
        i,
        oldNormals.getX(i),
        oldNormals.getY(i),
        oldNormals.getZ(i),
      );
    }
  }
}

// Builds the duck out of stretched balls
function buildDuck(THREE) {
  const duck = new THREE.Group();
  // Lambert is a matte material: it has shading but no shine
  const yellow = new THREE.MeshLambertMaterial({ color: "#ffcf4d" });
  const orange = new THREE.MeshLambertMaterial({ color: "#ff8a4d" });
  const black = new THREE.MeshLambertMaterial({ color: "#272538" });

  // size and position are [x, y, z]: x = sideways, y = up, z = towards you
  function addBall(material, size, position) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
    ball.scale.set(...size);
    ball.position.set(...position);
    ball.castShadow = true;
    duck.add(ball);
    return ball;
  }

  const body = addBall(yellow, [0.95, 0.78, 1.2], [0, 0.78, 0]);
  shapeTail(body);
  addBall(yellow, [0.66, 0.64, 0.66], [0, 1.88, 0.5]); // head
  addBall(orange, [0.27, 0.11, 0.32], [0, 1.78, 1.14]); // beak
  addBall(black, [0.08, 0.08, 0.05], [-0.26, 2.02, 1.08]); // eyes
  addBall(black, [0.08, 0.08, 0.05], [0.26, 2.02, 1.08]);

  return duck;
}

export async function startDuck(canvas) {
  const THREE = await import(THREE_URL);

  // The renderer draws the scene, as seen by the camera, onto the canvas
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 2.3, 6.6);
  camera.lookAt(0, 1.15, 0);

  // Soft light from everywhere, plus a "sun" that makes the shadow
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9a0b8", 2.6));
  const sun = new THREE.DirectionalLight("#ffffff", 1.3);
  sun.position.set(-2, 6, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 6;
  scene.add(sun);

  // An invisible floor that only shows the shadow
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.ShadowMaterial({ opacity: 0.25 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const duck = buildDuck(THREE);
  scene.add(duck);

  // Keep the drawing sharp when the canvas changes size
  new ResizeObserver(() => {
    const size = canvas.clientWidth;
    if (size > 0) renderer.setSize(size, size, false);
  }).observe(canvas);

  const lessMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastTime = 0;

  // Runs before every frame: move the duck a little, then draw it
  renderer.setAnimationLoop((time) => {
    const seconds = Math.min((time - lastTime) / 1000, 0.1);
    lastTime = time;
    if (canvas.clientWidth === 0) return; // the profile is hidden

    if (lessMotion) {
      duck.rotation.y = targetAngle;
    } else {
      // Cover part of the remaining distance, so it slows down at the end
      duck.rotation.y +=
        (targetAngle - duck.rotation.y) * (1 - Math.exp(-6 * seconds));
      duck.position.y = 0.05 + Math.sin(time / 700) * 0.05; // gentle bobbing
    }
    renderer.render(scene, camera);
  });
}
