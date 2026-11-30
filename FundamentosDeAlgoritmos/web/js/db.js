/**
 * Módulo de Base de Datos Local (LocalStorage + IndexedDB)
 * Incluye:
 *  - Autenticación y Sesiones de Usuarios Administrativos
 *  - Padrón de Estudiantes y Códigos Únicos
 *  - Repositorio de Documentos Escaneados (PDF, PNG, JPG, JPEG) Internos y Externos (Traslados)
 */

const DB_STORAGE_KEY = 'ie_sistema_estudiantes_v2';
const DB_COUNTER_KEY = 'ie_sistema_correlativo_v2';
const DB_DOCS_KEY = 'ie_sistema_documentos_v2';
const DB_DOCS_COUNTER_KEY = 'ie_sistema_docs_correlativo_v2';
const DB_SESSION_KEY = 'ie_sistema_sesion_activa_v2';

const IDB_NAME = 'InstitucionEducativaDB_v2';
const IDB_VERSION = 1;
const IDB_STORE_EST = 'estudiantes';
const IDB_STORE_DOCS = 'documentos_archivos';

// Cuentas administrativas autorizadas para el Login
const USUARIOS_SISTEMA = [
    {
        usuario: 'admin',
        clave: 'admin123',
        nombreCompleto: 'Lic. Roberto Sánchez',
        cargo: 'Director Administrativo',
        rol: 'Administrador General',
        iniciales: 'RS'
    },
    {
        usuario: 'secretaria',
        clave: 'colegio2026',
        nombreCompleto: 'Lic. Ana María Vargas',
        cargo: 'Secretaría Académica y Matrícula',
        rol: 'Secretaría',
        iniciales: 'AV'
    },
    {
        usuario: 'tramites',
        clave: 'documentos2026',
        nombreCompleto: 'Téc. Carlos Mendoza',
        cargo: 'Mesa de Partes, Archivo y Traslados',
        rol: 'Gestión Documentaria',
        iniciales: 'CM'
    }
];

/**
 * Genera una imagen PNG en Base64 simulando un documento escaneado oficial para los datos de demostración
 */
function generarDocumentoEscaneadoDemoPNG(titulo, subtitulo, lineasTexto, selloColor = '#1b6e33') {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = 620;
        canvas.height = 440;
        const ctx = canvas.getContext('2d');

        // Fondo de hoja escaneada
        ctx.fillStyle = '#fcfcfd';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Marco institucional
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

        // Encabezado (verde pino institucional con franja tricolor del escudo)
        ctx.fillStyle = '#0d3b1e';
        ctx.fillRect(18, 18, canvas.width - 36, 68);
        const anchoFranja = (canvas.width - 36) / 3;
        ctx.fillStyle = '#c8102e';
        ctx.fillRect(18, 86, anchoFranja, 4);
        ctx.fillStyle = '#f5c400';
        ctx.fillRect(18 + anchoFranja, 86, anchoFranja, 4);
        ctx.fillStyle = '#1b6e33';
        ctx.fillRect(18 + anchoFranja * 2, 86, anchoFranja, 4);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 17px Segoe UI, sans-serif';
        ctx.fillText('I.E. N° 80892 "LOS PINOS" - TRUJILLO | EXPEDIENTE DIGITAL', 36, 46);
        ctx.fillStyle = '#f5d33f';
        ctx.font = '13px Segoe UI, sans-serif';
        ctx.fillText(subtitulo, 36, 68);

        // Título del documento
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 18px Segoe UI, sans-serif';
        ctx.fillText(titulo, 36, 122);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(36, 134);
        ctx.lineTo(canvas.width - 36, 134);
        ctx.stroke();

        // Cuerpo del documento
        ctx.fillStyle = '#334155';
        ctx.font = '14px Segoe UI, sans-serif';
        let y = 166;
        for (const linea of lineasTexto) {
            ctx.fillText(linea, 36, y);
            y += 28;
        }

        // Sello de documento escaneado
        ctx.save();
        ctx.translate(450, 330);
        ctx.rotate(-0.14);
        ctx.strokeStyle = selloColor;
        ctx.lineWidth = 3;
        ctx.strokeRect(-90, -28, 180, 56);
        ctx.fillStyle = selloColor;
        ctx.font = 'bold 14px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('DOCUMENTO ESCANEADO', 0, -4);
        ctx.font = '11px Consolas, monospace';
        ctx.fillText('CONTROL ADMINISTRATIVO', 0, 14);
        ctx.restore();

        // Pie de página
        ctx.fillStyle = '#64748b';
        ctx.font = '11px Segoe UI, sans-serif';
        ctx.fillText('Copia fiel del expediente físico escaneado en Secretaría Académica - Año Lectivo 2026', 36, 404);

        return canvas.toDataURL('image/png');
    } catch (e) {
        return '';
    }
}

// Datos iniciales de estudiantes
const DATOS_SEMILLA = [
    {
        id: 'est-seed-1',
        codigo: 'EST-2026-0001',
        dni: '74859612',
        nombres: 'Mateo Alejandro',
        apellidos: 'Quispe Mendoza',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'A',
        correoEstudiante: 'mateo.quispe@colegio.edu.pe',
        telefonoEstudiante: '987654321',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Carmen Rosa',
        apellidosApoderado: 'Mendoza Salazar',
        telefonoApoderado: '987112233',
        correoApoderado: 'carmen.mendoza@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Entrega de documentación completa.',
        fechaRegistro: '2026-03-02T08:30:00.000Z',
        fechaActualizacion: '2026-03-02T08:30:00.000Z'
    },
    {
        id: 'est-seed-2',
        codigo: 'EST-2026-0002',
        dni: '75963214',
        nombres: 'Valentina Sofía',
        apellidos: 'Rojas Huamán',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'B',
        correoEstudiante: 'valentina.rojas@colegio.edu.pe',
        telefonoEstudiante: '912345678',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Jorge Luis',
        apellidosApoderado: 'Rojas Paredes',
        telefonoApoderado: '945678123',
        correoApoderado: 'jrojas.paredes@hotmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. Nuestra Señora de Guadalupe',
        observaciones: 'Ingreso por traslado externo con resolución aprobada.',
        fechaRegistro: '2026-03-03T09:15:00.000Z',
        fechaActualizacion: '2026-03-03T09:15:00.000Z'
    },
    {
        id: 'est-seed-3',
        codigo: 'EST-2026-0003',
        dni: '76123489',
        nombres: 'Sebastián Gabriel',
        apellidos: 'Vargas Castillo',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'A',
        correoEstudiante: 'sebastian.vargas@colegio.edu.pe',
        telefonoEstudiante: '934567891',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'María Elena',
        apellidosApoderado: 'Castillo Vega',
        telefonoApoderado: '998877665',
        correoApoderado: 'mcastillo.vega@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Pertenece al club de ciencias.',
        fechaRegistro: '2026-03-04T10:40:00.000Z',
        fechaActualizacion: '2026-03-04T10:40:00.000Z'
    },
    {
        id: 'est-seed-4',
        codigo: 'EST-2026-0004',
        dni: '78451236',
        nombres: 'Luciana Camila',
        apellidos: 'Flores Gutiérrez',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'B',
        correoEstudiante: 'luciana.flores@colegio.edu.pe',
        telefonoEstudiante: '965432187',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Patricia Paola',
        apellidosApoderado: 'Gutiérrez Ramos',
        telefonoApoderado: '954321987',
        correoApoderado: 'patricia.gutierrez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Nuevo ingreso 2026.',
        fechaRegistro: '2026-03-05T11:20:00.000Z',
        fechaActualizacion: '2026-03-05T11:20:00.000Z'
    },
    {
        id: 'est-seed-5',
        codigo: 'EST-2026-0005',
        dni: '79321654',
        nombres: 'Diego Alonso',
        apellidos: 'Paredes Torres',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'C',
        correoEstudiante: 'diego.paredes@colegio.edu.pe',
        telefonoEstudiante: '923456789',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Carlos Alberto',
        apellidosApoderado: 'Paredes Silva',
        telefonoApoderado: '976543210',
        correoApoderado: 'cparedes.silva@yahoo.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio San Agustín',
        observaciones: 'Traslado externo por cambio de domicilio familiar.',
        fechaRegistro: '2026-03-06T14:10:00.000Z',
        fechaActualizacion: '2026-03-06T14:10:00.000Z'
    }
];

function construirDocumentosSemilla() {
    const imgFumMateo = generarDocumentoEscaneadoPNGSegura(
        'FICHA ÚNICA DE MATRÍCULA (FUM - 2026)',
        'DOCUMENTO INTERNO | CÓDIGO: DOC-2026-0001',
        [
            'Código de Estudiante : EST-2026-0001',
            'Alumno(a)            : Quispe Mendoza, Mateo Alejandro (DNI: 74859612)',
            'Nivel y Aula         : Primaria - 4° Grado Sección "A"',
            'Apoderado(a)         : Carmen Rosa Mendoza Salazar (Madre)',
            'Estado de Matrícula  : MATRÍCULA RATIFICADA Y CONFORME'
        ],
        '#15803d'
    );

    const imgTrasladoValentina = generarDocumentoEscaneadoPNGSegura(
        'RESOLUCIÓN Y CONSTANCIA DE TRASLADO EXTERNO',
        'DOCUMENTO EXTERNO (TRASLADO) | CÓDIGO: DOC-2026-0002',
        [
            'Código de Estudiante : EST-2026-0002',
            'Alumno(a)            : Rojas Huamán, Valentina Sofía (DNI: 75963214)',
            'I.E. de Procedencia  : I.E. Nuestra Señora de Guadalupe (Cod. Mod. 0458912)',
            'Nivel y Grado Destino: Secundaria - 3° Grado Sección "B"',
            'Motivo               : Traslado Externo SIAGIE - Vacante Otorgada'
        ],
        '#1b6e33'
    );

    const imgCertificadoDiego = generarDocumentoEscaneadoPNGSegura(
        'CERTIFICADO OFICIAL DE ESTUDIOS Y NO ADEUDO',
        'DOCUMENTO EXTERNO (TRASLADO) | CÓDIGO: DOC-2026-0003',
        [
            'Código de Estudiante : EST-2026-0005',
            'Alumno(a)            : Paredes Torres, Diego Alonso (DNI: 79321654)',
            'I.E. de Procedencia  : Colegio San Agustín',
            'Grados Certificados  : 1° a 5° Grado de Nivel Primaria Aprobados',
            'Verificación         : Validado por Mesa de Partes y Secretaría'
        ],
        '#7c3aed'
    );

    const imgDniSebastian = generarDocumentoEscaneadoPNGSegura(
        'COPIA ESCANEADA DE DNI ESTUDIANTIL Y APODERADO',
        'DOCUMENTO INTERNO DE EXPEDIENTE | CÓDIGO: DOC-2026-0004',
        [
            'Código de Estudiante : EST-2026-0003',
            'Alumno(a)            : Vargas Castillo, Sebastián Gabriel',
            'DNI Verificado       : 76123489 (Vigente)',
            'Responsable Legal    : María Elena Castillo Vega',
            'Archivo              : Legajo de 5° Grado "A" de Secundaria'
        ],
        '#0f766e'
    );

    return [
        {
            id: 'DOC-2026-0001',
            codigoEstudiante: 'EST-2026-0001',
            nombreEstudiante: 'Quispe Mendoza, Mateo Alejandro',
            ambito: 'Interno',
            tipoDocumento: 'Ficha Única de Matrícula (FUM)',
            esTraslado: false,
            colegioProcedencia: 'Propia Institución Educativa',
            nombreArchivo: 'FUM_2026_Mateo_Quispe.png',
            mimeType: 'image/png',
            tamanoBytes: 42800,
            dataUrl: imgFumMateo,
            estadoVerificacion: 'Verificado',
            observaciones: 'Firmado por la madre de familia en matrícula presencial.',
            subidoPor: 'Lic. Ana María Vargas',
            fechaSubida: '2026-03-02T08:35:00.000Z'
        },
        {
            id: 'DOC-2026-0002',
            codigoEstudiante: 'EST-2026-0002',
            nombreEstudiante: 'Rojas Huamán, Valentina Sofía',
            ambito: 'Externo',
            tipoDocumento: 'Resolución de Traslado Externo (SIAGIE)',
            esTraslado: true,
            colegioProcedencia: 'I.E. Nuestra Señora de Guadalupe',
            nombreArchivo: 'Resolucion_Traslado_Valentina_Rojas.png',
            mimeType: 'image/png',
            tamanoBytes: 51400,
            dataUrl: imgTrasladoValentina,
            estadoVerificacion: 'Verificado',
            observaciones: 'Traslado externo procedente de otra I.E. con constancia de vacante.',
            subidoPor: 'Téc. Carlos Mendoza',
            fechaSubida: '2026-03-03T09:20:00.000Z'
        },
        {
            id: 'DOC-2026-0003',
            codigoEstudiante: 'EST-2026-0005',
            nombreEstudiante: 'Paredes Torres, Diego Alonso',
            ambito: 'Externo',
            tipoDocumento: 'Certificado Oficial de Estudios (Traslado)',
            esTraslado: true,
            colegioProcedencia: 'Colegio San Agustín',
            nombreArchivo: 'Certificado_Estudios_Diego_Paredes.jpg',
            mimeType: 'image/png',
            tamanoBytes: 48900,
            dataUrl: imgCertificadoDiego,
            estadoVerificacion: 'Verificado',
            observaciones: 'Certificado visado por UGEL adjunto por traslado externo.',
            subidoPor: 'Téc. Carlos Mendoza',
            fechaSubida: '2026-03-06T14:18:00.000Z'
        },
        {
            id: 'DOC-2026-0004',
            codigoEstudiante: 'EST-2026-0003',
            nombreEstudiante: 'Vargas Castillo, Sebastián Gabriel',
            ambito: 'Interno',
            tipoDocumento: 'DNI Escaneado (Estudiante y Apoderado)',
            esTraslado: false,
            colegioProcedencia: 'Propia Institución Educativa',
            nombreArchivo: 'DNI_Escaneado_Sebastian_Vargas.png',
            mimeType: 'image/png',
            tamanoBytes: 39200,
            dataUrl: imgDniSebastian,
            estadoVerificacion: 'Verificado',
            observaciones: 'Ambas caras legibles.',
            subidoPor: 'Lic. Ana María Vargas',
            fechaSubida: '2026-03-04T10:45:00.000Z'
        }
    ];
}

function generarDocumentoEscaneadoPNGSegura(titulo, subtitulo, lineasTexto, selloColor) {
    if (typeof document === 'undefined') return '';
    return generarDocumentoEscaneadoDemoPNG(titulo, subtitulo, lineasTexto, selloColor);
}

class BaseDatosEscolar {
    constructor() {
        this.estudiantes = [];
        this.correlativo = 5;
        this.documentos = [];
        this.correlativoDocs = 4;
        this.archivosEnMemoria = new Map();
        this.inicializar();
    }

    inicializar() {
        try {
            const guardadoEst = typeof localStorage !== 'undefined' ? localStorage.getItem(DB_STORAGE_KEY) : null;
            const corrGuardado = typeof localStorage !== 'undefined' ? localStorage.getItem(DB_COUNTER_KEY) : null;
            const guardadoDocs = typeof localStorage !== 'undefined' ? localStorage.getItem(DB_DOCS_KEY) : null;
            const corrDocsGuardado = typeof localStorage !== 'undefined' ? localStorage.getItem(DB_DOCS_COUNTER_KEY) : null;

            if (guardadoEst) {
                this.estudiantes = JSON.parse(guardadoEst);
                this.correlativo = corrGuardado ? parseInt(corrGuardado, 10) : this.calcularMaximoCorrelativo();
            } else {
                this.estudiantes = [...DATOS_SEMILLA];
                this.correlativo = 5;
            }

            if (guardadoDocs) {
                this.documentos = JSON.parse(guardadoDocs);
                this.correlativoDocs = corrDocsGuardado ? parseInt(corrDocsGuardado, 10) : this.documentos.length;
                // Si algún documento semilla no tenía dataUrl regenerarlo
                for (const doc of this.documentos) {
                    if (doc.dataUrl) {
                        this.archivosEnMemoria.set(doc.id, doc.dataUrl);
                    }
                }
            } else {
                this.documentos = construirDocumentosSemilla();
                this.correlativoDocs = 4;
                for (const doc of this.documentos) {
                    if (doc.dataUrl) {
                        this.archivosEnMemoria.set(doc.id, doc.dataUrl);
                    }
                }
            }

            this.persistir();
        } catch (err) {
            this.estudiantes = [...DATOS_SEMILLA];
            this.correlativo = 5;
            this.documentos = construirDocumentosSemilla();
            this.correlativoDocs = 4;
        }
        this.cargarArchivosDesdeIndexedDB();
    }

    // =========================================================================
    // AUTENTICACIÓN Y SESIÓN ADMINISTRATIVA
    // =========================================================================
    obtenerUsuariosDemo() {
        return USUARIOS_SISTEMA.map(u => ({
            usuario: u.usuario,
            clave: u.clave,
            nombreCompleto: u.nombreCompleto,
            cargo: u.cargo,
            rol: u.rol
        }));
    }

    iniciarSesion(usuario, clave) {
        const uLimpio = (usuario || '').trim().toLowerCase();
        const cLimpia = (clave || '').trim();

        const cuenta = USUARIOS_SISTEMA.find(
            u => u.usuario.toLowerCase() === uLimpio && u.clave === cLimpia
        );

        if (!cuenta) {
            return { exito: false, mensaje: 'Usuario o contraseña incorrectos. Verifique sus credenciales administrativas.' };
        }

        const sesion = {
            usuario: cuenta.usuario,
            nombreCompleto: cuenta.nombreCompleto,
            cargo: cuenta.cargo,
            rol: cuenta.rol,
            iniciales: cuenta.iniciales,
            inicioSesion: new Date().toISOString()
        };

        try {
            localStorage.setItem(DB_SESSION_KEY, JSON.stringify(sesion));
        } catch (e) {}

        return { exito: true, sesion };
    }

    obtenerSesionActual() {
        try {
            const raw = localStorage.getItem(DB_SESSION_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    cerrarSesion() {
        try {
            localStorage.removeItem(DB_SESSION_KEY);
        } catch (e) {}
    }

    // =========================================================================
    // PERSISTENCIA E INDEXEDDB (SOPORTE PARA PDF / IMÁGENES ESCANEADAS)
    // =========================================================================
    calcularMaximoCorrelativo() {
        let max = 0;
        for (const est of this.estudiantes) {
            if (est.codigo) {
                const partes = est.codigo.split('-');
                const num = parseInt(partes[partes.length - 1], 10);
                if (!isNaN(num) && num > max) max = num;
            }
        }
        return max;
    }

    persistir() {
        if (typeof localStorage === 'undefined') return;
        try {
            localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(this.estudiantes));
            localStorage.setItem(DB_COUNTER_KEY, String(this.correlativo));
            localStorage.setItem(DB_DOCS_COUNTER_KEY, String(this.correlativoDocs));

            // Intentar guardar documentos con su dataUrl si cabe en localStorage; si excede cuota, guardar metadatos en localStorage y el binario en IndexedDB
            try {
                localStorage.setItem(DB_DOCS_KEY, JSON.stringify(this.documentos));
            } catch (quotaErr) {
                const docsLivianos = this.documentos.map(d => ({ ...d, dataUrl: '' }));
                localStorage.setItem(DB_DOCS_KEY, JSON.stringify(docsLivianos));
            }
        } catch (err) {
            console.error('Error al guardar en localStorage:', err);
        }
        this.sincronizarIndexedDB();
    }

    sincronizarIndexedDB() {
        if (typeof window === 'undefined' || !window.indexedDB) return;
        try {
            const request = indexedDB.open(IDB_NAME, IDB_VERSION);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE_EST)) {
                    db.createObjectStore(IDB_STORE_EST, { keyPath: 'codigo' });
                }
                if (!db.objectStoreNames.contains(IDB_STORE_DOCS)) {
                    db.createObjectStore(IDB_STORE_DOCS, { keyPath: 'id' });
                }
            };
            request.onsuccess = (e) => {
                const db = e.target.result;
                const tx = db.transaction([IDB_STORE_EST, IDB_STORE_DOCS], 'readwrite');
                const storeEst = tx.objectStore(IDB_STORE_EST);
                const storeDocs = tx.objectStore(IDB_STORE_DOCS);

                storeEst.clear();
                for (const est of this.estudiantes) {
                    storeEst.put(est);
                }

                // Documentos: no se vacía el almacén completo para no perder binarios (PDF/imagen)
                // que aún no se han cargado en memoria. Solo se eliminan los documentos borrados
                // y se escriben los que tienen su archivo disponible.
                const idsActuales = new Set(this.documentos.map(d => d.id));
                const reqKeys = storeDocs.getAllKeys();
                reqKeys.onsuccess = () => {
                    for (const key of reqKeys.result || []) {
                        if (!idsActuales.has(key)) storeDocs.delete(key);
                    }
                    for (const doc of this.documentos) {
                        const dataUrl = doc.dataUrl || this.archivosEnMemoria.get(doc.id) || '';
                        if (dataUrl) storeDocs.put({ ...doc, dataUrl });
                    }
                };
            };
        } catch (e) {}
    }

    cargarArchivosDesdeIndexedDB() {
        if (typeof window === 'undefined' || !window.indexedDB) return;
        try {
            const request = indexedDB.open(IDB_NAME, IDB_VERSION);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE_EST)) {
                    db.createObjectStore(IDB_STORE_EST, { keyPath: 'codigo' });
                }
                if (!db.objectStoreNames.contains(IDB_STORE_DOCS)) {
                    db.createObjectStore(IDB_STORE_DOCS, { keyPath: 'id' });
                }
            };
            request.onsuccess = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE_DOCS)) return;
                const tx = db.transaction(IDB_STORE_DOCS, 'readonly');
                const store = tx.objectStore(IDB_STORE_DOCS);
                const getAll = store.getAll();
                getAll.onsuccess = () => {
                    const guardados = getAll.result || [];
                    for (const item of guardados) {
                        if (item.dataUrl) {
                            this.archivosEnMemoria.set(item.id, item.dataUrl);
                            const docLocal = this.documentos.find(d => d.id === item.id);
                            if (docLocal && !docLocal.dataUrl) {
                                docLocal.dataUrl = item.dataUrl;
                            }
                        }
                    }
                };
            };
        } catch (e) {}
    }

    // =========================================================================
    // GESTIÓN DE ESTUDIANTES
    // =========================================================================
    previsualizarSiguienteCodigo() {
        const anio = new Date().getFullYear();
        let siguiente = Math.max(this.correlativo, this.calcularMaximoCorrelativo()) + 1;
        let candidato = `EST-${anio}-${String(siguiente).padStart(4, '0')}`;
        while (this.buscarPorCodigo(candidato)) {
            siguiente++;
            candidato = `EST-${anio}-${String(siguiente).padStart(4, '0')}`;
        }
        return { codigo: candidato, numero: siguiente };
    }

    obtenerTodos() {
        return [...this.estudiantes];
    }

    buscarPorCodigo(codigo) {
        if (!codigo) return null;
        const limpio = codigo.trim().toUpperCase();
        return this.estudiantes.find(e => e.codigo.toUpperCase() === limpio) || null;
    }

    buscarPorDNI(dni) {
        if (!dni) return null;
        const limpio = dni.trim();
        return this.estudiantes.find(e => e.dni === limpio) || null;
    }

    registrarEstudiante(datos, documentosAdjuntos = []) {
        const { codigo, numero } = this.previsualizarSiguienteCodigo();
        const ahora = new Date().toISOString();

        const nuevoEstudiante = {
            id: 'est-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
            codigo: codigo,
            dni: (datos.dni || '').trim(),
            nombres: this.formatearNombrePropio(datos.nombres),
            apellidos: this.formatearNombrePropio(datos.apellidos),
            nivel: datos.nivel === 'Secundaria' ? 'Secundaria' : 'Primaria',
            grado: parseInt(datos.grado, 10),
            seccion: (datos.seccion || 'A').trim().toUpperCase(),
            correoEstudiante: (datos.correoEstudiante || '').trim().toLowerCase(),
            telefonoEstudiante: (datos.telefonoEstudiante || '').trim(),
            parentescoApoderado: datos.parentescoApoderado || 'Apoderado / Tutor',
            nombresApoderado: this.formatearNombrePropio(datos.nombresApoderado),
            apellidosApoderado: this.formatearNombrePropio(datos.apellidosApoderado),
            telefonoApoderado: (datos.telefonoApoderado || '').trim(),
            correoApoderado: (datos.correoApoderado || '').trim().toLowerCase(),
            estado: datos.estado || (datos.modalidadIngreso && datos.modalidadIngreso.includes('Traslado') ? 'Trasladado' : 'Activo'),
            modalidadIngreso: datos.modalidadIngreso || 'Regular',
            colegioProcedencia: (datos.colegioProcedencia || '').trim(),
            observaciones: (datos.observaciones || '').trim(),
            fechaRegistro: ahora,
            fechaActualizacion: ahora
        };

        this.estudiantes.unshift(nuevoEstudiante);
        this.correlativo = numero;

        // Registrar cada documento escaneado subido durante la matrícula
        const sesion = this.obtenerSesionActual();
        const usuarioSubida = sesion ? sesion.nombreCompleto : 'Secretaría Académica';

        for (const doc of documentosAdjuntos) {
            this.registrarDocumento({
                codigoEstudiante: nuevoEstudiante.codigo,
                nombreEstudiante: `${nuevoEstudiante.apellidos}, ${nuevoEstudiante.nombres}`,
                ambito: doc.ambito || 'Interno',
                tipoDocumento: doc.tipoDocumento || 'Documento de Matrícula',
                esTraslado: Boolean(doc.esTraslado || doc.ambito === 'Externo'),
                colegioProcedencia: doc.colegioProcedencia || nuevoEstudiante.colegioProcedencia || 'Propia Institución Educativa',
                nombreArchivo: doc.nombreArchivo,
                mimeType: doc.mimeType,
                tamanoBytes: doc.tamanoBytes,
                dataUrl: doc.dataUrl,
                estadoVerificacion: 'Verificado',
                observaciones: doc.observaciones || 'Subido durante el proceso de matrícula.',
                subidoPor: usuarioSubida
            }, false);
        }

        this.persistir();
        return nuevoEstudiante;
    }

    actualizarEstudiante(codigoOriginal, datosActualizados) {
        const indice = this.estudiantes.findIndex(
            e => e.codigo.toUpperCase() === codigoOriginal.trim().toUpperCase()
        );
        if (indice === -1) {
            throw new Error('No se encontró al estudiante con el código indicado.');
        }

        const actual = this.estudiantes[indice];

        if (datosActualizados.dni && datosActualizados.dni.trim() !== actual.dni) {
            const duplicadoDni = this.estudiantes.find(
                (e, idx) => idx !== indice && e.dni && e.dni === datosActualizados.dni.trim()
            );
            if (duplicadoDni) {
                throw new Error(`El DNI ${datosActualizados.dni} ya está registrado en el estudiante ${duplicadoDni.codigo}.`);
            }
        }

        const actualizado = {
            ...actual,
            dni: datosActualizados.dni !== undefined ? datosActualizados.dni.trim() : actual.dni,
            nombres: datosActualizados.nombres ? this.formatearNombrePropio(datosActualizados.nombres) : actual.nombres,
            apellidos: datosActualizados.apellidos ? this.formatearNombrePropio(datosActualizados.apellidos) : actual.apellidos,
            nivel: datosActualizados.nivel || actual.nivel,
            grado: datosActualizados.grado !== undefined ? parseInt(datosActualizados.grado, 10) : actual.grado,
            seccion: datosActualizados.seccion ? datosActualizados.seccion.trim().toUpperCase() : actual.seccion,
            correoEstudiante: datosActualizados.correoEstudiante !== undefined
                ? datosActualizados.correoEstudiante.trim().toLowerCase()
                : actual.correoEstudiante,
            telefonoEstudiante: datosActualizados.telefonoEstudiante !== undefined
                ? datosActualizados.telefonoEstudiante.trim()
                : actual.telefonoEstudiante,
            parentescoApoderado: datosActualizados.parentescoApoderado || actual.parentescoApoderado,
            nombresApoderado: datosActualizados.nombresApoderado
                ? this.formatearNombrePropio(datosActualizados.nombresApoderado)
                : actual.nombresApoderado,
            apellidosApoderado: datosActualizados.apellidosApoderado
                ? this.formatearNombrePropio(datosActualizados.apellidosApoderado)
                : actual.apellidosApoderado,
            telefonoApoderado: datosActualizados.telefonoApoderado !== undefined
                ? datosActualizados.telefonoApoderado.trim()
                : actual.telefonoApoderado,
            correoApoderado: datosActualizados.correoApoderado !== undefined
                ? datosActualizados.correoApoderado.trim().toLowerCase()
                : actual.correoApoderado,
            estado: datosActualizados.estado || actual.estado,
            modalidadIngreso: datosActualizados.modalidadIngreso || actual.modalidadIngreso || 'Regular',
            colegioProcedencia: datosActualizados.colegioProcedencia !== undefined
                ? datosActualizados.colegioProcedencia.trim()
                : (actual.colegioProcedencia || ''),
            observaciones: datosActualizados.observaciones !== undefined
                ? datosActualizados.observaciones.trim()
                : actual.observaciones,
            fechaActualizacion: new Date().toISOString()
        };

        this.estudiantes[indice] = actualizado;

        // Actualizar nombre del estudiante en sus documentos asociados
        const nuevoNombreCompleto = `${actualizado.apellidos}, ${actualizado.nombres}`;
        for (const doc of this.documentos) {
            if (doc.codigoEstudiante === actualizado.codigo) {
                doc.nombreEstudiante = nuevoNombreCompleto;
            }
        }

        this.persistir();
        return actualizado;
    }

    eliminarEstudiante(codigo) {
        const limpio = codigo.trim().toUpperCase();
        const inicial = this.estudiantes.length;
        this.estudiantes = this.estudiantes.filter(e => e.codigo.toUpperCase() !== limpio);
        if (this.estudiantes.length !== inicial) {
            this.documentos = this.documentos.filter(d => d.codigoEstudiante.toUpperCase() !== limpio);
            this.persistir();
            return true;
        }
        return false;
    }

    // =========================================================================
    // GESTIÓN DE DOCUMENTOS ESCANEADOS (INTERNOS Y EXTERNOS / TRASLADOS)
    // =========================================================================
    obtenerTodosDocumentos() {
        return this.documentos.map(d => ({
            ...d,
            dataUrl: d.dataUrl || this.archivosEnMemoria.get(d.id) || ''
        }));
    }

    obtenerDocumentosPorEstudiante(codigoEstudiante) {
        if (!codigoEstudiante) return [];
        const limpio = codigoEstudiante.trim().toUpperCase();
        return this.obtenerTodosDocumentos().filter(
            d => (d.codigoEstudiante || '').toUpperCase() === limpio
        );
    }

    buscarDocumentoPorId(idDoc) {
        const doc = this.documentos.find(d => d.id === idDoc);
        if (!doc) return null;
        return {
            ...doc,
            dataUrl: doc.dataUrl || this.archivosEnMemoria.get(doc.id) || ''
        };
    }

    registrarDocumento(datosDoc, guardarInmediatamente = true) {
        const anio = new Date().getFullYear();
        this.correlativoDocs = Math.max(this.correlativoDocs, this.documentos.length) + 1;
        let idDoc = `DOC-${anio}-${String(this.correlativoDocs).padStart(4, '0')}`;
        while (this.documentos.some(d => d.id === idDoc)) {
            this.correlativoDocs++;
            idDoc = `DOC-${anio}-${String(this.correlativoDocs).padStart(4, '0')}`;
        }

        const est = this.buscarPorCodigo(datosDoc.codigoEstudiante);
        const nombreEst = est
            ? `${est.apellidos}, ${est.nombres}`
            : (datosDoc.nombreEstudiante || 'Estudiante General');

        const sesion = this.obtenerSesionActual();
        const nuevoDoc = {
            id: idDoc,
            codigoEstudiante: datosDoc.codigoEstudiante || 'GENERAL',
            nombreEstudiante: nombreEst,
            ambito: datosDoc.ambito === 'Externo' ? 'Externo' : 'Interno',
            tipoDocumento: datosDoc.tipoDocumento || 'Ficha / Constancia',
            esTraslado: Boolean(datosDoc.esTraslado),
            colegioProcedencia: (datosDoc.colegioProcedencia || (datosDoc.ambito === 'Externo' ? 'Otra I.E.' : 'Propia Institución Educativa')).trim(),
            nombreArchivo: datosDoc.nombreArchivo || 'documento_escaneado.pdf',
            mimeType: datosDoc.mimeType || 'application/pdf',
            tamanoBytes: Number(datosDoc.tamanoBytes) || 0,
            dataUrl: datosDoc.dataUrl || '',
            estadoVerificacion: datosDoc.estadoVerificacion || 'Verificado',
            observaciones: (datosDoc.observaciones || '').trim(),
            subidoPor: datosDoc.subidoPor || (sesion ? sesion.nombreCompleto : 'Administración'),
            fechaSubida: new Date().toISOString()
        };

        if (nuevoDoc.dataUrl) {
            this.archivosEnMemoria.set(nuevoDoc.id, nuevoDoc.dataUrl);
        }

        this.documentos.unshift(nuevoDoc);

        if (guardarInmediatamente) {
            this.persistir();
        }
        return nuevoDoc;
    }

    cambiarEstadoDocumento(idDoc, nuevoEstado) {
        const doc = this.documentos.find(d => d.id === idDoc);
        if (!doc) return null;
        doc.estadoVerificacion = nuevoEstado;
        this.persistir();
        return doc;
    }

    eliminarDocumento(idDoc) {
        const inicial = this.documentos.length;
        this.documentos = this.documentos.filter(d => d.id !== idDoc);
        this.archivosEnMemoria.delete(idDoc);
        if (this.documentos.length !== inicial) {
            this.persistir();
            return true;
        }
        return false;
    }

    restaurarSemilla() {
        this.estudiantes = [...DATOS_SEMILLA];
        this.correlativo = 5;
        this.documentos = construirDocumentosSemilla();
        this.correlativoDocs = 4;
        this.archivosEnMemoria.clear();
        for (const doc of this.documentos) {
            if (doc.dataUrl) this.archivosEnMemoria.set(doc.id, doc.dataUrl);
        }
        this.persistir();
        return this.estudiantes;
    }

    vaciarBaseDeDatos() {
        this.estudiantes = [];
        this.correlativo = 0;
        this.documentos = [];
        this.correlativoDocs = 0;
        this.archivosEnMemoria.clear();
        this.persistir();
    }

    importarRegistros(listaNuevos, modo = 'combinar') {
        if (modo === 'reemplazar') {
            this.estudiantes = [];
            this.correlativo = 0;
        }

        let insertados = 0;
        let actualizados = 0;

        for (const item of listaNuevos) {
            if (!item.nombres || !item.apellidos) continue;

            const existente = item.codigo
                ? this.buscarPorCodigo(item.codigo)
                : (item.dni ? this.buscarPorDNI(item.dni) : null);

            if (existente) {
                this.actualizarEstudiante(existente.codigo, item);
                actualizados++;
            } else {
                const { codigo, numero } = item.codigo && !this.buscarPorCodigo(item.codigo)
                    ? { codigo: item.codigo.toUpperCase(), numero: Math.max(this.correlativo, this.calcularMaximoCorrelativo() + 1) }
                    : this.previsualizarSiguienteCodigo();

                const ahora = new Date().toISOString();
                this.estudiantes.push({
                    id: 'est-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
                    codigo,
                    dni: (item.dni || '').trim(),
                    nombres: this.formatearNombrePropio(item.nombres),
                    apellidos: this.formatearNombrePropio(item.apellidos),
                    nivel: item.nivel === 'Secundaria' ? 'Secundaria' : 'Primaria',
                    grado: parseInt(item.grado, 10) || 1,
                    seccion: (item.seccion || 'A').trim().toUpperCase(),
                    correoEstudiante: (item.correoEstudiante || '').trim().toLowerCase(),
                    telefonoEstudiante: (item.telefonoEstudiante || '').trim(),
                    parentescoApoderado: item.parentescoApoderado || 'Apoderado / Tutor',
                    nombresApoderado: this.formatearNombrePropio(item.nombresApoderado || 'Por actualizar'),
                    apellidosApoderado: this.formatearNombrePropio(item.apellidosApoderado || 'Por actualizar'),
                    telefonoApoderado: (item.telefonoApoderado || item.contacto || '').trim(),
                    correoApoderado: (item.correoApoderado || '').trim().toLowerCase(),
                    estado: item.estado || 'Activo',
                    modalidadIngreso: item.modalidadIngreso || 'Regular',
                    colegioProcedencia: item.colegioProcedencia || '',
                    observaciones: (item.observaciones || '').trim(),
                    fechaRegistro: item.fechaRegistro || ahora,
                    fechaActualizacion: ahora
                });
                this.correlativo = Math.max(this.correlativo, numero, this.calcularMaximoCorrelativo());
                insertados++;
            }
        }

        this.persistir();
        return { insertados, actualizados, total: this.estudiantes.length };
    }

    formatearNombrePropio(texto) {
        if (!texto) return '';
        return texto
            .trim()
            .replace(/\s+/g, ' ')
            .split(' ')
            .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase())
            .join(' ');
    }
}

/**
 * Reglas de validación alineadas con la lógica institucional
 */
const ValidadorEscolar = {
    esNombreValido(texto) {
        if (!texto || texto.trim().length < 2) return false;
        return /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+$/.test(texto.trim());
    },

    esDNIValido(dni) {
        if (!dni || dni.trim() === '') return true;
        return /^\d{8}$/.test(dni.trim());
    },

    esTelefonoValido(tel) {
        if (!tel || tel.trim() === '') return false;
        const limpio = tel.replace(/[\s-]/g, '');
        return /^\d{9}$/.test(limpio);
    },

    esCorreoValido(correo) {
        if (!correo || correo.trim() === '') return false;
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim());
    },

    esArchivoEscaneadoValido(archivo) {
        if (!archivo) return false;
        const tiposPermitidos = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
        const ext = (archivo.name || '').split('.').pop().toLowerCase();
        const extPermitidas = ['pdf', 'png', 'jpg', 'jpeg'];
        return tiposPermitidos.includes(archivo.type) || extPermitidas.includes(ext);
    },

    obtenerGradosPorNivel(nivel) {
        return nivel === 'Primaria' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
    },

    obtenerSeccionesPorNivel(nivel) {
        return nivel === 'Primaria' ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D'];
    }
};

window.dbEscolar = new BaseDatosEscolar();
window.ValidadorEscolar = ValidadorEscolar;
