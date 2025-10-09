// js/upload.js
document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const docType = (params.get('docType') || 'document').toLowerCase();
  const contact = params.get('contact') || '';
  const location = params.get('location') || '';

  console.log('upload page params:', { docType, contact, location });

  // elements
  const docInstruction = document.getElementById('docInstruction');
  const metaInfo = document.getElementById('metaInfo');
  const step1 = document.getElementById('step1');
  const step2 = document.getElementById('step2');
  const step1Indicator = document.getElementById('step1-indicator');
  const step2Indicator = document.getElementById('step2-indicator');
  const uploadArea = document.getElementById('uploadArea');
  const uploadAreaBack = document.getElementById('uploadAreaBack');
  const docUploadFront = document.getElementById('docUploadFront');
  const docUploadBack = document.getElementById('docUploadBack');
  const nextBtn = document.getElementById('nextBtn');
  const cameraEl = document.getElementById('camera');
  const captureBtn = document.getElementById('captureBtn');
  const backBtn = document.getElementById('backBtn');

  // show meta info (for debugging & UX)
  metaInfo.textContent = contact ? `Contact via: ${contact.toUpperCase()}` : '';

  // Configure UI depending on docType
  // Handle ID card (two-sided) and ID book (single-sided) differently
  
  const isIdType = docType === 'id' || docType === 'idbook';
  if (docType === 'id') {
    docInstruction.textContent = 'You selected: ID card (face verification required). Please upload both sides of your ID.';
    step2.classList.add('hidden');
    // label upload areas for ID front/back
    uploadArea && uploadArea.querySelector('.upload-text') && (uploadArea.querySelector('.upload-text').textContent = 'Upload the FRONT of the ID');
    uploadAreaBack && uploadAreaBack.querySelector('.upload-text') && (uploadAreaBack.querySelector('.upload-text').textContent = 'Upload the BACK of the ID');
    // show back upload area for ID cards
    uploadAreaBack && uploadAreaBack.classList.remove('hidden');
  } else if (docType === 'idbook') {
    docInstruction.textContent = 'You selected: ID Book (face verification required). Please upload your ID Book.';
    step2.classList.add('hidden');
    // label upload area for ID Book (front only)
    uploadArea && uploadArea.querySelector('.upload-text') && (uploadArea.querySelector('.upload-text').textContent = 'Upload your ID Book');
    // hide back upload area for ID Book
    uploadAreaBack && uploadAreaBack.classList.add('hidden');
  } else {
    // For non-ID documents we require both: the selected document and an ID (front)
    const pretty = docType.charAt(0).toUpperCase() + docType.slice(1);
    docInstruction.textContent = `You selected: ${pretty}. Please upload your ${pretty} and a photo/scan of your ID.`;
    // label upload areas: front = document, back = ID front
    uploadArea && uploadArea.querySelector('.upload-text') && (uploadArea.querySelector('.upload-text').textContent = `Upload your ${pretty}`);
    uploadAreaBack && uploadAreaBack.querySelector('.upload-text') && (uploadAreaBack.querySelector('.upload-text').textContent = 'Upload your ID (front)');
    // show back upload area for collecting ID for non-ID flows as well
    uploadAreaBack && uploadAreaBack.classList.remove('hidden');
    // keep step2 (face-scan) for verification of the user when an ID is provided
    // leave step2 and step2Indicator present so we can proceed to camera step after uploads
  }

  // Drag & Drop (optional)
  // helper to wire a given upload area and input
  function wireUpload(areaEl, inputEl, onSelected) {
    if (!areaEl || !inputEl) return;
    ;['dragenter','dragover'].forEach(evt =>
      areaEl.addEventListener(evt, (e) => { e.preventDefault(); areaEl.classList.add('dragover'); }, false)
    );
    ;['dragleave','drop'].forEach(evt =>
      areaEl.addEventListener(evt, (e) => { e.preventDefault(); areaEl.classList.remove('dragover'); }, false)
    );
    areaEl.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      if (files && files.length) {
        inputEl.files = files;
        onSelected(files[0]);
      }
    });
    areaEl.addEventListener('click', () => inputEl.click());
    areaEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { inputEl.click(); } });
    inputEl.addEventListener('change', () => { if (inputEl.files && inputEl.files.length > 0) onSelected(inputEl.files[0]); });
  }

  // wire front/back if present
  wireUpload(uploadArea, docUploadFront, (file) => onFileSelected(file, 'front'));
  wireUpload(uploadAreaBack, docUploadBack, (file) => onFileSelected(file, 'back'));

  const selectedFiles = { front: null, back: null };

  // initial next button state
  if (nextBtn) nextBtn.disabled = true;

  // Helper: determine whether the required uploads are present for this docType
  function requiredFilesPresent() {
    // ID book -> only front required
    if (docType === 'idbook') return !!(selectedFiles.front);
    // ID card -> both sides required
    if (docType === 'id') return !!(selectedFiles.front && selectedFiles.back);
    // non-ID documents -> document (front) and ID front (back) required
    return !!(selectedFiles.front && selectedFiles.back);
  }

  // If required files are present, auto-enable next and (for flows that need face-scan) auto-open camera
  function checkRequiredAndMaybeStartCamera() {
    const needFaceScan = true; // all flows use face-scan after required uploads
    const present = requiredFilesPresent();
    // enable/disable next button consistently
    nextBtn.disabled = !present;
    if (present && needFaceScan) {
      // If we are still on step1, proceed to face-scan automatically
      if (!step2 || step2.classList.contains('hidden')) {
        proceedToFaceScan();
      }
    }
  }

  function onFileSelected(file, side = 'front') {
    console.log('file selected:', file);
    // basic file size/type check (5MB)
    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      alert('File is too large (max 5MB). Please choose a smaller file.');
      // clear the corresponding input element
      if (side === 'back' && docUploadBack) docUploadBack.value = '';
      if (side === 'front' && docUploadFront) docUploadFront.value = '';
      return;
    }
    const allowed = ['image/jpeg','image/png','application/pdf'];
    if (!allowed.includes(file.type)) {
      alert('File type not allowed. Use JPG/PNG/PDF.');
      // clear the corresponding input element
      if (side === 'back' && docUploadBack) docUploadBack.value = '';
      if (side === 'front' && docUploadFront) docUploadFront.value = '';
      return;
    }

    const area = side === 'back' ? uploadAreaBack : uploadArea;
    area && area.querySelector('.upload-text') && (area.querySelector('.upload-text').textContent = `Uploaded: ${file.name}`);
    selectedFiles[side] = file;

    // Update next button and maybe auto-start camera when required files are present
    checkRequiredAndMaybeStartCamera();
  }

  function proceedToFaceScan() {
    // show step 2 (face-scan)
    step1.classList.add('hidden');
    step2 && step2.classList.remove('hidden');
    step1Indicator.classList.remove('active');
    step2Indicator && step2Indicator.classList.add('active');

    // start camera automatically when step2 is shown
    startCamera().catch(err => {
      console.error('camera start error:', err);
      alert('Unable to access camera. Please allow camera permissions or try a different browser.');
    });
  }

  // Next button behavior: if back upload area is visible, require both files and proceed to face-scan (step2).
  nextBtn.addEventListener('click', () => {
    const backRequired = uploadAreaBack && !uploadAreaBack.classList.contains('hidden');
    if (backRequired) {
      if (!selectedFiles.front || !selectedFiles.back) {
        alert('Please upload both required files before continuing.');
        return;
      }
      // show step 2 (face-scan)
      step1.classList.add('hidden');
      step2 && step2.classList.remove('hidden');
      step1Indicator.classList.remove('active');
      step2Indicator && step2Indicator.classList.add('active');

      // start camera automatically when step2 is shown
      startCamera().catch(err => {
        console.error('camera start error:', err);
        alert('Unable to access camera. Please allow camera permissions or try a different browser.');
      });
    } else {
      // No back required: single document flow -> proceed to certification
      if (!docUploadFront.files || docUploadFront.files.length === 0) {
        alert('Please upload a file before continuing.');
        return;
      }
      const qs = new URLSearchParams({ docType, contact, location }).toString();
      console.log('Proceed to certification with qs:', qs);
      window.location.href = `certification.html?${qs}`;
    }
  });

  // Camera management
  let stream = null;
  let streaming = false;

  async function startCamera() {
    if (streaming) return;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      cameraEl.srcObject = stream;
      streaming = true;
      captureBtn.textContent = 'Capture Face';
      console.log('Camera started');
    } catch (err) {
      console.error('getUserMedia error', err);
      throw err;
    }
  }

  // captureBtn toggles: if camera not active -> already started by startCamera() above,
  // otherwise capture current frame and proceed.
  captureBtn.addEventListener('click', () => {
    if (!streaming) {
      // start camera if user presses Start manually
      startCamera().catch(err => alert('Cannot start camera: ' + err.message));
      return;
    }
    // Capture a snapshot from video
    try {
      const canvas = document.createElement('canvas');
      canvas.width = cameraEl.videoWidth || 640;
      canvas.height = cameraEl.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(cameraEl, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png');
      console.log('Face snapshot captured (data url length):', dataUrl.length);

      // Stop camera
      if (stream) stream.getTracks().forEach(t => t.stop());
      streaming = false;

      // show success & proceed
      alert('Face captured successfully Proceeding to certify...');
      const qs = new URLSearchParams({ docType, contact, location }).toString();
      window.location.href = `certification.html?${qs}`;
    } catch (err) {
      console.error('capture error', err);
      alert('Error capturing face. Try again.');
    }
  });

  // back button from step2
  backBtn && backBtn.addEventListener('click', () => {
    // stop camera if running
    if (stream) stream.getTracks().forEach(t => t.stop());
    streaming = false;
    step2.classList.add('hidden');
    step1.classList.remove('hidden');
    step2Indicator && step2Indicator.classList.remove('active');
    step1Indicator.classList.add('active');
  });
});
