/* --------------------------------------------------------------------------
   KINETIC™ Scroll Animation Script
   -------------------------------------------------------------------------- */

// Config
const TOTAL_FRAMES = 240;
const framesDirectory = 'frames/';
const images = [];
let loadedImagesCount = 0;

// Elements
const preloaderOverlay = document.getElementById('preloader-overlay');
const preloaderProgress = document.getElementById('preloader-progress');
const preloaderStatus = document.getElementById('preloader-status');
const mainHeader = document.getElementById('main-header');
const canvas = document.getElementById('animation-canvas');
const context = canvas.getContext('2d');
const scrollContainer = document.getElementById('animation-trigger');
const textSlides = document.querySelectorAll('.text-slide');

// Canvas dimensions management
let canvasWidth = 0;
let canvasHeight = 0;

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvasWidth = window.innerWidth;
  canvasHeight = window.innerHeight;
  
  canvas.width = canvasWidth * dpr;
  canvas.height = canvasHeight * dpr;
  canvas.style.width = `${canvasWidth}px`;
  canvas.style.height = `${canvasHeight}px`;
  
  context.scale(dpr, dpr);
  
  // Redraw current frame
  renderFrame(currentFrameIndex);
}

// Draw image with "object-fit: cover" logic
function drawImageProp(ctx, img, x = 0, y = 0, w = ctx.canvas.width, h = ctx.canvas.height, offsetX = 0.5, offsetY = 0.5) {
  // Get canvas scaled dimensions if dpr scale is active
  const dpr = window.devicePixelRatio || 1;
  const targetW = w / dpr;
  const targetH = h / dpr;

  const iw = img.width;
  const ih = img.height;
  const r = Math.min(targetW / iw, targetH / ih);
  
  let nw = iw * r;   // new width
  let nh = ih * r;   // new height
  let cx, cy, cw, ch, ar = 1;

  // fill box
  if (nw < targetW) ar = targetW / nw;               
  if (Math.abs(ar - 1) < 1e-14 && nh < targetH) ar = targetH / nh; 
  nw *= ar;
  nh *= ar;

  // calc source rectangle
  cw = iw / (nw / targetW);
  ch = ih / (nh / targetH);

  cx = (iw - cw) * offsetX;
  cy = (ih - ch) * offsetY;

  // make sure source rectangle is valid
  if (cx < 0) cx = 0;
  if (cy < 0) cy = 0;
  if (cw > iw) cw = iw;
  if (ch > ih) ch = ih;

  ctx.drawImage(img, cx, cy, cw, ch, x, y, targetW, targetH);
}

// Current Frame State
let currentFrameIndex = 0;
let lastRenderedFrame = -1;

function renderFrame(index) {
  if (index < 0 || index >= TOTAL_FRAMES) return;
  const img = images[index];
  if (img && img.complete) {
    context.clearRect(0, 0, canvasWidth, canvasHeight);
    drawImageProp(context, img, 0, 0, canvas.width, canvas.height);
    lastRenderedFrame = index;
  }
}

// Smooth scroll mapping
let scrollProgress = 0;
let targetFrameIndex = 0;

function handleScroll() {
  // Header state
  if (window.scrollY > 50) {
    mainHeader.classList.add('scrolled');
  } else {
    mainHeader.classList.remove('scrolled');
  }

  // Calculate scroll animation progress
  const rect = scrollContainer.getBoundingClientRect();
  const containerHeight = scrollContainer.offsetHeight;
  const windowHeight = window.innerHeight;

  // Scroll offset relative to container top
  const relativeScrollTop = -rect.top;
  const scrollableDepth = containerHeight - windowHeight;

  if (relativeScrollTop >= 0 && relativeScrollTop <= scrollableDepth) {
    scrollProgress = relativeScrollTop / scrollableDepth;
  } else if (relativeScrollTop < 0) {
    scrollProgress = 0;
  } else {
    scrollProgress = 1;
  }

  // Map progress to frame index
  targetFrameIndex = Math.min(
    TOTAL_FRAMES - 1,
    Math.max(0, Math.floor(scrollProgress * TOTAL_FRAMES))
  );

  // Trigger animations for slides based on scroll percentage (0 - 100)
  const percent = scrollProgress * 100;
  textSlides.forEach(slide => {
    const start = parseFloat(slide.getAttribute('data-start'));
    const end = parseFloat(slide.getAttribute('data-end'));

    if (percent >= start && percent <= end) {
      slide.classList.add('active');
    } else {
      slide.classList.remove('active');
    }
  });

  // Request frame update
  requestAnimationFrame(tick);
}

function tick() {
  if (currentFrameIndex !== targetFrameIndex) {
    // Basic interpolation or direct assignment
    currentFrameIndex = targetFrameIndex;
    renderFrame(currentFrameIndex);
  }
}

// Load frames sequence
function preloadImages() {
  for (let i = 1; i <= TOTAL_FRAMES; i++) {
    const img = new Image();
    const frameNumber = String(i).padStart(3, '0');
    img.src = `${framesDirectory}ezgif-frame-${frameNumber}.jpg`;
    
    img.onload = () => {
      loadedImagesCount++;
      const progressPercent = Math.round((loadedImagesCount / TOTAL_FRAMES) * 100);
      
      // Update progress bar
      preloaderProgress.style.width = `${progressPercent}%`;
      preloaderStatus.textContent = `Loading frame ${loadedImagesCount} of ${TOTAL_FRAMES}...`;
      
      if (loadedImagesCount === TOTAL_FRAMES) {
        onPreloadComplete();
      }
    };
    
    img.onerror = () => {
      // If frame fails, count it anyway to not block loading
      loadedImagesCount++;
      if (loadedImagesCount === TOTAL_FRAMES) {
        onPreloadComplete();
      }
    };
    
    images.push(img);
  }
}

function onPreloadComplete() {
  preloaderStatus.textContent = 'Ready to launch.';
  
  // Fade out loading screen
  setTimeout(() => {
    preloaderOverlay.classList.add('fade-out');
    
    // Initialize view
    resizeCanvas();
    renderFrame(0);
    
    // Clean up loading DOM after transition
    setTimeout(() => {
      preloaderOverlay.style.display = 'none';
    }, 800);
  }, 300);
}

// Initial Setup
window.addEventListener('resize', resizeCanvas);
window.addEventListener('scroll', handleScroll);

// Initialize Preloading
preloadImages();
// Initial Header Check
handleScroll();
// Set canvas sizes initially
resizeCanvas();
