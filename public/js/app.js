// API Base URL
const API_URL = 'http://localhost:3000/api';

// App State
let currentTab = 'dashboard';
let projekte = [];
let aufgaben = [];
let zeiteintraege = [];
let currentTimer = null;
let timerInterval = null;

// DOM Elements
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initModals();
    initDashboard();
    initProjekte();
    initAufgaben();
    initZeiterfassung();
    initAuswertungen();
    checkActiveTimer();
});

// Tab Navigation
function initTabs() {
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            switchTab(tab);
        });
    });
}

function switchTab(tab) {
    currentTab = tab;
    tabButtons.forEach(btn => btn.classList.remove('active'));
    tabContents.forEach(content => content.classList.remove('active'));

    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
    document.getElementById(tab).classList.add('active');

    // Reload data when switching tabs
    if (tab === 'dashboard') loadDashboard();
    if (tab === 'projekte') loadProjekte();
    if (tab === 'aufgaben') loadAufgaben();
    if (tab === 'zeiterfassung') loadZeiterfassung();
    if (tab === 'auswertungen') loadAuswertungen();
}

// Modal Management
function initModals() {
    const modals = document.querySelectorAll('.modal');
    const closeButtons = document.querySelectorAll('.close, .close-modal');

    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            modals.forEach(modal => modal.classList.remove('show'));
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.classList.remove('show');
        }
    });
}

function showModal(modalId) {
    document.getElementById(modalId).classList.add('show');
}

function hideModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

// ==================== DASHBOARD ====================

function initDashboard() {
    document.getElementById('start-timer-btn').addEventListener('click', () => {
        showModal('timer-start-modal');
    });

    document.getElementById('stop-timer-btn').addEventListener('click', stopTimer);

    document.getElementById('timer-start-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await startTimer();
    });

    loadDashboard();
}

async function loadDashboard() {
    try {
        const response = await fetch(`${API_URL}/auswertungen/dashboard`);
        const data = await response.json();

        document.getElementById('stat-projekte').textContent = data.aktive_projekte || 0;
        document.getElementById('stat-aufgaben').textContent = data.offene_aufgaben || 0;
        document.getElementById('stat-stunden').textContent = data.stunden_diese_woche || 0;
    } catch (error) {
        console.error('Fehler beim Laden des Dashboards:', error);
    }
}

async function checkActiveTimer() {
    const mitarbeiter = document.getElementById('mitarbeiter-name').value;
    if (!mitarbeiter) return;

    try {
        const response = await fetch(`${API_URL}/zeiterfassung/aktiv/${encodeURIComponent(mitarbeiter)}`);
        const timer = await response.json();

        if (timer && timer.id) {
            currentTimer = timer;
            startTimerDisplay();
        }
    } catch (error) {
        console.error('Fehler beim Prüfen des aktiven Timers:', error);
    }
}

async function startTimer() {
    const mitarbeiter = document.getElementById('mitarbeiter-name').value;
    const projektId = document.getElementById('timer-projekt').value;
    const aufgabeId = document.getElementById('timer-aufgabe').value || null;
    const beschreibung = document.getElementById('timer-beschreibung').value;

    if (!mitarbeiter || !projektId) {
        alert('Bitte füllen Sie alle Pflichtfelder aus');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/zeiterfassung`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                projekt_id: projektId,
                aufgabe_id: aufgabeId,
                mitarbeiter,
                beschreibung,
                start_zeit: new Date().toISOString()
            })
        });

        const data = await response.json();
        currentTimer = {
            id: data.id,
            start_zeit: new Date().toISOString(),
            projekt_id: projektId,
            beschreibung
        };

        hideModal('timer-start-modal');
        document.getElementById('timer-start-form').reset();
        startTimerDisplay();
    } catch (error) {
        console.error('Fehler beim Starten des Timers:', error);
    }
}

function startTimerDisplay() {
    document.getElementById('start-timer-btn').style.display = 'none';
    document.getElementById('stop-timer-btn').style.display = 'block';
    document.querySelector('.timer-status').textContent = currentTimer.beschreibung || 'Timer läuft...';

    if (timerInterval) clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        const start = new Date(currentTimer.start_zeit);
        const now = new Date();
        const diff = now - start;

        const hours = Math.floor(diff / 1000 / 60 / 60);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);

        document.querySelector('.timer-time').textContent =
            `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }, 1000);
}

async function stopTimer() {
    if (!currentTimer) return;

    try {
        await fetch(`${API_URL}/zeiterfassung/${currentTimer.id}/stop`, {
            method: 'PUT'
        });

        if (timerInterval) clearInterval(timerInterval);

        document.getElementById('start-timer-btn').style.display = 'block';
        document.getElementById('stop-timer-btn').style.display = 'none';
        document.querySelector('.timer-time').textContent = '00:00:00';
        document.querySelector('.timer-status').textContent = 'Kein Timer läuft';

        currentTimer = null;
        loadDashboard();
    } catch (error) {
        console.error('Fehler beim Stoppen des Timers:', error);
    }
}

// ==================== PROJEKTE ====================

function initProjekte() {
    document.getElementById('neues-projekt-btn').addEventListener('click', () => {
        document.getElementById('projekt-form').reset();
        document.getElementById('projekt-id').value = '';
        document.getElementById('projekt-modal-title').textContent = 'Neues Projekt';
        showModal('projekt-modal');
    });

    document.getElementById('projekt-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveProjekt();
    });
}

async function loadProjekte() {
    try {
        const response = await fetch(`${API_URL}/projekte`);
        projekte = await response.json();
        renderProjekte();
        updateProjektSelects();
    } catch (error) {
        console.error('Fehler beim Laden der Projekte:', error);
    }
}

function renderProjekte() {
    const container = document.getElementById('projekte-liste');

    if (projekte.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>Keine Projekte vorhanden</h3><p>Erstellen Sie Ihr erstes Projekt</p></div>';
        return;
    }

    container.innerHTML = projekte.map(projekt => `
        <div class="liste-item">
            <div class="liste-item-header">
                <div>
                    <div class="liste-item-title">${projekt.name}</div>
                    ${projekt.kunde ? `<div style="color: #666; margin-top: 5px;">Kunde: ${projekt.kunde}</div>` : ''}
                    ${projekt.beschreibung ? `<div style="color: #999; margin-top: 5px; font-size: 0.9rem;">${projekt.beschreibung}</div>` : ''}
                </div>
                <div class="liste-item-actions">
                    <span class="badge badge-${projekt.status}">${projekt.status}</span>
                    <button class="btn btn-small btn-primary" onclick="editProjekt(${projekt.id})">Bearbeiten</button>
                    <button class="btn btn-small btn-danger" onclick="deleteProjekt(${projekt.id})">Löschen</button>
                </div>
            </div>
        </div>
    `).join('');
}

async function saveProjekt() {
    const id = document.getElementById('projekt-id').value;
    const data = {
        name: document.getElementById('projekt-name').value,
        kunde: document.getElementById('projekt-kunde').value,
        beschreibung: document.getElementById('projekt-beschreibung').value,
        status: document.getElementById('projekt-status').value
    };

    try {
        const url = id ? `${API_URL}/projekte/${id}` : `${API_URL}/projekte`;
        const method = id ? 'PUT' : 'POST';

        await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        hideModal('projekt-modal');
        loadProjekte();
        loadDashboard();
    } catch (error) {
        console.error('Fehler beim Speichern des Projekts:', error);
    }
}

function editProjekt(id) {
    const projekt = projekte.find(p => p.id === id);
    if (!projekt) return;

    document.getElementById('projekt-id').value = projekt.id;
    document.getElementById('projekt-name').value = projekt.name;
    document.getElementById('projekt-kunde').value = projekt.kunde || '';
    document.getElementById('projekt-beschreibung').value = projekt.beschreibung || '';
    document.getElementById('projekt-status').value = projekt.status;
    document.getElementById('projekt-modal-title').textContent = 'Projekt bearbeiten';
    showModal('projekt-modal');
}

async function deleteProjekt(id) {
    if (!confirm('Möchten Sie dieses Projekt wirklich löschen?')) return;

    try {
        await fetch(`${API_URL}/projekte/${id}`, { method: 'DELETE' });
        loadProjekte();
        loadDashboard();
    } catch (error) {
        console.error('Fehler beim Löschen des Projekts:', error);
    }
}

function updateProjektSelects() {
    const selects = [
        'aufgabe-projekt',
        'aufgaben-projekt-filter',
        'zeit-projekt',
        'zeit-projekt-filter',
        'timer-projekt'
    ];

    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;

        const currentValue = select.value;
        const isFilter = selectId.includes('filter');

        select.innerHTML = isFilter ? '<option value="">Alle Projekte</option>' : '<option value="">Projekt wählen...</option>';

        projekte.forEach(projekt => {
            select.innerHTML += `<option value="${projekt.id}">${projekt.name}${projekt.kunde ? ' - ' + projekt.kunde : ''}</option>`;
        });

        if (currentValue) select.value = currentValue;
    });

    // Update aufgaben selects when projekt changes
    ['timer-projekt', 'zeit-projekt'].forEach(projektSelectId => {
        const projektSelect = document.getElementById(projektSelectId);
        if (!projektSelect) return;

        projektSelect.addEventListener('change', () => {
            const aufgabeSelectId = projektSelectId.replace('projekt', 'aufgabe');
            updateAufgabeSelect(aufgabeSelectId, projektSelect.value);
        });
    });
}

async function updateAufgabeSelect(selectId, projektId) {
    const select = document.getElementById(selectId);
    if (!select) return;

    try {
        const response = await fetch(`${API_URL}/aufgaben${projektId ? '?projekt_id=' + projektId : ''}`);
        const aufgabenList = await response.json();

        select.innerHTML = '<option value="">Keine spezifische Aufgabe</option>';
        aufgabenList.forEach(aufgabe => {
            select.innerHTML += `<option value="${aufgabe.id}">${aufgabe.titel}</option>`;
        });
    } catch (error) {
        console.error('Fehler beim Laden der Aufgaben:', error);
    }
}

// ==================== AUFGABEN ====================

function initAufgaben() {
    document.getElementById('neue-aufgabe-btn').addEventListener('click', () => {
        document.getElementById('aufgabe-form').reset();
        document.getElementById('aufgabe-id').value = '';
        document.getElementById('aufgabe-modal-title').textContent = 'Neue Aufgabe';
        showModal('aufgabe-modal');
    });

    document.getElementById('aufgabe-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveAufgabe();
    });

    document.getElementById('aufgaben-projekt-filter').addEventListener('change', loadAufgaben);
    document.getElementById('aufgaben-status-filter').addEventListener('change', loadAufgaben);
}

async function loadAufgaben() {
    const projektFilter = document.getElementById('aufgaben-projekt-filter').value;
    const statusFilter = document.getElementById('aufgaben-status-filter').value;

    let url = `${API_URL}/aufgaben?`;
    if (projektFilter) url += `projekt_id=${projektFilter}&`;
    if (statusFilter) url += `status=${statusFilter}`;

    try {
        const response = await fetch(url);
        aufgaben = await response.json();
        renderAufgaben();
    } catch (error) {
        console.error('Fehler beim Laden der Aufgaben:', error);
    }
}

function renderAufgaben() {
    const container = document.getElementById('aufgaben-liste');

    if (aufgaben.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>Keine Aufgaben vorhanden</h3><p>Erstellen Sie Ihre erste Aufgabe</p></div>';
        return;
    }

    container.innerHTML = aufgaben.map(aufgabe => `
        <div class="liste-item prioritaet-${aufgabe.prioritaet}">
            <div class="liste-item-header">
                <div>
                    <div class="liste-item-title">${aufgabe.titel}</div>
                    ${aufgabe.beschreibung ? `<div style="color: #999; margin-top: 5px;">${aufgabe.beschreibung}</div>` : ''}
                    <div class="liste-item-meta">
                        <span>📁 ${aufgabe.projekt_name || 'Kein Projekt'}</span>
                        ${aufgabe.zugewiesen_an ? `<span>👤 ${aufgabe.zugewiesen_an}</span>` : ''}
                        ${aufgabe.faellig_am ? `<span>📅 ${formatDate(aufgabe.faellig_am)}</span>` : ''}
                    </div>
                </div>
                <div class="liste-item-actions">
                    <span class="badge badge-${aufgabe.prioritaet}">${aufgabe.prioritaet}</span>
                    <span class="badge badge-${aufgabe.status}">${aufgabe.status.replace('_', ' ')}</span>
                    <button class="btn btn-small btn-primary" onclick="editAufgabe(${aufgabe.id})">Bearbeiten</button>
                    <button class="btn btn-small btn-danger" onclick="deleteAufgabe(${aufgabe.id})">Löschen</button>
                </div>
            </div>
        </div>
    `).join('');
}

async function saveAufgabe() {
    const id = document.getElementById('aufgabe-id').value;
    const data = {
        projekt_id: document.getElementById('aufgabe-projekt').value,
        titel: document.getElementById('aufgabe-titel').value,
        beschreibung: document.getElementById('aufgabe-beschreibung').value,
        prioritaet: document.getElementById('aufgabe-prioritaet').value,
        status: document.getElementById('aufgabe-status').value,
        zugewiesen_an: document.getElementById('aufgabe-zugewiesen').value,
        faellig_am: document.getElementById('aufgabe-faellig').value
    };

    try {
        const url = id ? `${API_URL}/aufgaben/${id}` : `${API_URL}/aufgaben`;
        const method = id ? 'PUT' : 'POST';

        await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        hideModal('aufgabe-modal');
        loadAufgaben();
        loadDashboard();
    } catch (error) {
        console.error('Fehler beim Speichern der Aufgabe:', error);
    }
}

function editAufgabe(id) {
    const aufgabe = aufgaben.find(a => a.id === id);
    if (!aufgabe) return;

    document.getElementById('aufgabe-id').value = aufgabe.id;
    document.getElementById('aufgabe-projekt').value = aufgabe.projekt_id || '';
    document.getElementById('aufgabe-titel').value = aufgabe.titel;
    document.getElementById('aufgabe-beschreibung').value = aufgabe.beschreibung || '';
    document.getElementById('aufgabe-prioritaet').value = aufgabe.prioritaet;
    document.getElementById('aufgabe-status').value = aufgabe.status;
    document.getElementById('aufgabe-zugewiesen').value = aufgabe.zugewiesen_an || '';
    document.getElementById('aufgabe-faellig').value = aufgabe.faellig_am || '';
    document.getElementById('aufgabe-modal-title').textContent = 'Aufgabe bearbeiten';
    showModal('aufgabe-modal');
}

async function deleteAufgabe(id) {
    if (!confirm('Möchten Sie diese Aufgabe wirklich löschen?')) return;

    try {
        await fetch(`${API_URL}/aufgaben/${id}`, { method: 'DELETE' });
        loadAufgaben();
        loadDashboard();
    } catch (error) {
        console.error('Fehler beim Löschen der Aufgabe:', error);
    }
}

// ==================== ZEITERFASSUNG ====================

function initZeiterfassung() {
    document.getElementById('manueller-eintrag-btn').addEventListener('click', () => {
        document.getElementById('zeit-form').reset();

        // Set default times
        const now = new Date();
        const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        document.getElementById('zeit-start').value = formatDateTimeLocal(oneHourAgo);
        document.getElementById('zeit-ende').value = formatDateTimeLocal(now);

        showModal('zeit-modal');
    });

    document.getElementById('zeit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveZeiteintrag();
    });

    document.getElementById('zeit-filter-btn').addEventListener('click', loadZeiterfassung);
    document.getElementById('zeit-projekt-filter').addEventListener('change', loadZeiterfassung);
}

async function loadZeiterfassung() {
    const projektFilter = document.getElementById('zeit-projekt-filter').value;
    const vonDatum = document.getElementById('zeit-von-datum').value;
    const bisDatum = document.getElementById('zeit-bis-datum').value;

    let url = `${API_URL}/zeiterfassung?`;
    if (projektFilter) url += `projekt_id=${projektFilter}&`;
    if (vonDatum) url += `von_datum=${vonDatum}&`;
    if (bisDatum) url += `bis_datum=${bisDatum}`;

    try {
        const response = await fetch(url);
        zeiteintraege = await response.json();
        renderZeiterfassung();
    } catch (error) {
        console.error('Fehler beim Laden der Zeiterfassung:', error);
    }
}

function renderZeiterfassung() {
    const container = document.getElementById('zeiterfassung-liste');

    if (zeiteintraege.length === 0) {
        container.innerHTML = '<div class="empty-state"><h3>Keine Zeiteinträge vorhanden</h3><p>Starten Sie einen Timer oder erstellen Sie einen manuellen Eintrag</p></div>';
        return;
    }

    container.innerHTML = zeiteintraege.map(eintrag => {
        const dauer = eintrag.dauer_minuten ? formatDauer(eintrag.dauer_minuten) : 'Läuft...';
        return `
            <div class="zeit-entry">
                <div class="zeit-info">
                    <div class="zeit-projekt">${eintrag.projekt_name || 'Unbekanntes Projekt'}</div>
                    ${eintrag.aufgabe_titel ? `<div style="color: #666; font-size: 0.9rem;">Aufgabe: ${eintrag.aufgabe_titel}</div>` : ''}
                    ${eintrag.beschreibung ? `<div style="color: #999; font-size: 0.9rem;">${eintrag.beschreibung}</div>` : ''}
                    <div style="color: #999; font-size: 0.85rem; margin-top: 5px;">
                        ${eintrag.mitarbeiter} • ${formatDateTime(eintrag.start_zeit)}
                        ${eintrag.end_zeit ? ` - ${formatDateTime(eintrag.end_zeit)}` : ''}
                    </div>
                </div>
                <div class="zeit-dauer">${dauer}</div>
                ${eintrag.end_zeit ? `<button class="btn btn-small btn-danger" onclick="deleteZeiteintrag(${eintrag.id})">Löschen</button>` : ''}
            </div>
        `;
    }).join('');
}

async function saveZeiteintrag() {
    const mitarbeiter = document.getElementById('mitarbeiter-name').value;
    const data = {
        projekt_id: document.getElementById('zeit-projekt').value,
        aufgabe_id: document.getElementById('zeit-aufgabe').value || null,
        mitarbeiter,
        beschreibung: document.getElementById('zeit-beschreibung').value,
        start_zeit: document.getElementById('zeit-start').value,
        end_zeit: document.getElementById('zeit-ende').value
    };

    if (!mitarbeiter || !data.projekt_id || !data.start_zeit || !data.end_zeit) {
        alert('Bitte füllen Sie alle Pflichtfelder aus');
        return;
    }

    try {
        await fetch(`${API_URL}/zeiterfassung/manuell`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        hideModal('zeit-modal');
        loadZeiterfassung();
        loadDashboard();
    } catch (error) {
        console.error('Fehler beim Speichern des Zeiteintrags:', error);
    }
}

async function deleteZeiteintrag(id) {
    if (!confirm('Möchten Sie diesen Zeiteintrag wirklich löschen?')) return;

    try {
        await fetch(`${API_URL}/zeiterfassung/${id}`, { method: 'DELETE' });
        loadZeiterfassung();
        loadDashboard();
    } catch (error) {
        console.error('Fehler beim Löschen des Zeiteintrags:', error);
    }
}

// ==================== AUSWERTUNGEN ====================

function initAuswertungen() {
    document.getElementById('report-laden-btn').addEventListener('click', loadAuswertungen);

    // Set default dates (last 30 days)
    const heute = new Date();
    const vor30Tagen = new Date(heute.getTime() - 30 * 24 * 60 * 60 * 1000);
    document.getElementById('report-von-datum').value = formatDate(vor30Tagen.toISOString());
    document.getElementById('report-bis-datum').value = formatDate(heute.toISOString());
}

async function loadAuswertungen() {
    const vonDatum = document.getElementById('report-von-datum').value;
    const bisDatum = document.getElementById('report-bis-datum').value;

    await Promise.all([
        loadZeitProProjekt(vonDatum, bisDatum),
        loadZeitProMitarbeiter(vonDatum, bisDatum),
        loadAufgabenStatus(),
        loadProduktivitaet()
    ]);
}

async function loadZeitProProjekt(vonDatum, bisDatum) {
    try {
        let url = `${API_URL}/auswertungen/zeit-pro-projekt?`;
        if (vonDatum) url += `von_datum=${vonDatum}&`;
        if (bisDatum) url += `bis_datum=${bisDatum}`;

        const response = await fetch(url);
        const data = await response.json();

        const container = document.getElementById('zeit-pro-projekt');
        if (data.length === 0) {
            container.innerHTML = '<p style="color: #999;">Keine Daten verfügbar</p>';
            return;
        }

        container.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Projekt</th>
                        <th>Kunde</th>
                        <th>Einträge</th>
                        <th>Stunden</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(item => `
                        <tr>
                            <td>${item.name}</td>
                            <td>${item.kunde || '-'}</td>
                            <td>${item.anzahl_eintraege || 0}</td>
                            <td><strong>${item.gesamt_stunden || 0} h</strong></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        console.error('Fehler beim Laden der Projekt-Auswertung:', error);
    }
}

async function loadZeitProMitarbeiter(vonDatum, bisDatum) {
    try {
        let url = `${API_URL}/auswertungen/zeit-pro-mitarbeiter?`;
        if (vonDatum) url += `von_datum=${vonDatum}&`;
        if (bisDatum) url += `bis_datum=${bisDatum}`;

        const response = await fetch(url);
        const data = await response.json();

        const container = document.getElementById('zeit-pro-mitarbeiter');
        if (data.length === 0) {
            container.innerHTML = '<p style="color: #999;">Keine Daten verfügbar</p>';
            return;
        }

        container.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Mitarbeiter</th>
                        <th>Einträge</th>
                        <th>Stunden</th>
                    </tr>
                </thead>
                <tbody>
                    ${data.map(item => `
                        <tr>
                            <td>${item.mitarbeiter}</td>
                            <td>${item.anzahl_eintraege || 0}</td>
                            <td><strong>${item.gesamt_stunden || 0} h</strong></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        console.error('Fehler beim Laden der Mitarbeiter-Auswertung:', error);
    }
}

async function loadAufgabenStatus() {
    try {
        const response = await fetch(`${API_URL}/auswertungen/aufgaben-status`);
        const data = await response.json();

        const container = document.getElementById('aufgaben-status-chart');
        if (data.length === 0) {
            container.innerHTML = '<p style="color: #999;">Keine Daten verfügbar</p>';
            return;
        }

        const total = data.reduce((sum, item) => sum + item.anzahl, 0);

        container.innerHTML = data.map(item => {
            const width = (item.anzahl / total * 100);
            return `
                <div class="chart-bar">
                    <div class="chart-label">${item.status.replace('_', ' ')}</div>
                    <div class="chart-bar-fill" style="width: ${width}%">
                        ${item.anzahl} (${item.prozent}%)
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Fehler beim Laden der Aufgaben-Status:', error);
    }
}

async function loadProduktivitaet() {
    const mitarbeiter = document.getElementById('mitarbeiter-name').value;

    try {
        let url = `${API_URL}/auswertungen/produktivitaet`;
        if (mitarbeiter) url += `?mitarbeiter=${encodeURIComponent(mitarbeiter)}`;

        const response = await fetch(url);
        const data = await response.json();

        const container = document.getElementById('produktivitaet-chart');
        if (data.length === 0) {
            container.innerHTML = '<p style="color: #999;">Keine Daten verfügbar</p>';
            return;
        }

        const maxStunden = Math.max(...data.map(d => d.stunden));

        container.innerHTML = data.slice(0, 14).reverse().map(item => {
            const width = (item.stunden / maxStunden * 100);
            return `
                <div class="chart-bar">
                    <div class="chart-label">${formatDate(item.datum)}</div>
                    <div class="chart-bar-fill" style="width: ${width}%">
                        ${item.stunden} h
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Fehler beim Laden der Produktivität:', error);
    }
}

// ==================== HELPER FUNCTIONS ====================

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('de-DE');
}

function formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatDateTimeLocal(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatDauer(minuten) {
    const stunden = Math.floor(minuten / 60);
    const min = minuten % 60;
    return `${stunden}h ${min}m`;
}
