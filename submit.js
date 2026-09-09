fetch('assets/iconkit-data.json').then(r => r.json()).then(loadRobotAnimations).catch(() => {
    console.warn('assets/iconkit-data.json not found. robot/spider poses will use approximations');
});

let API_BASE = "";
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const res = await fetch("https://iconsgallery.pages.dev/assets/API_BASE.txt");
        if (res.ok) API_BASE = (await res.text()).trim();
    } catch (err) {
        console.error("Error fetching API_BASE.txt:", err);
    }
});

let uploadedPng = null;
let uploadedPlist = null;
let uploadedProjectFiles = [];
let previewRenderer = null;
let hasViewedGuidelines = false;

document.addEventListener('DOMContentLoaded', () => {
    setupFileDropZones();
    setupColorPickers();
    setupCollabToggle();
    setupPreviewGlow();
    setupLivePreviewUpdates();
    document.getElementById('generateBtn').addEventListener('click', generateGdicon);

    document.getElementById('guidelinesContent').innerHTML = parseMarkdown(guidelinesText);
    
    document.getElementById('btnGuidelines').addEventListener('click', () => {
        hasViewedGuidelines = true;
        document.getElementById('guidelinesPopup').classList.add('active');
    });
    
    document.getElementById('btnCloseGuidelines').addEventListener('click', () => {
        document.getElementById('guidelinesPopup').classList.remove('active');
    });

    document.getElementById('btnAckSpaceWarning').addEventListener('click', () => {
        document.getElementById('spaceWarningPopup').classList.remove('active');
    });
    document.getElementById('btnCloseSpaceWarning').addEventListener('click', () => {
        document.getElementById('spaceWarningPopup').classList.remove('active');
    });

    document.getElementById('btnAckProjectWarning').addEventListener('click', () => {
        document.getElementById('projectFileWarningPopup').classList.remove('active');
    });
    document.getElementById('btnCloseProjectWarning').addEventListener('click', () => {
        document.getElementById('projectFileWarningPopup').classList.remove('active');
    });
});

function checkFilenameForSpaces(file) {
    if (file && file.name.includes(' ')) {
        document.getElementById('spaceWarningFilename').textContent = `File: "${file.name}"`;
        document.getElementById('spaceWarningPopup').classList.add('active');
    }
}

function setupFileDropZones() {
    const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobileDevice) {
        // attempt at fixing the random "43867438.png" filenames from mobile submissions
        document.getElementById('pngUpload').removeAttribute('accept');
    }

    setupDropZone('pngDropZone', 'pngUpload', isMobileDevice ? '' : '.png', false, async files => {
        const file = files[0];

        if (!(await isValidPngFile(file))) {
            const errBox = document.getElementById('validationErrors');
            errBox.style.display = 'block';
            errBox.innerHTML = `<p class="error-item">⚠ "${escapeHtml(file.name)}" doesn't look like a valid PNG file. Please pick your actual PNG spritesheet.</p>`;
            return;
        }

        uploadedPng = file;
        document.getElementById('pngDropLabel').innerHTML =
            `<span class="drop-icon">✅</span><span><strong>${escapeHtml(file.name)}</strong> ready</span>`;
        checkFilenameForSpaces(file);
        tryPreview();
    });

    setupDropZone('plistDropZone', 'plistUpload', '.plist', false, files => {
        const file = files[0];
        uploadedPlist = file;
        document.getElementById('plistDropLabel').innerHTML =
            `<span class="drop-icon">✅</span><span><strong>${escapeHtml(file.name)}</strong> ready</span>`;
        checkFilenameForSpaces(file);
        tryPreview();
    });

    setupDropZone('projectDropZone', 'projectUpload', '', true, files => {
        if (!files || files.length === 0) return;
        const { valid, invalid } = splitProjectFilesByExtension(files);

        if (invalid.length > 0) {
            showProjectFileWarning(invalid);
        }

        if (valid.length === 0) return;
        uploadedProjectFiles = valid;
        document.getElementById('projectDropLabel').innerHTML =
            `<span class="drop-icon">✅</span><span><strong>${valid.length} file(s)</strong> attached</span>`;
    });
}

// PNG file signature (magic bytes): 89 50 4E 47 0D 0A 1A 0A
async function isValidPngFile(file) {
    try {
        const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
        const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
        return sig.every((b, i) => header[i] === b);
    } catch (err) {
        console.warn('Could not verify PNG signature:', err);
        return true; // don't block the user over a read failure
    }
}

function checkFilenameForSpaces(file) {
    if (file && file.name.includes(' ')) {
        document.getElementById('spaceWarningFilename').textContent = `File: "${file.name}"`;
        document.getElementById('spaceWarningPopup').classList.add('active');
    }
}

const ALLOWED_PROJECT_EXTENSIONS = [
    '.psd', '.pdn', '.svg', '.fla', '.xcf', '.ai', '.clip',
    '.sai', '.sai2', '.kra', '.procreate', '.aep', '.psb'
];

function splitProjectFilesByExtension(files) {
    const valid = [];
    const invalid = [];
    for (const f of files) {
        const name = f.name.toLowerCase();
        const ok = ALLOWED_PROJECT_EXTENSIONS.some(ext => name.endsWith(ext));
        (ok ? valid : invalid).push(f);
    }
    return { valid, invalid };
}

function showProjectFileWarning(invalidFiles) {
    document.getElementById('projectWarningFileList').textContent =
        invalidFiles.map(f => f.name).join(', ');
    document.getElementById('projectFileWarningPopup').classList.add('active');
}

function setupDropZone(zoneId, inputId, acceptExt, allowMultiple, onFiles) {
    const zone = document.getElementById(zoneId);
    const input = document.getElementById(inputId);

    zone.addEventListener('click', () => input.click());
    
    input.addEventListener('change', e => {
        if (e.target.files.length > 0) {
            onFiles(Array.from(e.target.files));
        }
    });

    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    
    zone.addEventListener('drop', e => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        
        let files = Array.from(e.dataTransfer.files);
        
        if (acceptExt) {
            files = files.filter(f => f.name.toLowerCase().endsWith(acceptExt));
        }
        
        if (files.length > 0) {
            if (!allowMultiple) files = [files[0]];
            onFiles(files);
        }
    });
}

function setupColorPickers() {
    const pairs = [
        ['col1Input', 'col1Hex', 'swatchP1'],
        ['col2Input', 'col2Hex', 'swatchP2'],
        ['glowInput', 'glowHex', 'swatchGlow']
    ];

    for (const [pickerId, hexId, swatchId] of pairs) {
        const picker = document.getElementById(pickerId);
        const hex = document.getElementById(hexId);
        const swatch = document.getElementById(swatchId);

        picker.addEventListener('input', () => {
            hex.value = picker.value.toUpperCase();
            swatch.style.background = picker.value;
            tryPreview();
        });

        hex.addEventListener('input', () => {
            if (/^#[0-9a-fA-F]{6}$/.test(hex.value)) {
                picker.value = hex.value;
                swatch.style.background = hex.value;
                tryPreview();
            }
        });
    }
}

function setupCollabToggle() {
    document.getElementById('isCollabCheck').addEventListener('change', e => {
        document.getElementById('collabInputs').style.display = e.target.checked ? 'block' : 'none';
    });
}

function setupPreviewGlow() {
    document.getElementById('previewGlow').addEventListener('change', tryPreview);
}

function setupLivePreviewUpdates() {
    ['iconNameInput', 'authorInput'].forEach(id => {
        document.getElementById(id).addEventListener('input', updatePreviewLabels);
    });

    document.getElementById('iconTypeSelect').addEventListener('change', tryPreview);
}

function handleProjectFiles(files) {
    if (!files || files.length === 0) return;
    uploadedProjectFiles = Array.from(files);
    document.getElementById('projectDropLabel').innerHTML =
        `<span class="drop-icon">✅</span><span><strong>${uploadedProjectFiles.length} file(s)</strong> attached</span>`;
}

document.getElementById('hasProjectFilesCheck').addEventListener('change', e => {
    const container = document.getElementById('projectDropZoneContainer');
    if (e.target.checked) {
        container.style.opacity = '1';
        container.style.pointerEvents = 'auto';
    } else {
        container.style.opacity = '0.5';
        container.style.pointerEvents = 'none';
        uploadedProjectFiles = [];
        document.getElementById('projectDropLabel').innerHTML = `<span>Drop your project files here, or click to browse</span>`;
        projInput.value = ''; 
    }
});

async function tryPreview() {
    if (!uploadedPng || !uploadedPlist) return;

    const canvas = document.getElementById('previewCanvas');
    const placeholder = document.getElementById('previewPlaceholder');

    const iconType = document.getElementById('iconTypeSelect').value || 'Cube';
    const format = document.getElementById('formatSelect').value || 'vanilla';

    const meta = buildMetaFromForm();
    const glow = document.getElementById('previewGlow').checked;

    placeholder.style.display = 'none';
    canvas.style.display = 'block';

    if (!previewRenderer) {
        previewRenderer = new GdIconRenderer(canvas, 240);
    }

    try {
        await previewRenderer.renderIcon(uploadedPng, uploadedPlist, meta, {
            glow,
            col1: document.getElementById('col1Input').value,
            col2: document.getElementById('col2Input').value,
            glowCol: document.getElementById('glowInput').value
        });
    } catch (err) {
        console.warn('Preview render error:', err);
        placeholder.style.display = 'flex';
        placeholder.textContent = 'Preview failed — check your files';
        canvas.style.display = 'none';
    }

    document.getElementById('previewLabelArea').style.display = 'block';
    updatePreviewLabels();
}

function updatePreviewLabels() {
    const name = document.getElementById('iconNameInput').value || '—';
    const author = document.getElementById('authorInput').value || '—';
    document.getElementById('previewIconName').textContent = name;
    document.getElementById('previewIconAuthor').textContent = 'by ' + author;
}

async function buildMetaFromForm() {
    const isCollab = document.getElementById('isCollabCheck').checked;
    const collabRaw = document.getElementById('collabWith').value;
    const collabWith = isCollab
        ? collabRaw.split('\n').map(s => s.trim()).filter(Boolean)
        : [];

    return {
        iconName: document.getElementById('iconNameInput').value.trim(),
        iconType: document.getElementById('iconTypeSelect').value,
        author: document.getElementById('authorInput').value.trim(),
        isCollab,
        collabWith,
        description: document.getElementById('descInput').value.trim(),
        format: document.getElementById('formatSelect').value,
        creationDate: new Date().toISOString(),
        uuid: await generateFingerprintv2(),
        legacyUuid: generateLegacyUUID(),
        hasProjectFiles: document.getElementById('hasProjectFilesCheck').checked && uploadedProjectFiles.length > 0,
        colors: [{
            p1: document.getElementById('col1Input').value,
            p2: document.getElementById('col2Input').value,
            glow: document.getElementById('glowInput').value
        }]
    };
}

function validate(meta) {
    const errors = [];
    if (!uploadedPng) errors.push('PNG spritesheet is required.');
    if (!uploadedPlist) errors.push('PLIST file is required.');
    if (!meta.iconName) errors.push('Icon name is required.');
    if (!meta.iconType) errors.push('Icon type is required.');
    if (!meta.author) errors.push('Author name is required.');
    if (!meta.format) errors.push('Format is required.');
    return errors;
}

function generateLegacyUUID() {
    const str = `${Intl.DateTimeFormat().resolvedOptions().timeZone}|${navigator.language}|${navigator.userAgent}`;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = Math.imul(31, hash) + str.charCodeAt(i) | 0;
    }
    return Math.abs(hash).toString(16) + str.length.toString(16);
}

async function generateFingerprintv2() {
    const parts = [];
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        ctx.textBaseline = 'top';
        ctx.font = "14px 'Arial'";
        ctx.fillStyle = '#f60'; ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = '#069'; ctx.fillText('GalleryFP', 2, 15);
        parts.push(canvas.toDataURL());
    } catch { parts.push('no-canvas'); }
    try {
        const gl = document.createElement('canvas').getContext('webgl');
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        parts.push(dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : 'no-debug-ext');
        parts.push(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'no-debug-ext');
    } catch { parts.push('no-webgl'); }
    parts.push(navigator.hardwareConcurrency || 0);
    parts.push(navigator.deviceMemory || 0);
    parts.push(`${screen.width}x${screen.height}x${screen.colorDepth}`);
    parts.push(new Date().getTimezoneOffset());
    parts.push(navigator.languages ? navigator.languages.join(',') : navigator.language);

    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts.join('|')));
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function registerFingerprint(uuid) {
    if (!API_BASE) return;
    fetch(`${API_BASE}/api/register-fingerprint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({ uuid })
    }).catch(() => {});
}

async function generateGdicon() {
    const meta = await buildMetaFromForm();
    const errors = validate(meta);

    const errBox = document.getElementById('validationErrors');
    if (errors.length) {
        errBox.style.display = 'block';
        errBox.innerHTML = errors.map(e => `<p class="error-item">⚠ ${escapeHtml(e)}</p>`).join('');
        return;
    }
    errBox.style.display = 'none';

    if (!hasViewedGuidelines) {
        hasViewedGuidelines = true;
        document.getElementById('guidelinesPopup').classList.add('active');
        return;
    }
    
    const btn = document.getElementById('generateBtn');
    btn.disabled = true;
    btn.textContent = 'Generating...';

    try {
        const zip = new JSZip();
        const baseName = uploadedPng.name.replace(/-uhd\.png$/, '').replace(/\.png$/, '');

        zip.file(uploadedPng.name, uploadedPng);
        zip.file(uploadedPlist.name, uploadedPlist);
        zip.file('icon.json', JSON.stringify(meta, null, 2));

        const canvas = document.getElementById('previewCanvas');
        if (canvas && canvas.style.display !== 'none') {
            const previewBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            zip.file('preview.png', previewBlob);
        }

        if (meta.hasProjectFiles && uploadedProjectFiles.length > 0) {
            const projZip = new JSZip();
            uploadedProjectFiles.forEach(f => projZip.file(f.name, f));
            const projBlob = await projZip.generateAsync({ type: 'blob' });
            zip.file('projectFiles.zip', projBlob);
        }

        const blob = await zip.generateAsync({ type: 'blob' });
        const filename = sanitizeFilename(meta.iconName) + '.gdicon';

        registerFingerprint(meta.uuid);

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        btn.textContent = '✓ Downloaded!';
        setTimeout(() => {
            btn.disabled = false;
            btn.textContent = 'Generate .gdicon';
        }, 2500);

    } catch (err) {
        console.error(err);
        btn.disabled = false;
        btn.textContent = 'Generate .gdicon';
        errBox.style.display = 'block';
        errBox.innerHTML = `<p class="error-item">⚠ Generation failed: ${escapeHtml(err.message)}</p>`;
    }
}

function sanitizeFilename(name) {
    return name.replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_').slice(0, 64) || 'icon';
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}