// DOM Elements
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const previewArea = document.getElementById('previewArea');
const previewImage = document.getElementById('previewImage');
const processBtn = document.getElementById('processBtn');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const loadingSection = document.getElementById('loadingSection');
const resultPlaceholder = document.getElementById('resultPlaceholder');
const resultPreview = document.getElementById('resultPreview');
const comparisonContainer = document.getElementById('comparisonContainer');
const comparisonSlider = document.getElementById('comparisonSlider');
const comparisonBefore = document.getElementById('comparisonBefore');
const comparisonAfter = document.getElementById('comparisonAfter');

let currentImage = null;
let segmenter = null;
let resultImageData = null;

// Initialize MediaPipe Selfie Segmentation
async function initializeSegmenter() {
    segmenter = new SelfieSegmentation({
        locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`;
        }
    });

    segmenter.setOptions({
        modelSelection: 1,
        selfieMode: false
    });

    segmenter.onResults(onSegmentationResults);
    
    console.log('MediaPipe initialized successfully');
}

// Event Listeners
dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleImageFile(files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleImageFile(e.target.files[0]);
    }
});

processBtn.addEventListener('click', processImage);
downloadBtn.addEventListener('click', downloadResult);
resetBtn.addEventListener('click', resetTool);

// Handle image file selection
function handleImageFile(file) {
    if (!file.type.startsWith('image/')) {
        alert('Please select an image file (JPG, PNG, or WEBP)');
        return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
        alert('Please select an image smaller than 5MB');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        previewImage.src = e.target.result;
        previewArea.style.display = 'block';
        
        currentImage = new Image();
        currentImage.src = e.target.result;
        currentImage.onload = () => {
            // Set comparison images
            comparisonBefore.src = e.target.result;
        };
    };
    reader.readAsDataURL(file);
}

// Process image with AI
async function processImage() {
    if (!currentImage || !segmenter) return;
    
    loadingSection.style.display = 'block';
    processBtn.disabled = true;
    
    try {
        await segmenter.send({image: currentImage});
    } catch (error) {
        console.error('Processing error:', error);
        alert('Error processing image! Please try again.');
        loadingSection.style.display = 'none';
        processBtn.disabled = false;
    }
}

// Handle segmentation results
function onSegmentationResults(results) {
    // Create a temporary canvas to process the result
    const tempCanvas = document.createElement('canvas');
    const ctx = tempCanvas.getContext('2d');
    
    tempCanvas.width = results.image.width;
    tempCanvas.height = results.image.height;
    
    // Draw mask
    ctx.save();
    ctx.drawImage(results.segmentationMask, 0, 0, tempCanvas.width, tempCanvas.height);
    
    // Use composite operation to remove background
    ctx.globalCompositeOperation = 'source-in';
    ctx.drawImage(results.image, 0, 0, tempCanvas.width, tempCanvas.height);
    
    ctx.restore();
    
    // Convert canvas to data URL
    resultImageData = tempCanvas.toDataURL('image/png');
    
    // Show results
    loadingSection.style.display = 'none';
    resultPreview.src = resultImageData;
    resultPreview.style.display = 'block';
    resultPlaceholder.style.display = 'none';
    downloadBtn.style.display = 'flex';
    comparisonAfter.src = resultImageData;
    comparisonContainer.style.display = 'block';
    
    // Initialize comparison slider
    initComparisonSlider();
    
    console.log('Background removed successfully');
}

// Initialize comparison slider
function initComparisonSlider() {
    const slider = document.querySelector('.comparison-slider');
    const handle = document.querySelector('.comparison-slider-handle');
    const before = document.querySelector('.comparison-before');
    
    let isDragging = false;
    
    function updateSliderPosition(clientX) {
        const sliderRect = slider.getBoundingClientRect();
        let position = (clientX - sliderRect.left) / sliderRect.width;
        position = Math.max(0, Math.min(1, position));
        
        before.style.width = `${position * 100}%`;
        handle.style.left = `${position * 100}%`;
    }
    
    handle.addEventListener('mousedown', () => {
        isDragging = true;
    });
    
    window.addEventListener('mousemove', (e) => {
        if (isDragging) {
            updateSliderPosition(e.clientX);
        }
    });
    
    window.addEventListener('mouseup', () => {
        isDragging = false;
    });
    
    // Touch events for mobile
    handle.addEventListener('touchstart', () => {
        isDragging = true;
    });
    
    window.addEventListener('touchmove', (e) => {
        if (isDragging && e.touches.length > 0) {
            updateSliderPosition(e.touches[0].clientX);
        }
    });
    
    window.addEventListener('touchend', () => {
        isDragging = false;
    });
}

// Download result
function downloadResult() {
    if (!resultImageData) return;
    
    const link = document.createElement('a');
    link.download = 'background-removed.png';
    link.href = resultImageData;
    link.click();
}

// Reset tool
function resetTool() {
    fileInput.value = '';
    previewArea.style.display = 'none';
    comparisonContainer.style.display = 'none';
    downloadBtn.style.display = 'none';
    resultPreview.style.display = 'none';
    resultPlaceholder.style.display = 'flex';
    processBtn.disabled = false;
    currentImage = null;
    resultImageData = null;
}

// Initialize the app
initializeSegmenter().catch(console.error);