/****************************************************
 * =========================================
 *  PROJECT: Harmony Pads
 *  VERSION: v2.8
 *  AUTHOR: Marcella Mandanici
 *  DATE: 28-06-2026
 * =========================================
 *
 * DESCRIZIONE:
 * Sistema audio reattivo basato su tracking mani
 * (MediaPipe) con gestione dinamica di pads armonici.
 * =========================================
 ****************************************************/

const APP_VERSION = "2.8";
const PROJECT_NAME = "Harmony Pads";

let videoElement;
let camera;
let hands;

let rightHand = null;
let leftHand = null;

let ovalWidthFactor = 0.22;
let ovalHeightFactor = 0.45;

let ovalWidthSlider;
let ovalHeightSlider;

let smoothX = null;
let smoothY = null;

let stableZone = null;
let zoneFrames = 0;
const zoneThreshold = 6;

let showHandDots = true;
let fullscreenButton;

let sampleLeft, sampleCenter, sampleRight;
let volLeft = 0, volCenter = 0, volRight = 0;
let audioStarted = false;

let selectedSet = 0;

let transposeSlider;
let tLabel;
let controlPanel;

let activeHandLabel = null; // "left" o "right"

// POSIZIONI GLOBALI OVALI
const LEFT_POS = 0.18;
const CENTER_POS = 0.50;
const RIGHT_POS = 0.82;

/****************************************************
 * PRELOAD
 ****************************************************/
function preload() {
  sampleLeft   = loadSound("audio/left1.mp3");
  sampleCenter = loadSound("audio/center1.mp3");
  sampleRight  = loadSound("audio/right1.mp3");
}

/****************************************************
 * SETUP
 ****************************************************/
function setup() {
  createCanvas(windowWidth, windowHeight);

  videoElement = document.getElementById("inputVideo");

  // MediaPipe locale
  hands = new Hands({
    locateFile: (file) => `mediapipe/${file}`
  });

  hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
  });

  hands.onResults(onResults);

  camera = new Camera(videoElement, {
    onFrame: async () => {
      await hands.send({ image: videoElement });
    },
    width: 640,
    height: 480
  });

  camera.start();

  /****************************************************
   * MINI PANNELLO
   ****************************************************/
  controlPanel = createDiv();
  controlPanel.position(20, 20);
  controlPanel.style("padding", "10px 12px");
  controlPanel.style("background", "rgba(0,0,0,0.6)");
  controlPanel.style("border-radius", "14px");
  controlPanel.style("backdrop-filter", "blur(6px)");
  controlPanel.style("color", "white");
  controlPanel.style("font-family", "sans-serif");
  controlPanel.style("user-select", "none");

  // Titolo
  let title = createDiv("Controls");
  title.parent(controlPanel);
  title.style("font-size", "18px");
  title.style("margin-bottom", "8px");
  title.style("opacity", "0.8");

  let startBtn = createButton("START AUDIO");
  startBtn.parent(controlPanel);
  startBtn.style("padding", "10px 12px");
  startBtn.style("background", "#4CAF50");
  startBtn.style("color", "white");
  startBtn.style("border-radius", "10px");
  startBtn.style("margin-top", "8px");

  startBtn.mousePressed(() => {
    userStartAudio();
    getAudioContext().resume();

    sampleLeft.setVolume(0);
    sampleCenter.setVolume(0);
    sampleRight.setVolume(0);

    sampleLeft.loop();
    sampleCenter.loop();
    sampleRight.loop();

    safeJump(sampleLeft);
    safeJump(sampleCenter);
    safeJump(sampleRight);

    audioStarted = true;
  });

  // Pulsante per mostrare/nascondere i puntini delle mani
  let handDotsButton = createButton("HAND DOTS: ON");
  handDotsButton.parent(controlPanel);
  handDotsButton.style("padding", "10px 12px");
  handDotsButton.style("font-size", "12px");
  handDotsButton.style("background", "#4CAF50");
  handDotsButton.style("color", "white");
  handDotsButton.style("border", "none");
  handDotsButton.style("border-radius", "10px");
  handDotsButton.style("cursor", "pointer");

  handDotsButton.mousePressed(() => {
    showHandDots = !showHandDots;

    if (showHandDots) {
      handDotsButton.html("HAND DOTS: ON");
      handDotsButton.style("background", "#4CAF50");
    } else {
      handDotsButton.html("HAND DOTS: OFF");
      handDotsButton.style("background", "#333");
    }
  });

  fullscreenButton = createButton("FULLSCREEN OFF");
  fullscreenButton.parent(controlPanel);
  fullscreenButton.style("padding", "10px 12px");
  fullscreenButton.style("font-size", "12px");
  fullscreenButton.style("background", "#333");
  fullscreenButton.style("color", "white");
  fullscreenButton.style("border", "none");
  fullscreenButton.style("border-radius", "10px");
  fullscreenButton.style("cursor", "pointer");

  fullscreenButton.mousePressed(() => {
    let fs = fullscreen();
    fullscreen(!fs);

    if (!fs) {
      fullscreenButton.html("FULLSCREEN ON");
      fullscreenButton.style("background", "#4CAF50");
      controlPanel.style("display", "none");
    } else {
      fullscreenButton.html("FULLSCREEN OFF");
      fullscreenButton.style("background", "#333");
      controlPanel.style("display", "block");
    }
  });

  // --- SLIDER OVAL WIDTH ---
  let wLabel = createDiv("Oval Width");
  wLabel.parent(controlPanel);
  wLabel.style("margin-top", "10px");
  wLabel.style("opacity", "0.7");

  ovalWidthSlider = createSlider(0.05, 0.5, 0.22, 0.01);
  ovalWidthSlider.parent(controlPanel);
  ovalWidthSlider.style("width", "140px");

  // --- SLIDER OVAL HEIGHT ---
  let hLabel = createDiv("Oval Height");
  hLabel.parent(controlPanel);
  hLabel.style("margin-top", "8px");
  hLabel.style("opacity", "0.7");

  ovalHeightSlider = createSlider(0.1, 0.8, 0.45, 0.01);
  ovalHeightSlider.parent(controlPanel);
  ovalHeightSlider.style("width", "140px");

  // --- SLIDER TRANSPOSE ---
  tLabel = createDiv("Transpose");
  tLabel.parent(controlPanel);
  tLabel.style("margin-top", "8px");
  tLabel.style("opacity", "0.7");

  transposeSlider = createSlider(-4, 4, 0, 1);
  transposeSlider.parent(controlPanel);
  transposeSlider.style("width", "140px");
}

/****************************************************
 * DRAW
 ****************************************************/
function draw() {
  background(0);
  ovalWidthFactor = ovalWidthSlider.value();
  ovalHeightFactor = ovalHeightSlider.value();

  drawThreeOvals();
  drawHands();
  updateHarmony();

  if (!audioStarted) {
    fill(255);
    textAlign(CENTER, CENTER);

    textStyle(BOLD);
    textSize(30);
    text("HARMONY PADS", width / 2, height / 2 - 80);

    textStyle(NORMAL);
    textSize(16);
    textLeading(24);
    text(
      "Move one hand at a time \ninside the ovals.\nThe closer you get to the center,\nthe louder the sound becomes.",
      width / 2,
      height / 2
    );

    textStyle(BOLD);
    textSize(24);
    textLeading(40);
    text("CLICK \nSTART AUDIO \nTO BEGIN", width / 2, height / 2 + 120);
  }

  fill(255, 120);
  textSize(12);
  textAlign(RIGHT, BOTTOM);
  text(`${PROJECT_NAME} v${APP_VERSION}`, width - 10, height - 10);
}

/****************************************************
 * OVALI
 ****************************************************/
function drawThreeOvals() {
  let w = width * ovalWidthFactor;
  let h = height * ovalHeightFactor;

  let leftX   = width * LEFT_POS;
  let centerX = width * CENTER_POS;
  let rightX  = width * RIGHT_POS;
  let y       = height * 0.50;

  let hand = rightHand || leftHand;
  let hx = hand ? hand.x * width : null;
  let hy = hand ? hand.y * height : null;

  function drawAnimatedOval(cx, cy, baseColor, borderColor) {
    noStroke();
    fill(baseColor[0], baseColor[1], baseColor[2], 200);
    ellipse(cx, cy, w, h);

    let t = 0;

    if (hand) {
      let dx = hx - cx;
      let dy = hy - cy;
      let dist = sqrt(dx * dx + dy * dy);

      let r = (w + h) * 0.25;
      t = 1 - dist / r;
      t = constrain(t, 0, 1);
    }

    let thickness = 6 + t * 20;
    let alpha = 80 + t * 175;

    stroke(borderColor[0], borderColor[1], borderColor[2], alpha);
    strokeWeight(thickness);
    noFill();
    ellipse(cx, cy, w, h);
  }

  drawAnimatedOval(leftX,   y, [0, 255, 0],     [150, 255, 150]);
  drawAnimatedOval(centerX, y, [255, 255, 0],   [255, 255, 150]);
  drawAnimatedOval(rightX,  y, [112, 0, 159],   [200, 100, 230]);
}

/****************************************************
 * MANI
 ****************************************************/
function drawHands() {
  if (!showHandDots) return;

  noStroke();

  if (leftHand) {
    fill(255, 255, 255);
    ellipse(leftHand.x * width, leftHand.y * height, 30);
  }

  if (rightHand) {
    fill(40, 40, 40);
    ellipse(rightHand.x * width, rightHand.y * height, 30);
  }
}

function onResults(results) {
  rightHand = null;
  leftHand = null;

  if (!results.multiHandLandmarks || !results.multiHandedness) return;

  for (let i = 0; i < results.multiHandLandmarks.length; i++) {
    const landmarks = results.multiHandLandmarks[i];
    const handedness = results.multiHandedness[i].label;

    if (!landmarks[9]) continue;
    const p = landmarks[9];

    if (handedness === "Right") {
      rightHand = { x: 1 - p.x, y: p.y };
    } else {
      leftHand = { x: 1 - p.x, y: p.y };
    }
  }
}

/****************************************************
 * ZONE
 ****************************************************/
function getZone(x, y) {
  let w = width * ovalWidthFactor;
  let h = height * ovalHeightFactor;

  let leftX   = width * LEFT_POS;
  let centerX = width * CENTER_POS;
  let rightX  = width * RIGHT_POS;
  let cy      = height * 0.50;

  function inside(px, py, cx) {
    return (pow(px - cx, 2) / pow(w / 2, 2)) + (pow(py - cy, 2) / pow(h / 2, 2)) <= 1;
  }

  if (inside(x, y, leftX))   return "left";
  if (inside(x, y, centerX)) return "center";
  if (inside(x, y, rightX))  return "right";

  return null;
}

/****************************************************
 * INTENSITA' NELL'OVALE
 ****************************************************/
function ovalIntensity(px, py, cx, cy, w, h) {
  let dx = (px - cx) / (w / 2);
  let dy = (py - cy) / (h / 2);

  let d = sqrt(dx * dx + dy * dy);
  let t = constrain(1 - d, 0, 1);

  return pow(t, 2.5);
}

/****************************************************
 * ARMONIA
 ****************************************************/
function updateHarmony() {
  if (!audioStarted) return;

  let transposeSemitones = transposeSlider.value();
  tLabel.html("Transpose: " + transposeSemitones);

  let targetLeft = 0;
  let targetCenter = 0;
  let targetRight = 0;

  function getHandZone(hand) {
    if (!hand) return null;
    return getZone(hand.x * width, hand.y * height);
  }

  let zoneR = getHandZone(rightHand);
  let zoneL = getHandZone(leftHand);

  if (zoneR) {
    if (activeHandLabel !== "right") {
      activeHandLabel = "right";
    }
  }

  if (zoneL) {
    if (activeHandLabel !== "left") {
      activeHandLabel = "left";
    }
  }

  let activeHand = null;

  if (!activeHand) {
    smoothX = null;
    smoothY = null;
  }

  if (activeHandLabel === "right") {
    activeHand = rightHand;
  } else if (activeHandLabel === "left") {
    activeHand = leftHand;
  }

  if (activeHand) {
    if (smoothX === null) {
      smoothX = activeHand.x;
      smoothY = activeHand.y;
    }

    smoothX = lerp(smoothX, activeHand.x, 0.2);
    smoothY = lerp(smoothY, activeHand.y, 0.2);

    let zone = getZone(smoothX * width, smoothY * height);

    let w = width * ovalWidthFactor;
    let h = height * ovalHeightFactor;

    let lx = width * LEFT_POS;
    let cx = width * CENTER_POS;
    let rx = width * RIGHT_POS;
    let cy = height * 0.50;

    if (zone === "left") {
      targetLeft = ovalIntensity(smoothX * width, smoothY * height, lx, cy, w, h);
      if (targetLeft < 0.05) targetLeft = 0.05;
      targetLeft *= 2.5;
    }
    if (zone === "center") {
      targetCenter = ovalIntensity(smoothX * width, smoothY * height, cx, cy, w, h);
      if (targetCenter < 0.05) targetCenter = 0.05;
      targetCenter *= 2.5;
    }
    if (zone === "right") {
      targetRight = ovalIntensity(smoothX * width, smoothY * height, rx, cy, w, h);
      if (targetRight < 0.05) targetRight = 0.05;
      targetRight *= 2.5;
    }
  }

  let rate = pow(2, transposeSemitones / 12);

  sampleLeft.rate(rate);
  sampleCenter.rate(rate);
  sampleRight.rate(rate);

  volLeft   = lerp(volLeft, targetLeft, 0.08);
  volCenter = lerp(volCenter, targetCenter, 0.08);
  volRight  = lerp(volRight, targetRight, 0.08);

  if (targetLeft > 0 && !sampleLeft.isPlaying()) {
    sampleLeft.loop();
    sampleLeft.jump(random(2, sampleLeft.duration() - 2));
  }

  if (targetCenter > 0 && !sampleCenter.isPlaying()) {
    sampleCenter.loop();
    sampleCenter.jump(random(2, sampleCenter.duration() - 2));
  }

  if (targetRight > 0 && !sampleRight.isPlaying()) {
    sampleRight.loop();
    sampleRight.jump(random(2, sampleRight.duration() - 2));
  }

  sampleLeft.setVolume(volLeft, 0.05);
  sampleCenter.setVolume(volCenter, 0.05);
  sampleRight.setVolume(volRight, 0.05);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

  if (!fullscreen()) {
    controlPanel.style("display", "block");
    fullscreenButton.html("FULLSCREEN OFF");
    fullscreenButton.style("background", "#333");
  }
}

function safeJump(sample) {
  let d = sample.duration();
  if (d > 4) {
    sample.jump(random(2, d - 2));
  } else {
    sample.jump(0);
  }
}
