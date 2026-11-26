const API_URL = '/api';

const iconos = {
    dashboard: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/>',
    plane: '<path d="M12 2.5c-.7 0-1.3.6-1.3 1.3v6.1L3 14.1v2l7.7-1.8v4.2l-2.1 1.4v1.5l3.4-1 3.4 1v-1.5l-2.1-1.4v-4.2l7.7 1.8v-2l-7.7-4.2V3.8c0-.7-.6-1.3-1.3-1.3z"/><path d="M7.5 18h9"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h3"/>',
    luggage: '<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2M8 11v6M12 11v6M16 11v6M8 21v1M16 21v1"/>',
    boarding: '<path d="M5 21V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17"/><path d="M2 21h20M12 12h6m-3-3 3 3-3 3"/>',
    radar: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4M7.1 7.1a7 7 0 0 0 9.8 9.8"/>',
    refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>'
};

function iconSvg(name) {
    const avion = name === 'plane';
    return `<svg class="ui-icon${avion ? ' ui-icon-plane' : ''}" viewBox="0 0 24 24" fill="${avion ? 'currentColor' : 'none'}" stroke="${avion ? 'none' : 'currentColor'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${iconos[name]}</svg>`;
}

const estadosVuelo = [
    ['programado', 'Programado'],
    ['abordando', 'Abordando'],
    ['en_vuelo', 'En vuelo'],
    ['aterrizado', 'Aterrizado'],
    ['cancelado', 'Cancelado']
];

const configuraciones = {
    vuelos: {
        titulo: 'Vuelos',
        descripcion: 'Programa, consulta y administra las operaciones de vuelo.',
        endpoint: '/vuelos',
        id: 'id_vuelo',
        fields: [
            { name: 'codigo_vuelo', label: 'Código del vuelo', type: 'text', required: true, placeholder: 'Ej. AM1002' },
            { name: 'id_avion', label: 'Aeronave', type: 'select', required: true, source: 'aviones' },
            { name: 'aeropuerto_origen', label: 'Aeropuerto de origen', type: 'select', required: true, source: 'aeropuertos' },
            { name: 'aeropuerto_destino', label: 'Aeropuerto de destino', type: 'select', required: true, source: 'aeropuertos' },
            { name: 'salida_programada', label: 'Salida programada', type: 'datetime-local', required: true },
            { name: 'llegada_programada', label: 'Llegada programada', type: 'datetime-local', required: true }
        ],
        columns: [
            { label: 'CÓDIGO', value: row => row.codigo_vuelo },
            { label: 'AERONAVE', value: row => [row.matricula, row.fabricante, row.modelo].filter(Boolean).join(' · ') },
            { label: 'ORIGEN', value: row => airportName(row, 'origen') },
            { label: 'DESTINO', value: row => airportName(row, 'destino') },
            { label: 'SALIDA', value: row => formatDate(row.salida_programada) },
            { label: 'LLEGADA', value: row => formatDate(row.llegada_programada) },
            { label: 'ESTADO', value: row => statusBadge(row.estado) }
        ],
        status: { endpoint: true, values: estadosVuelo }
    },
    pasajeros: {
        titulo: 'Pasajeros',
        descripcion: 'Mantén actualizados los datos de contacto y documentación.',
        endpoint: '/pasajeros',
        id: 'id_pasajero',
        fields: [
            { name: 'nombres', label: 'Nombre(s)', type: 'text', required: true },
            { name: 'apellidos', label: 'Apellidos', type: 'text', required: true },
            { name: 'documento', label: 'Documento de identidad', type: 'text', required: true },
            { name: 'email', label: 'Correo electrónico', type: 'email' },
            { name: 'telefono', label: 'Teléfono', type: 'tel' },
            { name: 'fecha_nacimiento', label: 'Fecha de nacimiento', type: 'date' }
        ],
        columns: [
            { label: 'PASAJERO', value: row => `${row.nombres || ''} ${row.apellidos || ''}`.trim() },
            { label: 'DOCUMENTO', value: row => row.documento },
            { label: 'CORREO', value: row => row.email },
            { label: 'TELÉFONO', value: row => row.telefono },
            { label: 'NACIMIENTO', value: row => formatDate(row.fecha_nacimiento, false) }
        ]
    },
    reservaciones: {
        titulo: 'Reservaciones',
        descripcion: 'Administra reservas de pasajeros y sus vuelos asociados.',
        endpoint: '/reservaciones',
        id: 'id_reservacion',
        fields: [
            { name: 'codigo_reservacion', label: 'Código de reservación', type: 'text', required: true, placeholder: 'Ej. RES-2026-001' },
            { name: 'id_pasajero', label: 'Pasajero', type: 'select', required: true, source: 'pasajeros' },
            { name: 'id_vuelo', label: 'Vuelo', type: 'select', required: true, source: 'vuelos' },
            { name: 'estado', label: 'Estado', type: 'select', required: true, default: 'pendiente', choices: [
                ['pendiente', 'Pendiente'], ['confirmada', 'Confirmada'], ['cancelada', 'Cancelada']
            ] },
            { name: 'total', label: 'Total', type: 'number', required: true, min: '0', step: '0.01', placeholder: '0.00' }
        ],
        columns: [
            { label: 'CÓDIGO', value: row => row.codigo_reservacion },
            { label: 'PASAJERO', value: row => row.pasajero },
            { label: 'VUELO', value: row => row.codigo_vuelo },
            { label: 'FECHA', value: row => formatDate(row.fecha_reservacion) },
            { label: 'ESTADO', value: row => statusBadge(row.estado) },
            { label: 'TOTAL', value: row => formatMoney(row.total) }
        ]
    },
    equipajes: {
        titulo: 'Equipajes',
        descripcion: 'Registra equipajes y da seguimiento a su recorrido.',
        endpoint: '/equipajes',
        id: 'id_equipaje',
        fields: [
            { name: 'id_boleto', label: 'Boleto', type: 'select', required: true, source: 'boletos' },
            { name: 'codigo_etiqueta', label: 'Código de etiqueta', type: 'text', required: true, placeholder: 'Ej. BAG-001' },
            { name: 'peso_kg', label: 'Peso (kg)', type: 'number', required: true, min: '0.01', max: '9999.99', step: '0.01' },
            { name: 'estado', label: 'Estado', type: 'select', required: true, default: 'registrado', choices: [
                ['registrado', 'Registrado'], ['documentado', 'Documentado'], ['en_transito', 'En tránsito'],
                ['cargado', 'Cargado'], ['entregado', 'Entregado'], ['incidencia', 'Incidencia']
            ] }
        ],
        columns: [
            { label: 'ETIQUETA', value: row => row.codigo_etiqueta },
            { label: 'PASAJERO', value: row => row.pasajero },
            { label: 'VUELO', value: row => row.codigo_vuelo },
            { label: 'ASIENTO', value: row => row.asiento },
            { label: 'PESO', value: row => row.peso_kg == null ? '' : `${row.peso_kg} kg` },
            { label: 'ESTADO', value: row => statusBadge(row.estado) }
        ]
    },
    abordajes: {
        titulo: 'Abordajes',
        descripcion: 'Controla el acceso de pasajeros a cada vuelo.',
        endpoint: '/abordajes',
        id: 'id_abordaje',
        fields: [
            { name: 'id_boleto', label: 'Boleto emitido', type: 'select', required: true, source: 'boletos_emitidos' },
            { name: 'id_vuelo', label: 'Vuelo', type: 'select', required: true, source: 'vuelos' },
            { name: 'puerta', label: 'Puerta', type: 'text', maxLength: 10, placeholder: 'Ej. A12' },
            { name: 'fecha_hora', label: 'Fecha y hora', type: 'datetime-local' },
            { name: 'estado', label: 'Estado', type: 'select', required: true, default: 'pendiente', choices: [
                ['pendiente', 'Pendiente'], ['abordado', 'Abordado'], ['no_presentado', 'No presentado']
            ] }
        ],
        columns: [
            { label: 'PASAJERO', value: row => `${row.nombres || ''} ${row.apellidos || ''}`.trim() },
            { label: 'VUELO', value: row => row.codigo_vuelo },
            { label: 'BOLETO', value: row => row.id_boleto },
            { label: 'ASIENTO', value: row => row.asiento },
            { label: 'PUERTA', value: row => row.puerta },
            { label: 'FECHA Y HORA', value: row => formatDate(row.fecha_hora) },
            { label: 'ESTADO', value: row => statusBadge(row.estado) }
        ]
    }
};

const cacheModulos = {};
const opcionesCache = {};
let consultaAviacionEnCurso = false;
let guardadoAviacionEnCurso = false;

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-icon]').forEach(element => {
        element.innerHTML = iconSvg(element.dataset.icon);
    });
    mostrarFecha();
    crearSecciones();
    cargarDashboard();
    cargarAviacion();
    document.getElementById('refresh-aviation')
        .addEventListener('click', cargarAviacion);
    document.addEventListener('click', manejarAcciones);
    document.addEventListener('submit', manejarEnvio);
    document.addEventListener('input', manejarBusqueda);
    window.addEventListener('hashchange', mostrarVista);
    mostrarVista();

    window.setInterval(() => {
        const vista = window.location.hash.slice(1) || 'dashboard';
        if (document.visibilityState === 'visible' &&
            (vista === 'dashboard' || vista === 'aviacion')) {
            cargarAviacion();
        }
    }, 60000);
});

async function consultarAPI(endpoint, opciones = {}) {
    const respuesta = await fetch(`${API_URL}${endpoint}`, {
        ...opciones,
        headers: {
            ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
            ...opciones.headers
        }
    });
    const texto = await respuesta.text();
    let datos = {};

    if (texto) {
        try {
            datos = JSON.parse(texto);
        } catch {
            throw new Error('El servidor devolvió una respuesta no válida.');
        }
    }

    if (!respuesta.ok) {
        throw new Error(datos.mensaje || datos.error || `Error HTTP ${respuesta.status}`);
    }

    return datos;
}

function extraerLista(datos, propiedades = []) {
    if (Array.isArray(datos)) return datos;
    if (Array.isArray(datos?.datos)) return datos.datos;
    for (const propiedad of propiedades) {
        if (Array.isArray(datos?.[propiedad])) return datos[propiedad];
    }
    return [];
}

function escaparHTML(valor) {
    return String(valor ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function mostrarFecha() {
    document.getElementById('current-date').textContent =
        new Intl.DateTimeFormat('es-MX', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }).format(new Date());
}

function formatDate(value, includeTime = true) {
    if (!value) return '—';
    if (!includeTime && /^\d{4}-\d{2}-\d{2}/.test(String(value))) {
        const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
        return new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' })
            .format(new Date(year, month - 1, day));
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value).replace('T', ' ');
    return new Intl.DateTimeFormat('es-MX', includeTime
        ? { dateStyle: 'medium', timeStyle: 'short' }
        : { dateStyle: 'medium' }).format(date);
}

function formatMoney(value) {
    if (value === undefined || value === null || value === '') return '—';
    return new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN'
    }).format(Number(value));
}

function statusBadge(value) {
    const estado = String(value || 'sin estado');
    return `<span class="status-pill status-${escaparHTML(estado)}">${escaparHTML(estado.replaceAll('_', ' '))}</span>`;
}

function airportName(row, direction) {
    const name = row[`nombre_${direction}`];
    const code = row[`codigo_${direction}`];
    const city = row[`ciudad_${direction}`];
    return [name, code ? `(${code})` : '', city].filter(Boolean).join(' ');
}

function crearSecciones() {
    for (const [id, config] of Object.entries(configuraciones)) {
        const section = document.getElementById(id);
        section.innerHTML = `
            <div class="module-header">
                <div>
                    <span class="breadcrumb">AeroManage / Operaciones</span>
                    <h2>${escaparHTML(config.titulo)}</h2>
                    <p>${escaparHTML(config.descripcion)}</p>
                </div>
                <div class="section-actions">
                    <button class="secondary-button" type="button" data-action="refresh" data-module="${id}">${iconSvg('refresh')}Actualizar</button>
                    <button class="primary-button" type="button" data-action="create" data-module="${id}">Nuevo registro</button>
                </div>
            </div>
            <div class="module-overview">
                <article class="module-count-card">
                    <span>Registros</span>
                    <strong id="${id}-count">—</strong>
                </article>
                <div class="module-note">Los cambios se guardan directamente en AeroManage.</div>
            </div>
            <div class="form-container module-form-container" id="${id}-form-container" hidden>
                <div class="form-title-row">
                    <div>
                        <h3 id="${id}-form-title">Nuevo registro</h3>
                        <p>Completa la información y guarda los cambios.</p>
                    </div>
                    <button class="icon-button" type="button" aria-label="Cerrar formulario" data-action="cancel" data-module="${id}">×</button>
                </div>
                <form id="${id}-form" data-module="${id}">
                    <div class="form-grid">${config.fields.map(field => renderField(id, field)).join('')}</div>
                    <div class="form-actions">
                        <button type="submit" class="primary-button" data-submit="${id}">Guardar registro</button>
                        <button type="button" class="secondary-button" data-action="cancel" data-module="${id}">Cancelar</button>
                    </div>
                </form>
            </div>
            <div class="section-heading table-heading">
                <div>
                    <h3>Registros de ${escaparHTML(config.titulo.toLowerCase())}</h3>
                    <p>Consulta, busca y administra la información.</p>
                </div>
                <label class="search-control">
                    <span class="search-icon">${iconSvg('search')}</span>
                    <input type="search" placeholder="Buscar..." aria-label="Buscar ${escaparHTML(config.titulo.toLowerCase())}" data-search="${id}">
                </label>
            </div>
            <div class="table-container module-table-container module-table-${id}">
            <table class="module-data-table">
                    <thead><tr>${config.columns.map(column => `<th>${escaparHTML(column.label)}</th>`).join('')}<th>ACCIONES</th></tr></thead>
                    <tbody id="${id}-table"><tr><td colspan="${config.columns.length + 1}" class="loading-cell">Cargando información...</td></tr></tbody>
                </table>
            </div>`;
    }

    const aviation = document.getElementById('aviacion');
    aviation.innerHTML = `
        <div class="module-header aviation-module-header">
            <div>
                <span class="breadcrumb">AeroManage / Integraciones</span>
                <h2>Aviación en tiempo real</h2>
                <p>Posiciones ADS-B consultadas a OpenSky Network. La información se actualiza automáticamente cada minuto.</p>
            </div>
            <div class="section-actions aviation-actions">
                <button class="secondary-button" type="button" id="refresh-aviation-module">Actualizar ahora</button>
                <button class="primary-button" type="button" id="save-aviation-module">Guardar captura</button>
            </div>
        </div>
        <div class="aviation-summary">
            <div><span class="summary-label">Aeronaves detectadas</span><strong id="module-total-aeronaves">—</strong></div>
            <div><span class="summary-label">Región consultada</span><strong>18°–23° N · 103°–97° O</strong></div>
            <div><span class="summary-label">Última consulta</span><strong id="module-aviation-updated">Pendiente</strong></div>
        </div>
        <div class="section-heading table-heading">
            <div><h3>Aeronaves en la región</h3><p>El guardado es manual. Al pulsar «Guardar captura» se hace una nueva consulta a OpenSky y se almacena en el histórico.</p></div>
        </div>
        <div class="table-container aviation-table">
            <table><thead><tr>
                <th>IDENTIFICADOR</th><th>INDICATIVO</th><th>PAÍS</th><th>ALTITUD (M)</th>
                <th>VELOCIDAD (M/S)</th><th>RUMBO</th><th>ESTADO</th>
            </tr></thead><tbody id="module-aviation-table">
                <tr><td colspan="7" class="loading-cell">Consultando OpenSky Network...</td></tr>
            </tbody></table>
        </div>`;
    document.getElementById('refresh-aviation-module')
        .addEventListener('click', cargarAviacion);
    document.getElementById('save-aviation-module')
        .addEventListener('click', guardarCapturaAviacion);

    let dialog = document.getElementById('record-dialog');
    if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.id = 'record-dialog';
        dialog.className = 'record-dialog';
        dialog.innerHTML = `
            <div class="dialog-heading">
                <div><span class="breadcrumb">Detalle del registro</span><h2 id="record-dialog-title">Información</h2></div>
                <button class="icon-button" type="button" aria-label="Cerrar" data-action="close-dialog">×</button>
            </div>
            <dl id="record-dialog-content" class="record-details"></dl>`;
        document.body.append(dialog);
    }
}

function renderField(moduleId, field) {
    const id = `${moduleId}-${field.name}`;
    const required = field.required ? 'required' : '';
    let input;

    if (field.type === 'select') {
        const choices = field.choices || [];
        input = `<select id="${id}" name="${field.name}" ${required} data-source="${field.source || ''}">
            <option value="">Selecciona ${escaparHTML(field.label.toLowerCase())}</option>
            ${choices.map(([value, label]) => `<option value="${escaparHTML(value)}" ${value === field.default ? 'selected' : ''}>${escaparHTML(label)}</option>`).join('')}
        </select>`;
    } else {
        const attributes = [
            `type="${escaparHTML(field.type)}"`,
            `id="${id}"`,
            `name="${escaparHTML(field.name)}"`,
            field.required ? 'required' : '',
            field.min ? `min="${escaparHTML(field.min)}"` : '',
            field.max ? `max="${escaparHTML(field.max)}"` : '',
            field.step ? `step="${escaparHTML(field.step)}"` : '',
            field.maxLength ? `maxlength="${field.maxLength}"` : '',
            field.placeholder ? `placeholder="${escaparHTML(field.placeholder)}"` : ''
        ].filter(Boolean).join(' ');
        input = `<input ${attributes}>`;
    }

    return `<div class="form-group"><label for="${id}">${escaparHTML(field.label)}${field.required ? ' <span class="required-mark">*</span>' : ''}</label>${input}</div>`;
}

async function cargarDashboard() {
    const apiStatus = document.getElementById('api-status');
    try {
        await consultarAPI('/health');
        apiStatus.textContent = 'Conectada';
        setServiceStatus('api', true, 'Servicio disponible');
    } catch (error) {
        apiStatus.textContent = 'Sin conexión';
        setServiceStatus('api', false, 'Servicio no disponible');
        console.error('Error en API:', error);
    }

    try {
        const db = await consultarAPI('/health/database');
        setServiceStatus('db', db.estado === 'correcto',
            db.estado === 'correcto' ? 'Conectada correctamente' : 'No disponible');
    } catch (error) {
        setServiceStatus('db', false, 'Error de conexión');
        console.error('Error en MariaDB:', error);
    }

    await cargarResumenDashboard();
}

function setServiceStatus(service, online, message) {
    const dot = document.getElementById(`${service}-dot`);
    dot.classList.remove('online', 'offline');
    dot.classList.add(online ? 'online' : 'offline');
    document.getElementById(`${service}-service-status`).textContent = message;
}

async function cargarResumenDashboard() {
    const modules = [
        { endpoint: '/vuelos', element: 'total-vuelos', keys: ['vuelos', 'datos'] },
        { endpoint: '/pasajeros', element: 'total-pasajeros', keys: ['pasajeros', 'datos'] },
        { endpoint: '/reservaciones', element: 'total-reservaciones', keys: ['reservaciones', 'datos'] },
        { endpoint: '/equipajes', element: 'total-equipajes', keys: ['equipajes', 'datos'] }
    ];

    await Promise.all(modules.map(async module => {
        try {
            const response = await consultarAPI(module.endpoint);
            const records = extraerLista(response, module.keys);
            document.getElementById(module.element).textContent = response.total ?? records.length;
            if (module.endpoint === '/vuelos') mostrarVuelos(records);
        } catch (error) {
            document.getElementById(module.element).textContent = 'Error';
            console.error(`Error en ${module.endpoint}:`, error);
        }
    }));
}

function mostrarVuelos(vuelos) {
    const tabla = document.getElementById('flights-table');
    if (!vuelos.length) {
        tabla.innerHTML = '<tr><td colspan="5" class="loading-cell">No hay vuelos registrados.</td></tr>';
        return;
    }

    tabla.innerHTML = vuelos.slice(0, 8).map(vuelo => `
        <tr>
            <td><strong>${escaparHTML(vuelo.codigo_vuelo || 'Sin código')}</strong></td>
            <td>${escaparHTML(airportName(vuelo, 'origen') || 'No disponible')}</td>
            <td>${escaparHTML(airportName(vuelo, 'destino') || 'No disponible')}</td>
            <td>${escaparHTML(formatDate(vuelo.salida_programada))}</td>
            <td>${statusBadge(vuelo.estado)}</td>
        </tr>`).join('');
}

async function cargarAviacion() {
    if (consultaAviacionEnCurso) return;
    consultaAviacionEnCurso = true;
    const botones = [
        document.getElementById('refresh-aviation'),
        document.getElementById('refresh-aviation-module')
    ].filter(Boolean);
    botones.forEach(button => {
        button.disabled = true;
        button.dataset.originalHtml = button.innerHTML;
        button.innerHTML = `<span class="button-icon">${iconSvg('refresh')}</span>Consultando...`;
    });

    try {
        const data = await consultarAPI('/aviacion/estado');
        const aircraft = Array.isArray(data.aeronaves) ? data.aeronaves : [];
        const updated = data.hora_consulta
            ? new Date(data.hora_consulta).toLocaleTimeString('es-MX')
            : 'No disponible';

        document.getElementById('total-aeronaves').textContent =
            data.total_aeronaves ?? aircraft.length;
        document.getElementById('aviation-updated').textContent = updated;
        document.getElementById('module-total-aeronaves').textContent =
            data.total_aeronaves ?? aircraft.length;
        document.getElementById('module-aviation-updated').textContent = updated;
        document.getElementById('external-service-status').textContent = 'Conectada correctamente';
        document.getElementById('external-dot').classList.remove('offline');
        document.getElementById('external-dot').classList.add('online');

        renderAviationRows('aviation-table', aircraft);
        renderAviationRows('module-aviation-table', aircraft);
    } catch (error) {
        document.getElementById('external-service-status').textContent = 'No disponible';
        document.getElementById('external-dot').classList.remove('online');
        document.getElementById('external-dot').classList.add('offline');
        renderAviationError('aviation-table', 6, error.message);
        renderAviationError('module-aviation-table', 7, error.message);
        console.error('Error al consultar OpenSky:', error);
    } finally {
        botones.forEach(button => {
            button.disabled = false;
            button.innerHTML = button.dataset.originalHtml || 'Actualizar datos';
        });
        consultaAviacionEnCurso = false;
    }
}

async function guardarCapturaAviacion() {
    if (guardadoAviacionEnCurso) return;

    guardadoAviacionEnCurso = true;
    const button = document.getElementById('save-aviation-module');
    button.disabled = true;
    button.textContent = 'Guardando captura...';
    button.setAttribute('aria-busy', 'true');

    try {
        const resultado = await consultarAPI('/aviacion/guardar', { method: 'POST' });
        const insertados = Number(resultado.registros_insertados) || 0;
        const duplicados = Number(resultado.registros_duplicados_omitidos) || 0;
        const etiquetaInsertados = insertados === 1 ? 'registro nuevo' : 'registros nuevos';

        showToast(
            `Captura procesada: ${insertados} ${etiquetaInsertados} y ${duplicados} duplicados omitidos.`,
            'success'
        );
    } catch (error) {
        showToast(`No se pudo guardar la captura: ${error.message}`, 'error');
    } finally {
        button.disabled = false;
        button.textContent = 'Guardar captura';
        button.removeAttribute('aria-busy');
        guardadoAviacionEnCurso = false;
    }
}

function renderAviationRows(id, aircraft) {
    const table = document.getElementById(id);
    if (!aircraft.length) {
        table.innerHTML = `<tr><td colspan="${id === 'aviation-table' ? 6 : 7}" class="loading-cell">No se detectaron aeronaves en esta consulta.</td></tr>`;
        return;
    }

    table.innerHTML = aircraft.slice(0, 30).map(plane => `
        <tr>
            <td><strong>${escaparHTML(plane.icao24 || '—')}</strong></td>
            <td>${escaparHTML(plane.callsign || 'Sin indicativo')}</td>
            <td>${escaparHTML(plane.pais_origen || 'No disponible')}</td>
            <td>${plane.altitud_metros == null ? '—' : escaparHTML(Number(plane.altitud_metros).toFixed(0))}</td>
            <td>${plane.velocidad_m_s == null ? '—' : escaparHTML(Number(plane.velocidad_m_s).toFixed(1))}</td>
            ${id === 'module-aviation-table' ? `<td>${plane.rumbo == null ? '—' : escaparHTML(Number(plane.rumbo).toFixed(0))}°</td>` : ''}
            <td>${statusBadge(plane.en_tierra ? 'en_tierra' : 'en_vuelo')}</td>
        </tr>`).join('');
}

function renderAviationError(id, columns, message) {
    const detail = message.includes('límite') ? 'OpenSky alcanzó su límite de consultas; intenta de nuevo más tarde.' : 'No se pudo consultar el servicio de aviación. Intenta actualizar en unos momentos.';
    document.getElementById(id).innerHTML =
        `<tr><td colspan="${columns}" class="loading-cell">${escaparHTML(detail)}</td></tr>`;
}

function mostrarVista() {
    const view = window.location.hash.slice(1) || 'dashboard';
    const sectionIds = ['dashboard', ...Object.keys(configuraciones), 'aviacion'];
    const visibleView = sectionIds.includes(view) ? view : 'dashboard';

    sectionIds.forEach(id => {
        document.getElementById(id).hidden = id !== visibleView;
    });
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${visibleView}`);
    });

    const pageTitle = document.querySelector('.topbar h1');
    pageTitle.textContent = visibleView === 'dashboard'
        ? 'Panel de control'
        : visibleView === 'aviacion'
            ? 'Aviación en tiempo real'
            : `Gestión de ${configuraciones[visibleView].titulo.toLowerCase()}`;

    if (visibleView !== 'dashboard' && visibleView !== 'aviacion') {
        cargarModulo(visibleView);
    }
    if (visibleView === 'aviacion') cargarAviacion();
}

async function cargarModulo(moduleId) {
    const config = configuraciones[moduleId];
    try {
        const selectSources = [...new Set(config.fields
            .filter(field => field.source)
            .map(field => field.source))];
        await Promise.all(selectSources.map(loadOptionSource));
        const response = await consultarAPI(config.endpoint);
        const records = extraerLista(response, [moduleId, 'datos']);
        cacheModulos[moduleId] = records;
        document.getElementById(`${moduleId}-count`).textContent =
            response.total ?? records.length;
        renderTable(moduleId);
    } catch (error) {
        const table = document.getElementById(`${moduleId}-table`);
        table.innerHTML = `<tr><td colspan="${config.columns.length + 1}" class="loading-cell">No se pudo cargar: ${escaparHTML(error.message)}</td></tr>`;
        showToast(`No fue posible cargar ${config.titulo.toLowerCase()}: ${error.message}`, 'error');
    }
}

async function loadOptionSource(source) {
    if (opcionesCache[source]) return opcionesCache[source];
    const endpoint = {
        aviones: '/aviones',
        aeropuertos: '/aeropuertos',
        pasajeros: '/pasajeros',
        vuelos: '/vuelos',
        boletos: '/boletos',
        boletos_emitidos: '/boletos'
    }[source];
    const response = await consultarAPI(endpoint);
    let records = extraerLista(response, [source, 'datos']);

    if (source === 'aviones') {
        records = records.filter(plane => plane.estado === 'activo');
    } else if (source === 'boletos_emitidos') {
        records = records.filter(ticket => ticket.estado === 'emitido');
    }
    opcionesCache[source] = records;
    return records;
}

function renderTable(moduleId) {
    const config = configuraciones[moduleId];
    const search = document.querySelector(`[data-search="${moduleId}"]`).value.trim().toLocaleLowerCase('es-MX');
    const records = cacheModulos[moduleId] || [];
    const filtered = records.filter(record =>
        Object.values(record).some(value => String(value ?? '').toLocaleLowerCase('es-MX').includes(search))
    );
    const table = document.getElementById(`${moduleId}-table`);

    if (!filtered.length) {
        table.innerHTML = `<tr><td colspan="${config.columns.length + 1}" class="loading-cell">${records.length ? 'No hay resultados para la búsqueda.' : 'Aún no hay registros. Crea el primero con “Nuevo registro”.'}</td></tr>`;
        return;
    }

    table.innerHTML = filtered.map(record => `
        <tr>
            ${config.columns.map(column => {
                const value = column.value(record);
                return `<td>${value?.startsWith?.('<span class="status-pill') ? value : escaparHTML(value || '—')}</td>`;
            }).join('')}
            <td class="row-actions">
                <button type="button" class="table-action" data-action="view" data-module="${moduleId}" data-id="${escaparHTML(record[config.id])}">Ver</button>
                <button type="button" class="table-action" data-action="edit" data-module="${moduleId}" data-id="${escaparHTML(record[config.id])}">Editar</button>
                <button type="button" class="table-action danger" data-action="delete" data-module="${moduleId}" data-id="${escaparHTML(record[config.id])}">Eliminar</button>
                ${config.status ? renderStatusControl(moduleId, record, config.status) : ''}
            </td>
        </tr>`).join('');
}

function renderStatusControl(moduleId, record, status) {
    const options = status.values.map(([value, label]) =>
        `<option value="${value}" ${record.estado === value ? 'selected' : ''}>${label}</option>`
    ).join('');
    return `<label class="status-edit-control"><select aria-label="Cambiar estado" data-status-select="${moduleId}-${record.id_vuelo}">${options}</select><button type="button" class="table-action" data-action="status" data-module="${moduleId}" data-id="${record.id_vuelo}">Estado</button></label>`;
}

function manejarBusqueda(event) {
    const moduleId = event.target.dataset.search;
    if (moduleId && cacheModulos[moduleId]) renderTable(moduleId);
}

async function manejarAcciones(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;

    const { action, module: moduleId, id } = button.dataset;
    if (action === 'close-dialog') {
        document.getElementById('record-dialog').close();
        return;
    }
    if (action === 'create') {
        await abrirFormulario(moduleId);
    } else if (action === 'cancel') {
        cerrarFormulario(moduleId);
    } else if (action === 'refresh') {
        await cargarModulo(moduleId);
    } else if (action === 'view') {
        await verRegistro(moduleId, id);
    } else if (action === 'edit') {
        await abrirFormulario(moduleId, id);
    } else if (action === 'delete') {
        await eliminarRegistro(moduleId, id);
    } else if (action === 'status') {
        await actualizarEstado(moduleId, id, button);
    }
}

async function abrirFormulario(moduleId, id = null) {
    const config = configuraciones[moduleId];
    const container = document.getElementById(`${moduleId}-form-container`);
    const form = document.getElementById(`${moduleId}-form`);
    const record = id
        ? (cacheModulos[moduleId] || []).find(item => String(item[config.id]) === String(id))
        : null;

    try {
        const sources = [...new Set(config.fields.filter(field => field.source).map(field => field.source))];
        await Promise.all(sources.map(loadOptionSource));
        config.fields.filter(field => field.source).forEach(field =>
            fillSelectOptions(moduleId, field, opcionesCache[field.source])
        );
    } catch (error) {
        showToast(`No se pudieron cargar las opciones del formulario: ${error.message}`, 'error');
        return;
    }

    form.reset();
    form.dataset.editingId = id || '';
    config.fields.forEach(field => {
        const input = form.elements[field.name];
        if (field.type === 'select' && field.default) input.value = field.default;
        if (record && record[field.name] !== undefined && record[field.name] !== null) {
            input.value = field.type === 'datetime-local'
                ? toDateTimeInput(record[field.name])
                : field.type === 'date'
                    ? toDateInput(record[field.name])
                    : record[field.name];
        }
    });

    document.getElementById(`${moduleId}-form-title`).textContent =
        record ? `Editar ${config.titulo.toLowerCase()}` : `Nuevo ${singular(config.titulo).toLowerCase()}`;
    document.querySelector(`[data-submit="${moduleId}"]`).textContent =
        record ? 'Guardar cambios' : 'Crear registro';
    container.hidden = false;
    container.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function fillSelectOptions(moduleId, field, records) {
    const select = document.getElementById(`${moduleId}-${field.name}`);
    const currentValue = select.value;
    const options = records.map(record => {
        let label;
        if (field.source === 'aviones') {
            label = [record.matricula, record.fabricante, record.modelo].filter(Boolean).join(' · ');
        } else if (field.source === 'aeropuertos') {
            label = `${record.codigo_iata || ''} · ${record.nombre || ''} · ${record.ciudad || ''}`;
        } else if (field.source === 'pasajeros') {
            label = `${record.nombres || ''} ${record.apellidos || ''} · ${record.documento || ''}`;
        } else if (field.source === 'vuelos') {
            label = `${record.codigo_vuelo || `Vuelo ${record.id_vuelo}`} · ${airportName(record, 'origen')} → ${airportName(record, 'destino')}`;
        } else {
            label = `Boleto #${record.id_boleto} · ${record.pasajero || ''} · ${record.codigo_vuelo || ''} · ${record.asiento || ''}`;
        }
        return `<option value="${escaparHTML(record[field.source === 'aviones' ? 'id_avion' : field.source === 'aeropuertos' ? 'id_aeropuerto' : field.source === 'pasajeros' ? 'id_pasajero' : field.source === 'vuelos' ? 'id_vuelo' : 'id_boleto'])}">${escaparHTML(label)}</option>`;
    }).join('');
    select.innerHTML = `<option value="">Selecciona ${escaparHTML(field.label.toLowerCase())}</option>${options}`;
    if (currentValue) select.value = currentValue;
}

function toDateTimeInput(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value).replace(' ', 'T').slice(0, 16);
    const pad = part => String(part).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toDateInput(value) {
    const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : '';
}

function singular(label) {
    const singulars = { Vuelos: 'Vuelo', Pasajeros: 'Pasajero', Reservaciones: 'Reservación', Equipajes: 'Equipaje', Abordajes: 'Abordaje' };
    return singulars[label] || label;
}

function cerrarFormulario(moduleId) {
    document.getElementById(`${moduleId}-form-container`).hidden = true;
    document.getElementById(`${moduleId}-form`).reset();
}

async function manejarEnvio(event) {
    const moduleId = event.target.dataset.module;
    if (!moduleId || !configuraciones[moduleId]) return;
    event.preventDefault();

    const config = configuraciones[moduleId];
    const form = event.target;
    const id = form.dataset.editingId;
    const submit = form.querySelector('[type="submit"]');
    const body = Object.fromEntries(new FormData(form).entries());

    config.fields.forEach(field => {
        if (field.type === 'datetime-local' && body[field.name]) {
            body[field.name] = `${body[field.name].replace('T', ' ')}:00`;
        }
    });

    submit.disabled = true;
    try {
        const method = id ? 'PUT' : 'POST';
        await consultarAPI(`${config.endpoint}${id ? `/${id}` : ''}`, {
            method,
            body: JSON.stringify(body)
        });
        cerrarFormulario(moduleId);
        showToast(`${singular(config.titulo)} ${id ? 'actualizado' : 'creado'} correctamente.`, 'success');
        await cargarModulo(moduleId);
        await cargarResumenDashboard();
    } catch (error) {
        showToast(`No se pudo guardar: ${error.message}`, 'error');
    } finally {
        submit.disabled = false;
    }
}

async function verRegistro(moduleId, id) {
    const config = configuraciones[moduleId];
    try {
        const record = await consultarAPI(`${config.endpoint}/${encodeURIComponent(id)}`);
        const content = document.getElementById('record-dialog-content');
        content.innerHTML = Object.entries(record).map(([key, value]) => `
            <div><dt>${escaparHTML(key.replaceAll('_', ' '))}</dt><dd>${escaparHTML(value ?? '—')}</dd></div>
        `).join('');
        document.getElementById('record-dialog-title').textContent =
            `${singular(config.titulo)} #${id}`;
        document.getElementById('record-dialog').showModal();
    } catch (error) {
        showToast(`No se pudo consultar el registro: ${error.message}`, 'error');
    }
}

async function eliminarRegistro(moduleId, id) {
    const config = configuraciones[moduleId];
    if (!window.confirm(`¿Eliminar este registro de ${config.titulo.toLowerCase()}? Esta acción no se puede deshacer.`)) return;

    try {
        await consultarAPI(`${config.endpoint}/${encodeURIComponent(id)}`, { method: 'DELETE' });
        showToast(`${singular(config.titulo)} eliminado correctamente.`, 'success');
        await cargarModulo(moduleId);
        await cargarResumenDashboard();
    } catch (error) {
        showToast(`No se pudo eliminar: ${error.message}`, 'error');
    }
}

async function actualizarEstado(moduleId, id, button) {
    const config = configuraciones[moduleId];
    const select = document.querySelector(`[data-status-select="${moduleId}-${id}"]`);
    button.disabled = true;
    try {
        await consultarAPI(`${config.endpoint}/${id}/estado`, {
            method: 'PATCH',
            body: JSON.stringify({ estado: select.value })
        });
        showToast('Estado del vuelo actualizado.', 'success');
        await cargarModulo(moduleId);
        await cargarResumenDashboard();
    } catch (error) {
        showToast(`No se pudo cambiar el estado: ${error.message}`, 'error');
    } finally {
        button.disabled = false;
    }
}

function showToast(message, type = 'success') {
    let toast = document.getElementById('app-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'app-toast';
        toast.className = 'app-toast';
        toast.setAttribute('role', 'status');
        document.body.append(toast);
    }
    toast.textContent = message;
    toast.className = `app-toast ${type} visible`;
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(() => toast.classList.remove('visible'), 4500);
}
