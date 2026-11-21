//====================
//
//   DUST v1.7
//
//====================
let particles = [];
let video;
let hands;
let indexX = null;
let indexY = null;
let noise;
let filter;
let distortion;

let lastX = null;
let lastY = null;
let audioStarted = false;

let currentFreq = 500;
let currentRoughness = 0.6;
let currentSpeed = 0;
let showInstructions = true;



function setup() {
  createCanvas(windowWidth, windowHeight);
  background(0);


  Tone.start();

// Rumore bianco
noise = new Tone.Noise("white");


// Filtro controllato dalla mano
filter = new Tone.Filter({
  type: "bandpass",
  frequency: 500,
  Q: 1
});

// Distorsione per renderlo ruvido
distortion = new Tone.Distortion({
  distortion: 0.6,
  oversample: "4x"
}).toDestination();

// Catena
noise.connect(filter);
filter.connect(distortion);

// Volume iniziale

noise.volume.value = -20;


  // Particelle
  for (let i = 0; i < 25000; i++) {
    let x = random(width);
    let y = random(height);

   particles.push({
  x,
  y,
  homeX: x,
  homeY: y,
  vx: random(-1,1),
  vy: random(-1,1),
  baseSize: random(1, 2.5)
});
  }
  // Video
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // MediaPipe Hands
  hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
  });

  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6
  });

  hands.onResults(gotHands);

  const camera = new Camera(video.elt, {
    onFrame: async () => {
      await hands.send({ image: video.elt });
    },
    width: 640,
    height: 480
  });

  camera.start();
}

function gotHands(results) {

  indexX = null;
  indexY = null;

  if (
    results.multiHandLandmarks &&
    results.multiHandLandmarks.length > 0
  ) {

    const landmarks = results.multiHandLandmarks[0];
    const indexTip = landmarks[8];

    if (
      indexTip.x < 0 || indexTip.x > 1 ||
      indexTip.y < 0 || indexTip.y > 1
    ) {
      return;
    }

    indexX = (1 - indexTip.x) * width;
    indexY = indexTip.y * height;

    if (!audioStarted) {
      noise.start();
      audioStarted = true;
      showInstructions = false;
    }
  }
}

function draw() {

  background(0);

  let t = frameCount * 0.02;
  let energy = 0.5 + sin(t) * 0.1;

  noStroke();

  // PARTICELLE

  let turbulence = map(
  currentRoughness,
  0.1,
  0.95,
  1,
  3
);
  for (let p of particles) {

p.vx += random(-0.01, 0.01);
p.vy += random(-0.01, 0.01);


    p.x += p.vx * energy * turbulence;
p.y += p.vy * energy * turbulence;


    p.vx *= 0.95;
    p.vy *= 0.95;

    let springStrength = 0.01;

    p.vx += (p.homeX - p.x) * springStrength;
    p.vy += (p.homeY - p.y) * springStrength;

    if (indexX !== null && indexY !== null) {

      let d = dist(p.x, p.y, indexX, indexY);
      let radius = 200;

      if (d < radius) {

        let force = (radius - d) * 0.1;
        let angle = atan2(p.y - indexY, p.x - indexX);

        p.vx += cos(angle) * force;
        p.vy += sin(angle) * force;
      }
    }

    if (p.x < 0) p.x = width;
    if (p.x > width) p.x = 0;
    if (p.y < 0) p.y = height;
    if (p.y > height) p.y = 0;

  
    
   let r = map(currentFreq, 80, 2000, 255, 100);
let b = map(currentFreq, 80, 2000, 100, 255);

let grain = map(
  currentRoughness,
  0.1,
  0.95,
  0,
  80
);

let jitter = random(-grain, grain);

let grainFactor = map(currentRoughness, 0.1, 0.95, 1, 2.5);

let size = p.baseSize * grainFactor;

let alpha = map(
  currentRoughness,
  0.1,
  0.95,
  120,
  220
);

fill(
  constrain(r + jitter, 0, 255),
  constrain(220 + jitter, 0, 255),
  constrain(b + jitter, 0, 255),
  alpha
);

circle(p.x, p.y, size);

  } 
  // AUDIO
  if (indexX !== null && indexY !== null) {

  let ny = constrain(indexY / height, 0, 1);

  currentFreq = map(ny, 0, 1, 2000, 80);

  currentRoughness = map(
    indexX,
    0,
    width,
    0.1,
    0.95
  );

  filter.frequency.rampTo(currentFreq, 0.05);

  distortion.distortion = currentRoughness;

  currentSpeed = 0;

  if (lastX !== null && lastY !== null) {
    currentSpeed = dist(indexX, indexY, lastX, lastY);
  }

  let amp = constrain(
    map(currentSpeed, 0, 40, -30, -5),
    -30,
    -5
  );

  noise.volume.rampTo(amp, 0.05);

  lastX = indexX;
  lastY = indexY;

} else {

  noise.volume.rampTo(-60, 0.3);

  lastX = null;
  lastY = null;
}

  if (showInstructions) {

  fill(255);
  textAlign(CENTER, CENTER);

  textSize(24);
  text("DUST", width / 2, height / 2 - 80);

  textSize(16);
  text(
    
"Explore the behavior of the dust.\nMove either index finger (one at a time)\n Up / Down  →  tone and color/nLeft / Right  →  roughness and granularity\n Speed  →  energy\n\nClick to enter fullscreen",

    width / 2,
    height / 2 + 10 );   
 
}
  
fill(180);
textAlign(LEFT, BOTTOM);
textSize(20);
textStyle(NORMAL);
text("Dust v.1.7", 20, height - 20);
}

function mousePressed() {
  let fs = fullscreen();
  fullscreen(!fs);

  setTimeout(() => {
    console.log(
      "window:",
      windowWidth,
      windowHeight
    );
  }, 500);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  createDust();
}

function createDust() {

  particles = [];

  for (let i = 0; i < 25000; i++) {

    let x = random(width);
    let y = random(height);

particles.push({
  x,
  y,
  homeX: x,
  homeY: y,
  vx: random(-1,1),
  vy: random(-1,1),
  baseSize: random(0.5, 2.5)
});
  }
}
