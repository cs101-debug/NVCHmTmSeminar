'use strict';

const STORAGE_KEYS = {
  session: 'certificateClaimSession',
  name: 'certificateClaimName',
  course: 'certificateClaimCourse'
};

const CERTIFICATE = {
  width: 1448,
  height: 1024,
  nameCenterX: 724,
  nameCenterY: 470,
  maxNameWidth: 920,
  startFontSize: 112,
  minFontSize: 42,
  fontFamily: 'Allura',
  color: '#d2a11b',
  imagePath: 'certificate-template.png'
};

function getStored(key) {
  try { return sessionStorage.getItem(key) || ''; } catch (_) { return ''; }
}

function setStored(key, value) {
  try { sessionStorage.setItem(key, value); } catch (_) { /* Browser storage may be disabled. */ }
}

function showError(element, message) {
  if (element) element.textContent = message;
}

function initWelcomePage() {
  const form = document.getElementById('sessionForm');
  if (!form) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const selected = form.querySelector('input[name="session"]:checked');
    const error = document.getElementById('sessionError');
    if (!selected) {
      showError(error, 'Please select the session you attended before continuing.');
      return;
    }
    setStored(STORAGE_KEYS.session, selected.value);
    window.location.href = 'name.html';
  });
}

function initDetailsPage() {
  const form = document.getElementById('detailsForm');
  if (!form) return;

  const session = getStored(STORAGE_KEYS.session);
  if (!session) {
    window.location.replace('index.html');
    return;
  }
  document.getElementById('selectedSession').textContent = session;

  const nameInput = document.getElementById('fullName');
  const courseSelect = document.getElementById('course');
  nameInput.value = getStored(STORAGE_KEYS.name);
  courseSelect.value = getStored(STORAGE_KEYS.course);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const error = document.getElementById('detailsError');
    const fullName = nameInput.value.trim().replace(/\s+/g, ' ');
    const course = courseSelect.value;
    if (fullName.length < 2) {
      showError(error, 'Please enter your full name.');
      nameInput.focus();
      return;
    }
    if (fullName.length > 80) {
      showError(error, 'Your full name must be 80 characters or fewer.');
      nameInput.focus();
      return;
    }
    const validCourses = [
      'Hospitality Management',
      'Tourism Management',
      'Hospitality Services Technology',
      'Hospitality Technology'
    ];
    if (!validCourses.includes(course)) {
      showError(error, 'Please select your course before continuing.');
      courseSelect.focus();
      return;
    }
    setStored(STORAGE_KEYS.name, fullName);
    setStored(STORAGE_KEYS.course, course);
    window.location.href = 'certificate.html';
  });
}

function initCertificatePage() {
  const canvas = document.getElementById('certificateCanvas');
  if (!canvas) return;

  const name = getStored(STORAGE_KEYS.name);
  const course = getStored(STORAGE_KEYS.course);
  const session = getStored(STORAGE_KEYS.session);
  if (!name || !course || !session) {
    window.location.replace(!session ? 'index.html' : 'name.html');
    return;
  }

  const ctx = canvas.getContext('2d');
  const error = document.getElementById('certificateError');
  const image = new Image();
  image.onload = async () => {
    canvas.width = CERTIFICATE.width;
    canvas.height = CERTIFICATE.height;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    try {
      if (document.fonts && document.fonts.load) {
        await document.fonts.load(`${CERTIFICATE.startFontSize}px ${CERTIFICATE.fontFamily}`);
      }
    } catch (_) { /* Use the browser's cursive fallback if the web font is unavailable. */ }
    drawRecipientName(ctx, name);
    showError(error, '');
  };
  image.onerror = () => showError(error, 'The certificate template could not be loaded. Make sure certificate-template.png is in the same folder as this page.');
  image.src = CERTIFICATE.imagePath;

  document.getElementById('downloadPng').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `${safeFileName(name)}-certificate.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  });

  document.getElementById('downloadPdf').addEventListener('click', () => {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      showError(error, 'PDF download needs an internet connection to load the PDF library. Please try again while online.');
      return;
    }
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 297, 210);
    pdf.save(`${safeFileName(name)}-certificate.pdf`);
  });
}

function drawRecipientName(ctx, name) {
  let fontSize = CERTIFICATE.startFontSize;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CERTIFICATE.color;
  ctx.shadowColor = 'rgba(255,255,255,.35)';
  ctx.shadowBlur = 1;
  do {
    ctx.font = `${fontSize}px "${CERTIFICATE.fontFamily}", cursive`;
    if (ctx.measureText(name).width <= CERTIFICATE.maxNameWidth) break;
    fontSize -= 2;
  } while (fontSize > CERTIFICATE.minFontSize);
  ctx.fillText(name, CERTIFICATE.nameCenterX, CERTIFICATE.nameCenterY, CERTIFICATE.maxNameWidth);
  ctx.shadowBlur = 0;
}

function safeFileName(value) {
  return value.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'participant';
}

document.addEventListener('DOMContentLoaded', () => {
  initWelcomePage();
  initDetailsPage();
  initCertificatePage();
});
