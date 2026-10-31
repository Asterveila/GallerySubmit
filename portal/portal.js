fetch('../assets/iconkit-data.json').then(r => r.json()).then(loadRobotAnimations).catch(() => {
    console.warn('assets/iconkit-data.json not found');
});

let currentIconPayload = null;
let portalRenderer = null;
let API_BASE = "";

const isOnLockdown = false;
const lockdownMessage = "Sorry! The Gallery is currently not accepting icon submissions. \n\nDue to the release of Geometry Dash Update 2.209, Geode, the Gallery mod as well as More Icons & Texture loader are not available for a huge chunk of the playerbase. \nAs such, we won't be accepting icon submissions for now, until Geode and all the relevant mods get ported over to 2.209. \n\nThe GALLERY itself is as operational as ever, though, and if you're still playing on 2.2081 via a backup, you can keep downloading your icons like usual!";

document.addEventListener("DOMContentLoaded", async () => {
    try {
        const res = await fetch("https://iconsgallery.pages.dev/assets/API_BASE.txt");
        if (res.ok) {
            API_BASE = (await res.text()).trim();
        } else {
            console.warn("Failed to load API_BASE.txt");
        }
    } catch (err) {
        console.error("Error fetching API_BASE.txt:", err);
    }
});

document.addEventListener('DOMContentLoaded', () => {
    if (isOnLockdown) {
        document.getElementById('guidelinesPopup').classList.remove('active');
        return;
    }

    document.getElementById('guidelinesContent').innerHTML = parseMarkdown(guidelinesText);

    document.getElementById('btnCloseGuidelines').addEventListener('click', () => {
        document.getElementById('guidelinesPopup').classList.remove('active');
    });
});

document.addEventListener('DOMContentLoaded', () => {
    if (isOnLockdown) {
        applyLockdown();
        return;
    }

    setupUploadZone();

    document.getElementById('btnFinalSubmit').addEventListener('click', submitToServer);
    document.getElementById('btnCloseFeedback').addEventListener('click', () => {
        document.getElementById('feedbackPopup').classList.remove('active');
    });

    document.getElementById('btnChangeIcon').addEventListener('click', () => {
        document.getElementById('previewSection').style.display = 'none';
        document.getElementById('gdiconDropZone').style.display = 'block';
        document.getElementById('gdiconDropLabel').innerHTML = `<span class="font-pusab" style="font-size: 1.2rem; -webkit-text-stroke: 1px black;">Upload .gdicon file</span>`;
        currentIconPayload = null;
    });
});

function applyLockdown() {
    const box = document.querySelector('.portal-box');
    box.innerHTML = `
        <h2 class="popup-title font-golden" style="margin-top: -10px;">Lockdown!</h2>
        <p class="font-pusab" style="font-size: 1.2rem; white-space: pre-line; -webkit-text-stroke: 4px black; paint-order: stroke fill; filter: drop-shadow(4px 3.5px 0px rgba(0, 0, 0, 0.3));">${escapeHtml(lockdownMessage)}</p>
    `;
}

function setupUploadZone() {
    const zone = document.getElementById('gdiconDropZone');
    const input = document.getElementById('gdiconUpload');

    zone.addEventListener('click', () => input.click());
    
    input.addEventListener('change', e => {
        if (e.target.files.length > 0) processGdicon(e.target.files[0]);
    });

    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', e => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        const file = Array.from(e.dataTransfer.files).find(f => f.name.endsWith('.gdicon'));
        if (file) processGdicon(file);
    });
}

async function processGdicon(file) {
    document.getElementById('gdiconDropLabel').innerHTML = `<span class="font-pusab">Loading ${escapeHtml(file.name)}...</span>`;
    
    try {
        const zip = await JSZip.loadAsync(file);
        
        const jsonFile = zip.file(/^icon\.json$/i)[0];
        if (!jsonFile) throw new Error('Missing icon.json');
        const meta = JSON.parse(await jsonFile.async('string'));

        // BAN CHECK
        const isBanned = await checkBanStatus(meta.uuid);
        if (isBanned) {
            showFeedback("Uh oh!", `You have been banned from submitting icons.\nReason: ${isBanned}`, true);
            document.getElementById('gdiconDropLabel').innerHTML = `<span class="font-pusab">Upload Blocked</span>`;
            return;
        }

        const pngEntry = zip.file(/\.png$/i)[0];
        const plistEntry = zip.file(/\.plist$/i)[0];
        if (!pngEntry || !plistEntry) throw new Error('Missing PNG or PLIST');

        const pngBlob = new File([await pngEntry.async('blob')], pngEntry.name, { type: 'image/png' });
        const plistBlob = new File([await plistEntry.async('blob')], plistEntry.name, { type: 'text/xml' });

        // store
        currentIconPayload = { file, meta };

        document.getElementById('gdiconDropZone').style.display = 'none';
        document.getElementById('previewSection').style.display = 'flex';
        updateLabels(meta);
        
        // renderererererer
        if (!portalRenderer) portalRenderer = new GdIconRenderer(document.getElementById('portalCanvas'), 200);
        await portalRenderer.renderIcon(pngBlob, plistBlob, meta, { glow: true });

    } catch (err) {
        showFeedback("Failed...", "Could not read .gdicon file: " + err.message);
        document.getElementById('gdiconDropLabel').innerHTML = `<span class="font-pusab">Upload .gdicon file</span>`;
    }
}

async function checkBanStatus(uuid) {
    if (!uuid) return null;
    try {
        const res = await fetch(`${API_BASE}/api/banned-users`, {
            headers: { 'ngrok-skip-browser-warning': 'true' }
        });
        if (!res.ok) return null;
        const banList = await res.json();
        return banList[uuid] || null;
    } catch (e) {
        console.warn("Could not check ban list", e);
        return null;
    }
}

function updateLabels(meta) {
    document.getElementById('p-name').textContent = meta.iconName;
    
    let authorStr = escapeHtml(meta.author);
    if (meta.isCollab && meta.collabWith) authorStr += ` & ${escapeHtml(meta.collabWith.join(', '))}`;
    document.getElementById('p-author').innerHTML = `by <span class="font-golden">${authorStr}</span>`;
    
    document.getElementById('p-desc').textContent = meta.description || 'No description';
    
    const typeEl = document.getElementById('p-type');
    typeEl.textContent = meta.iconType;
    typeEl.className = `tag tag-${meta.iconType.toLowerCase()}`;
    
    const formatEl = document.getElementById('p-format');
    formatEl.textContent = meta.format;
    formatEl.className = `tag tag-${meta.format.toLowerCase()}`;

    const c = meta.colors[0];
    document.getElementById('pc-1').style.background = c.p1;
    document.getElementById('pc-2').style.background = c.p2;
    document.getElementById('pc-g').style.background = c.glow;
}

async function submitToServer() {
    if (isOnLockdown || !currentIconPayload) return;

    const btn = document.getElementById('btnFinalSubmit');
    const spinner = document.getElementById('loadingSpinner');

    btn.style.display = 'none';
    spinner.style.display = 'block';

    try {
        const formData = new FormData();
        formData.append("iconData", currentIconPayload.file);
        
        const response = await fetch(`${API_BASE}/api/submit`, { 
            method: "POST", 
            body: formData 
        });

        if (!response.ok) throw new Error(await response.text());

        showFeedback("Success!", "Your icon has been added to the queue for review! \n\nPlease be patient for your icon to be reviewed. You won't see your icon on the gallery IMMEDIATELY, as every icon has to be reviewed and accepted by the Gallery Moderation team. \n\nWe recommend you join our discord so you can see which icons were accepted and which were denied!");
        
        document.getElementById('previewSection').style.display = 'none';
        document.getElementById('gdiconDropZone').style.display = 'block';
        document.getElementById('gdiconDropLabel').innerHTML = `<span class="font-pusab">Upload .gdicon file</span>`;
        currentIconPayload = null;

    } catch (err) {
        showFeedback("Failed...", "Server error: " + err.message);
    } finally {
        btn.style.display = 'block';
        spinner.style.display = 'none';
    }
}

function showFeedback(title, message, isBan = false) {
    document.getElementById('fbTitle').textContent = title;
    document.getElementById('fbTitle').style.color = isBan ? '#ff6b6b' : '#ffffff';
    document.getElementById('fbMessage').innerText = message;
    document.getElementById('feedbackPopup').classList.add('active');
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}