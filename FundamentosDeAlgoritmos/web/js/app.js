/**
 * Controlador Principal de Interfaz Administrativa
 * SGE - Sistema de Gestión Escolar (Login, Matrícula, Documentos Escaneados y Traslados)
 */

document.addEventListener('DOMContentLoaded', () => {
    const db = window.dbEscolar;
    const validador = window.ValidadorEscolar;
    const excel = window.ExcelServicio;

    let estudianteSeleccionadoEdicion = null;
    let estudianteActualModal = null;
    let documentosEnColaMatricula = [];
    let filtroAmbitoDocumentos = 'TODOS';

    const TITULOS_MODULOS = {
        dashboard: {
            titulo: 'Panel Principal Administrativo',
            subtitulo: 'Resumen general del padrón de estudiantes, documentos y accesos directos'
        },
        registrar: {
            titulo: 'Matricular Nuevo Estudiante',
            subtitulo: 'Ficha de matrícula con código único autogenerado y carga de documentos escaneados (PDF, PNG, JPG, JPEG)'
        },
        buscar: {
            titulo: 'Directorio y Búsqueda de Estudiantes',
            subtitulo: 'Consulte y filtre alumnos por código único, nombres, nivel, grado, sección o apoderado'
        },
        corregir: {
            titulo: 'Corregir o Actualizar Datos de Estudiante',
            subtitulo: 'Seleccione a un alumno para rectificar sus datos personales, aula, traslado o apoderado'
        },
        documentos: {
            titulo: 'Gestión de Documentos Internos, Externos y Traslados',
            subtitulo: 'Repositorio digital de expedientes escaneados en PDF, PNG, JPG y JPEG (Matrícula, Certificados y Traslados SIAGIE)'
        },
        basedatos: {
            titulo: 'Base de Datos y Exportación a Excel',
            subtitulo: 'Descargue el padrón y registro de documentos en formato oficial Microsoft Excel (.xlsx) o CSV'
        }
    };

    // =========================================================================
    // 1. SISTEMA DE LOGIN Y CONTROL DE SESIÓN ADMINISTRATIVA
    // =========================================================================
    const loginScreen = document.getElementById('loginScreen');
    const formLogin = document.getElementById('formLogin');
    const loginUsername = document.getElementById('loginUsername');
    const loginPassword = document.getElementById('loginPassword');
    const loginErrorBox = document.getElementById('loginErrorBox');
    const btnTogglePassword = document.getElementById('btnTogglePassword');

    function verificarEstadoSesion() {
        const sesion = db.obtenerSesionActual();
        if (sesion) {
            loginScreen.classList.add('hidden');
            document.getElementById('sessionUserInitials').textContent = sesion.iniciales || 'AD';
            document.getElementById('sessionUserName').textContent = sesion.nombreCompleto;
            document.getElementById('sessionUserRole').textContent = sesion.cargo;
        } else {
            loginScreen.classList.remove('hidden');
        }
    }

    // Botones de autocompletado rápido de cuentas administrativas en la pantalla de Login
    document.querySelectorAll('.demo-acc-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            loginUsername.value = btn.dataset.user;
            loginPassword.value = btn.dataset.pass;
            loginErrorBox.classList.add('hidden');
            mostrarNotificacion(`Credenciales de "${btn.dataset.user}" cargadas. Presione Ingresar.`, 'info');
        });
    });

    btnTogglePassword.addEventListener('click', () => {
        const esPass = loginPassword.type === 'password';
        loginPassword.type = esPass ? 'text' : 'password';
        btnTogglePassword.textContent = esPass ? 'Ocultar' : 'Ver';
    });

    formLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = db.iniciarSesion(loginUsername.value, loginPassword.value);
        if (!res.exito) {
            loginErrorBox.textContent = res.mensaje;
            loginErrorBox.classList.remove('hidden');
            return;
        }
        loginErrorBox.classList.add('hidden');
        loginPassword.value = '';
        verificarEstadoSesion();
        mostrarNotificacion(`Bienvenido(a), ${res.sesion.nombreCompleto} (${res.sesion.cargo})`, 'success');
    });

    document.getElementById('btnLogout').addEventListener('click', () => {
        db.cerrarSesion();
        verificarEstadoSesion();
        mostrarNotificacion('Sesión administrativa cerrada correctamente.', 'info');
    });

    // =========================================================================
    // 2. NAVEGACIÓN ENTRE SUBAPARTADOS
    // =========================================================================
    function cambiarSubapartado(tabId, codigoPreseleccionado = null) {
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabId);
        });

        document.querySelectorAll('.tab-panel').forEach(panel => {
            panel.classList.toggle('active', panel.id === `tab-${tabId}`);
        });

        const info = TITULOS_MODULOS[tabId] || TITULOS_MODULOS.dashboard;
        document.getElementById('pageTitle').textContent = info.titulo;
        document.getElementById('pageSubtitle').textContent = info.subtitulo;

        document.getElementById('sidebar').classList.remove('open');

        actualizarIndicadoresGlobales();
        if (tabId === 'dashboard') renderizarDashboard();
        if (tabId === 'registrar') {
            actualizarPrevisualizacionCodigo();
            renderizarColaDocumentosMatricula();
        }
        if (tabId === 'buscar') renderizarTablaBusqueda();
        if (tabId === 'corregir') {
            renderizarListaSelectorEdicion();
            if (codigoPreseleccionado) {
                cargarEstudianteEnEditor(codigoPreseleccionado);
            }
        }
        if (tabId === 'documentos') {
            poblarSelectorEstudiantesDocumentos(codigoPreseleccionado);
            renderizarModuloDocumentos();
        }
    }

    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => cambiarSubapartado(btn.dataset.tab));
    });

    document.querySelectorAll('[data-goto]').forEach(btn => {
        btn.addEventListener('click', () => cambiarSubapartado(btn.dataset.goto));
    });

    document.getElementById('btnToggleMenu').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });

    // =========================================================================
    // 3. SELECTORES DINÁMICOS DE NIVEL, GRADO Y SECCIÓN
    // =========================================================================
    function poblarGradosYSecciones(selectNivel, selectGrado, selectSeccion, gradoHint = null, seccionHint = null) {
        const nivel = selectNivel.value;
        const grados = validador.obtenerGradosPorNivel(nivel);
        const secciones = validador.obtenerSeccionesPorNivel(nivel);

        const valorGradoPrevio = selectGrado.value;
        const valorSeccionPrevia = selectSeccion.value;

        selectGrado.innerHTML = grados
            .map(g => `<option value="${g}">${g}° Grado de ${nivel}</option>`)
            .join('');

        selectSeccion.innerHTML = secciones
            .map(s => `<option value="${s}">Sección "${s}"</option>`)
            .join('');

        if (grados.includes(Number(valorGradoPrevio))) {
            selectGrado.value = valorGradoPrevio;
        }
        if (secciones.includes(valorSeccionPrevia)) {
            selectSeccion.value = valorSeccionPrevia;
        }

        if (gradoHint) {
            gradoHint.textContent = nivel === 'Primaria'
                ? 'En Primaria disponible de 1° a 6° grado.'
                : 'En Secundaria disponible de 1° a 5° grado.';
        }
        if (seccionHint) {
            seccionHint.textContent = nivel === 'Primaria'
                ? 'En Primaria secciones habilitadas: A, B y C.'
                : 'En Secundaria secciones habilitadas: A, B, C y D.';
        }
    }

    const regNivel = document.getElementById('regNivel');
    const regGrado = document.getElementById('regGrado');
    const regSeccion = document.getElementById('regSeccion');
    const regGradoHint = document.getElementById('regGradoHint');
    const regSeccionHint = document.getElementById('regSeccionHint');

    regNivel.addEventListener('change', () => {
        poblarGradosYSecciones(regNivel, regGrado, regSeccion, regGradoHint, regSeccionHint);
    });

    const editNivel = document.getElementById('editNivel');
    const editGrado = document.getElementById('editGrado');
    const editSeccion = document.getElementById('editSeccion');

    editNivel.addEventListener('change', () => {
        poblarGradosYSecciones(editNivel, editGrado, editSeccion);
    });

    poblarGradosYSecciones(regNivel, regGrado, regSeccion, regGradoHint, regSeccionHint);
    poblarGradosYSecciones(editNivel, editGrado, editSeccion);

    // Sincronizar modalidad de traslado en matrícula con el ámbito sugerido de documento
    const regModalidad = document.getElementById('regModalidad');
    const regDocAmbito = document.getElementById('regDocAmbito');
    const regDocTipo = document.getElementById('regDocTipo');

    regModalidad.addEventListener('change', () => {
        if (regModalidad.value.includes('Traslado')) {
            regDocAmbito.value = 'Externo';
            regDocTipo.value = 'Resolución de Traslado Externo (SIAGIE)';
        }
    });

    // =========================================================================
    // 4. INDICADORES Y PANEL PRINCIPAL (DASHBOARD)
    // =========================================================================
    function actualizarIndicadoresGlobales() {
        const todos = db.obtenerTodos();
        const docs = db.obtenerTodosDocumentos();
        const { codigo } = db.previsualizarSiguienteCodigo();

        document.getElementById('navTotalBadge').textContent = todos.length;
        document.getElementById('navDocsBadge').textContent = docs.length;
        document.getElementById('headerNextCode').textContent = codigo;
        document.getElementById('formPreviewCode').textContent = codigo;
    }

    function actualizarPrevisualizacionCodigo() {
        const { codigo } = db.previsualizarSiguienteCodigo();
        document.getElementById('formPreviewCode').textContent = codigo;
        document.getElementById('headerNextCode').textContent = codigo;
    }

    function renderizarDashboard() {
        const todos = db.obtenerTodos();
        const docs = db.obtenerTodosDocumentos();
        const primaria = todos.filter(e => e.nivel === 'Primaria');
        const secundaria = todos.filter(e => e.nivel === 'Secundaria');

        document.getElementById('statTotal').textContent = todos.length;
        document.getElementById('statPrimaria').textContent = primaria.length;
        document.getElementById('statSecundaria').textContent = secundaria.length;
        document.getElementById('statDocumentos').textContent = docs.length;

        const tbody = document.getElementById('dashboardRecentBody');
        const recientes = todos.slice(0, 5);

        if (recientes.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 24px; color:#64748b;">No hay estudiantes registrados todavía.</td></tr>`;
        } else {
            tbody.innerHTML = recientes.map(e => {
                const cantDocs = db.obtenerDocumentosPorEstudiante(e.codigo).length;
                const esTraslado = (e.modalidadIngreso || '').includes('Traslado') || e.estado === 'Trasladado';
                return `
                <tr>
                    <td>
                        <span class="code-chip">${escaparHtml(e.codigo)}</span>
                        ${esTraslado ? '<div><span class="traslado-pill">🔄 Traslado</span></div>' : ''}
                    </td>
                    <td>
                        <strong>${escaparHtml(e.apellidos)}, ${escaparHtml(e.nombres)}</strong>
                        <div style="font-size:0.78rem; color:#64748b;">${escaparHtml(e.correoEstudiante || 'Sin correo')}</div>
                    </td>
                    <td>
                        <span class="level-badge ${e.nivel === 'Primaria' ? 'level-primaria' : 'level-secundaria'}">
                            ${escaparHtml(e.nivel)} - ${e.grado}° "${escaparHtml(e.seccion)}"
                        </span>
                    </td>
                    <td>
                        <strong>${escaparHtml(e.nombresApoderado)} ${escaparHtml(e.apellidosApoderado)}</strong>
                        <div style="font-size:0.76rem; color:#64748b;">${escaparHtml(e.parentescoApoderado || 'Apoderado')} (${escaparHtml(e.telefonoApoderado || '-')})</div>
                    </td>
                    <td>
                        <span class="ambito-badge ${cantDocs > 0 ? 'ambito-interno' : 'ambito-externo'}">
                            📎 ${cantDocs} doc(s)
                        </span>
                    </td>
                    <td>
                        <div class="table-actions">
                            <button type="button" class="btn btn-outline btn-sm" data-ver-ficha="${escaparHtml(e.codigo)}">Ficha / Docs</button>
                            <button type="button" class="btn btn-primary btn-sm" data-ir-corregir="${escaparHtml(e.codigo)}">Corregir</button>
                        </div>
                    </td>
                </tr>
            `}).join('');
        }

        const total = Math.max(todos.length, 1);
        const contPrimaria = [1, 2, 3, 4, 5, 6].map(g => ({
            grado: `${g}° Primaria`,
            cantidad: primaria.filter(e => Number(e.grado) === g).length
        }));
        const contSecundaria = [1, 2, 3, 4, 5].map(g => ({
            grado: `${g}° Secund.`,
            cantidad: secundaria.filter(e => Number(e.grado) === g).length
        }));

        const distContainer = document.getElementById('levelDistributionContainer');
        distContainer.innerHTML = `
            <div class="dist-group">
                <h4>Nivel Primaria (${primaria.length} alumnos)</h4>
                <div class="dist-bars">
                    ${contPrimaria.map(item => `
                        <div class="dist-row">
                            <span class="dist-label">${item.grado}</span>
                            <div class="dist-track">
                                <div class="dist-fill primaria" style="width: ${Math.round((item.cantidad / total) * 100)}%"></div>
                            </div>
                            <span class="dist-count">${item.cantidad}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
            <div class="dist-group">
                <h4>Nivel Secundaria (${secundaria.length} alumnos)</h4>
                <div class="dist-bars">
                    ${contSecundaria.map(item => `
                        <div class="dist-row">
                            <span class="dist-label">${item.grado}</span>
                            <div class="dist-track">
                                <div class="dist-fill secundaria" style="width: ${Math.round((item.cantidad / total) * 100)}%"></div>
                            </div>
                            <span class="dist-count">${item.cantidad}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // =========================================================================
    // 5. SUBIDA DE DOCUMENTOS ESCANEADOS (PDF, PNG, JPG, JPEG) EN MATRÍCULA
    // =========================================================================
    const regDocFile = document.getElementById('regDocFile');
    const regDropzone = document.getElementById('regDropzone');
    const regStagedDocsList = document.getElementById('regStagedDocsList');

    function leerArchivoComoDataURL(archivo) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
            reader.readAsDataURL(archivo);
        });
    }

    async function agregarArchivosAColaMatricula(listaArchivos) {
        if (!listaArchivos || listaArchivos.length === 0) return;

        const ambitoElegido = document.getElementById('regDocAmbito').value;
        const tipoElegido = document.getElementById('regDocTipo').value;
        const colegioProc = document.getElementById('regColegioProcedencia').value.trim();

        for (const archivo of Array.from(listaArchivos)) {
            if (!validador.esArchivoEscaneadoValido(archivo)) {
                mostrarNotificacion(`Formato no permitido (${archivo.name}). Solo se admiten PDF, PNG, JPG y JPEG.`, 'error');
                continue;
            }

            try {
                const dataUrl = await leerArchivoComoDataURL(archivo);
                const ext = archivo.name.split('.').pop().toLowerCase();
                const mimeType = archivo.type || (ext === 'pdf' ? 'application/pdf' : `image/${ext === 'jpg' ? 'jpeg' : ext}`);
                const esTraslado = tipoElegido.toLowerCase().includes('traslado') ||
                                   tipoElegido.toLowerCase().includes('certificado') ||
                                   tipoElegido.toLowerCase().includes('vacante') ||
                                   ambitoElegido === 'Externo';

                documentosEnColaMatricula.push({
                    tempId: 'tmp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
                    ambito: ambitoElegido,
                    tipoDocumento: tipoElegido,
                    esTraslado: esTraslado,
                    colegioProcedencia: colegioProc || (ambitoElegido === 'Externo' ? 'I.E. Externa' : 'Propia Institución Educativa'),
                    nombreArchivo: archivo.name,
                    mimeType: mimeType,
                    tamanoBytes: archivo.size,
                    dataUrl: dataUrl
                });
            } catch (err) {
                mostrarNotificacion(`Error al procesar ${archivo.name}.`, 'error');
            }
        }

        regDocFile.value = '';
        renderizarColaDocumentosMatricula();
    }

    regDocFile.addEventListener('change', (e) => {
        agregarArchivosAColaMatricula(e.target.files);
    });

    regDropzone.addEventListener('click', () => regDocFile.click());

    regDropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        regDropzone.classList.add('dragover');
    });

    regDropzone.addEventListener('dragleave', () => {
        regDropzone.classList.remove('dragover');
    });

    regDropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        regDropzone.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files) {
            agregarArchivosAColaMatricula(e.dataTransfer.files);
        }
    });

    function renderizarColaDocumentosMatricula() {
        if (documentosEnColaMatricula.length === 0) {
            regStagedDocsList.innerHTML = '';
            return;
        }

        regStagedDocsList.innerHTML = documentosEnColaMatricula.map(doc => {
            const esPdf = (doc.mimeType || '').includes('pdf') || doc.nombreArchivo.toLowerCase().endsWith('.pdf');
            const kb = Math.max(1, Math.round((doc.tamanoBytes || 0) / 1024));
            return `
                <div class="staged-doc-item">
                    <div class="staged-doc-left">
                        <span class="doc-format-badge ${esPdf ? 'format-pdf' : 'format-img'}">
                            ${esPdf ? 'PDF' : 'IMG'}
                        </span>
                        <div class="staged-doc-info">
                            <strong>${escaparHtml(doc.nombreArchivo)}</strong>
                            <small>${escaparHtml(doc.ambito)} • ${escaparHtml(doc.tipoDocumento)} (${kb} KB)</small>
                        </div>
                    </div>
                    <button type="button" class="btn btn-danger-outline btn-sm" data-quitar-cola="${doc.tempId}">
                        Quitar
                    </button>
                </div>
            `;
        }).join('');
    }

    regStagedDocsList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-quitar-cola]');
        if (btn) {
            documentosEnColaMatricula = documentosEnColaMatricula.filter(d => d.tempId !== btn.dataset.quitarCola);
            renderizarColaDocumentosMatricula();
        }
    });

    // =========================================================================
    // 6. REGISTRO DE ESTUDIANTE Y VALIDACIÓN
    // =========================================================================
    const formRegistro = document.getElementById('formRegistroEstudiante');

    function validarDatosFormulario(datos, prefijoInput, codigoExcluido = null) {
        limpiarErroresInputs(prefijoInput);

        if (!validador.esNombreValido(datos.nombres)) {
            marcarErrorInput(`${prefijoInput}Nombres`, 'Ingrese los nombres válidos del estudiante (solo letras y espacios).');
            return false;
        }
        if (!validador.esNombreValido(datos.apellidos)) {
            marcarErrorInput(`${prefijoInput}Apellidos`, 'Ingrese los apellidos válidos del estudiante (solo letras y espacios).');
            return false;
        }
        if (datos.dni && !validador.esDNIValido(datos.dni)) {
            marcarErrorInput(`${prefijoInput}Dni`, 'El DNI debe contener exactamente 8 dígitos numéricos.');
            return false;
        }
        if (datos.dni) {
            const existenteDni = db.buscarPorDNI(datos.dni);
            if (existenteDni && existenteDni.codigo !== codigoExcluido) {
                marcarErrorInput(`${prefijoInput}Dni`, `El DNI ${datos.dni} ya pertenece al estudiante ${existenteDni.codigo}.`);
                return false;
            }
        }
        if (!validador.esCorreoValido(datos.correoEstudiante)) {
            marcarErrorInput(`${prefijoInput}CorreoEst`, 'Ingrese un correo electrónico válido para el estudiante.');
            return false;
        }
        if (!validador.esTelefonoValido(datos.telefonoEstudiante)) {
            marcarErrorInput(`${prefijoInput}TelefonoEst`, 'El teléfono del estudiante debe tener 9 dígitos numéricos.');
            return false;
        }
        if (!validador.esNombreValido(datos.nombresApoderado)) {
            marcarErrorInput(`${prefijoInput}NombresApo`, 'Ingrese los nombres del padre, madre o apoderado.');
            return false;
        }
        if (!validador.esNombreValido(datos.apellidosApoderado)) {
            marcarErrorInput(`${prefijoInput}ApellidosApo`, 'Ingrese los apellidos del padre, madre o apoderado.');
            return false;
        }
        if (!validador.esTelefonoValido(datos.telefonoApoderado)) {
            marcarErrorInput(`${prefijoInput}TelefonoApo`, 'El teléfono del apoderado debe tener 9 dígitos numéricos.');
            return false;
        }
        if (datos.correoApoderado && !validador.esCorreoValido(datos.correoApoderado)) {
            marcarErrorInput(`${prefijoInput}CorreoApo`, 'El correo electrónico del apoderado no tiene un formato válido.');
            return false;
        }

        return true;
    }

    function marcarErrorInput(idInput, mensaje) {
        const el = document.getElementById(idInput);
        if (el) {
            el.classList.add('input-error');
            el.focus();
        }
        mostrarNotificacion(mensaje, 'error');
    }

    function limpiarErroresInputs(prefijo) {
        document.querySelectorAll(`[id^="${prefijo}"]`).forEach(el => {
            el.classList.remove('input-error');
        });
    }

    formRegistro.addEventListener('submit', (e) => {
        e.preventDefault();

        const datos = {
            nombres: document.getElementById('regNombres').value,
            apellidos: document.getElementById('regApellidos').value,
            dni: document.getElementById('regDni').value,
            correoEstudiante: document.getElementById('regCorreoEst').value,
            telefonoEstudiante: document.getElementById('regTelefonoEst').value,
            nivel: document.getElementById('regNivel').value,
            grado: document.getElementById('regGrado').value,
            seccion: document.getElementById('regSeccion').value,
            modalidadIngreso: document.getElementById('regModalidad').value,
            colegioProcedencia: document.getElementById('regColegioProcedencia').value,
            parentescoApoderado: document.getElementById('regParentesco').value,
            nombresApoderado: document.getElementById('regNombresApo').value,
            apellidosApoderado: document.getElementById('regApellidosApo').value,
            telefonoApoderado: document.getElementById('regTelefonoApo').value,
            correoApoderado: document.getElementById('regCorreoApo').value,
            observaciones: document.getElementById('regObservaciones').value
        };

        if (!validarDatosFormulario(datos, 'reg')) return;

        const cantDocs = documentosEnColaMatricula.length;
        const creado = db.registrarEstudiante(datos, documentosEnColaMatricula);

        documentosEnColaMatricula = [];
        formRegistro.reset();
        poblarGradosYSecciones(regNivel, regGrado, regSeccion, regGradoHint, regSeccionHint);
        renderizarColaDocumentosMatricula();
        actualizarIndicadoresGlobales();

        mostrarNotificacion(
            `Matrícula registrada con Código Único: ${creado.codigo} (${cantDocs} documento(s) escaneado(s) archivado(s)).`,
            'success'
        );
        abrirModalFichaEstudiante(creado.codigo, true);
    });

    document.getElementById('btnLimpiarRegistro').addEventListener('click', () => {
        limpiarErroresInputs('reg');
        documentosEnColaMatricula = [];
        renderizarColaDocumentosMatricula();
        setTimeout(() => {
            poblarGradosYSecciones(regNivel, regGrado, regSeccion, regGradoHint, regSeccionHint);
            actualizarPrevisualizacionCodigo();
        }, 10);
    });

    // =========================================================================
    // 7. BÚSQUEDA Y FILTRADO AVANZADO DE ESTUDIANTES
    // =========================================================================
    function obtenerEstudiantesFiltrados() {
        const query = document.getElementById('searchQuery').value.trim().toLowerCase();
        const nivel = document.getElementById('filterNivel').value;
        const grado = document.getElementById('filterGrado').value;
        const seccion = document.getElementById('filterSeccion').value;
        const orden = document.getElementById('filterOrden').value;

        let lista = db.obtenerTodos().filter(e => {
            if (nivel !== 'TODOS' && e.nivel !== nivel) return false;
            if (grado !== 'TODOS' && String(e.grado) !== grado) return false;
            if (seccion !== 'TODOS' && e.seccion !== seccion) return false;

            if (query) {
                const textoBusqueda = [
                    e.codigo,
                    e.dni,
                    e.nombres,
                    e.apellidos,
                    `${e.nombres} ${e.apellidos}`,
                    `${e.apellidos} ${e.nombres}`,
                    e.correoEstudiante,
                    e.telefonoEstudiante,
                    e.nombresApoderado,
                    e.apellidosApoderado,
                    `${e.nombresApoderado} ${e.apellidosApoderado}`,
                    e.telefonoApoderado,
                    e.correoApoderado,
                    e.colegioProcedencia
                ].join(' ').toLowerCase();

                if (!textoBusqueda.includes(query)) return false;
            }
            return true;
        });

        if (orden === 'codigo') {
            lista.sort((a, b) => a.codigo.localeCompare(b.codigo));
        } else if (orden === 'apellidos') {
            lista.sort((a, b) => a.apellidos.localeCompare(b.apellidos));
        } else if (orden === 'aula') {
            lista.sort((a, b) => {
                const cmpNivel = a.nivel.localeCompare(b.nivel);
                if (cmpNivel !== 0) return cmpNivel;
                if (a.grado !== b.grado) return a.grado - b.grado;
                return a.seccion.localeCompare(b.seccion);
            });
        }

        return lista;
    }

    function renderizarTablaBusqueda() {
        const filtrados = obtenerEstudiantesFiltrados();
        const total = db.obtenerTodos().length;
        const tbody = document.getElementById('searchTableBody');
        const counter = document.getElementById('searchResultsCounter');

        counter.textContent = `Mostrando ${filtrados.length} de ${total} estudiantes registrados`;

        if (filtrados.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align:center; padding: 36px; color:#64748b;">
                        No se encontraron estudiantes con los criterios seleccionados.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtrados.map(e => {
            const docsEst = db.obtenerDocumentosPorEstudiante(e.codigo);
            const esTraslado = (e.modalidadIngreso || '').includes('Traslado') || e.estado === 'Trasladado';
            return `
            <tr>
                <td>
                    <span class="code-chip">${escaparHtml(e.codigo)}</span>
                    ${esTraslado ? '<div><span class="traslado-pill">🔄 Traslado</span></div>' : ''}
                </td>
                <td>${escaparHtml(e.dni || 'S/D')}</td>
                <td>
                    <strong>${escaparHtml(e.apellidos)}, ${escaparHtml(e.nombres)}</strong>
                    <div style="font-size:0.75rem; color:#64748b;">
                        ${escaparHtml(e.modalidadIngreso || 'Regular')}
                        ${e.colegioProcedencia ? ` • ${escaparHtml(e.colegioProcedencia)}` : ''}
                    </div>
                </td>
                <td>
                    <span class="level-badge ${e.nivel === 'Primaria' ? 'level-primaria' : 'level-secundaria'}">
                        ${escaparHtml(e.nivel)} - ${e.grado}° "${escaparHtml(e.seccion)}"
                    </span>
                </td>
                <td>
                    <div style="font-size:0.82rem;">📧 ${escaparHtml(e.correoEstudiante || '-')}</div>
                    <div style="font-size:0.82rem;">📱 ${escaparHtml(e.telefonoEstudiante || '-')}</div>
                </td>
                <td>
                    <strong>${escaparHtml(e.nombresApoderado)} ${escaparHtml(e.apellidosApoderado)}</strong>
                    <div style="font-size:0.76rem; color:#64748b;">${escaparHtml(e.parentescoApoderado)} • 📱 ${escaparHtml(e.telefonoApoderado)}</div>
                </td>
                <td>
                    <span class="ambito-badge ${docsEst.length > 0 ? 'ambito-interno' : 'ambito-externo'}">
                        📎 ${docsEst.length} archivo(s)
                    </span>
                </td>
                <td>
                    <div class="table-actions">
                        <button type="button" class="btn btn-outline btn-sm" data-ver-ficha="${escaparHtml(e.codigo)}">
                            Ficha / Docs
                        </button>
                        <button type="button" class="btn btn-primary btn-sm" data-ir-corregir="${escaparHtml(e.codigo)}">
                            Corregir
                        </button>
                    </div>
                </td>
            </tr>
        `}).join('');
    }

    ['searchQuery', 'filterNivel', 'filterGrado', 'filterSeccion', 'filterOrden'].forEach(id => {
        const el = document.getElementById(id);
        el.addEventListener('input', renderizarTablaBusqueda);
        el.addEventListener('change', renderizarTablaBusqueda);
    });

    document.getElementById('btnResetFilters').addEventListener('click', () => {
        document.getElementById('searchQuery').value = '';
        document.getElementById('filterNivel').value = 'TODOS';
        document.getElementById('filterGrado').value = 'TODOS';
        document.getElementById('filterSeccion').value = 'TODOS';
        document.getElementById('filterOrden').value = 'recientes';
        renderizarTablaBusqueda();
    });

    document.getElementById('btnExportFilteredExcel').addEventListener('click', () => {
        const filtrados = obtenerEstudiantesFiltrados();
        if (filtrados.length === 0) {
            mostrarNotificacion('No hay estudiantes en el filtro actual para exportar.', 'error');
            return;
        }
        excel.exportarExcelXLSX(filtrados, `Reporte_Filtrado_Estudiantes_IE.xlsx`);
        mostrarNotificacion(`Se exportaron ${filtrados.length} registros a Excel (.xlsx).`, 'success');
    });

    // =========================================================================
    // 8. SUBAPARTADO: CORREGIR / MODIFICAR DATOS DE ESTUDIANTE
    // =========================================================================
    const editSearchInput = document.getElementById('editSearchInput');
    const editStudentList = document.getElementById('editStudentList');
    const formCorregir = document.getElementById('formCorregirEstudiante');
    const editEmptyState = document.getElementById('editEmptyState');

    function renderizarListaSelectorEdicion() {
        const filtro = editSearchInput.value.trim().toLowerCase();
        const todos = db.obtenerTodos().filter(e => {
            if (!filtro) return true;
            return [
                e.codigo,
                e.dni,
                e.nombres,
                e.apellidos,
                `${e.nombres} ${e.apellidos}`,
                `${e.apellidos} ${e.nombres}`
            ].join(' ').toLowerCase().includes(filtro);
        });

        if (todos.length === 0) {
            editStudentList.innerHTML = `<div style="padding:18px; text-align:center; color:#64748b; font-size:0.85rem;">No se encontraron estudiantes con ese criterio.</div>`;
            return;
        }

        editStudentList.innerHTML = todos.map(e => {
            const activo = estudianteSeleccionadoEdicion === e.codigo ? 'selected' : '';
            return `
                <button type="button" class="selector-item ${activo}" data-select-edit="${escaparHtml(e.codigo)}">
                    <div class="selector-item-top">
                        <span class="code-chip">${escaparHtml(e.codigo)}</span>
                        <span class="level-badge ${e.nivel === 'Primaria' ? 'level-primaria' : 'level-secundaria'}">
                            ${e.nivel === 'Primaria' ? 'Prim.' : 'Sec.'} ${e.grado}° "${escaparHtml(e.seccion)}"
                        </span>
                    </div>
                    <strong>${escaparHtml(e.apellidos)}, ${escaparHtml(e.nombres)}</strong>
                    <small>Apoderado: ${escaparHtml(e.nombresApoderado)} ${escaparHtml(e.apellidosApoderado)} (${escaparHtml(e.telefonoApoderado)})</small>
                </button>
            `;
        }).join('');
    }

    editSearchInput.addEventListener('input', renderizarListaSelectorEdicion);

    editStudentList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-select-edit]');
        if (btn) {
            cargarEstudianteEnEditor(btn.dataset.selectEdit);
        }
    });

    function cargarEstudianteEnEditor(codigo) {
        const est = db.buscarPorCodigo(codigo);
        if (!est) return;

        estudianteSeleccionadoEdicion = est.codigo;
        limpiarErroresInputs('edit');

        editEmptyState.classList.add('hidden');
        formCorregir.classList.remove('hidden');

        document.getElementById('editCodigoOriginal').value = est.codigo;
        document.getElementById('editBannerCode').textContent = `CÓDIGO ÚNICO: ${est.codigo}`;
        document.getElementById('editBannerName').textContent = `${est.nombres} ${est.apellidos}`;
        const fechaMod = est.fechaActualizacion
            ? new Date(est.fechaActualizacion).toLocaleString('es-PE')
            : 'Sin modificaciones previas';
        document.getElementById('editBannerTimestamp').textContent = `Última actualización: ${fechaMod}`;

        document.getElementById('editNombres').value = est.nombres || '';
        document.getElementById('editApellidos').value = est.apellidos || '';
        document.getElementById('editDni').value = est.dni || '';
        document.getElementById('editCorreoEst').value = est.correoEstudiante || '';
        document.getElementById('editTelefonoEst').value = est.telefonoEstudiante || '';
        document.getElementById('editEstado').value = est.estado || 'Activo';

        editNivel.value = est.nivel || 'Primaria';
        poblarGradosYSecciones(editNivel, editGrado, editSeccion);
        editGrado.value = String(est.grado || 1);
        editSeccion.value = est.seccion || 'A';

        document.getElementById('editModalidad').value = est.modalidadIngreso || 'Regular';
        document.getElementById('editColegioProcedencia').value = est.colegioProcedencia || '';

        document.getElementById('editParentesco').value = est.parentescoApoderado || 'Apoderado / Tutor';
        document.getElementById('editNombresApo').value = est.nombresApoderado || '';
        document.getElementById('editApellidosApo').value = est.apellidosApoderado || '';
        document.getElementById('editTelefonoApo').value = est.telefonoApoderado || '';
        document.getElementById('editCorreoApo').value = est.correoApoderado || '';
        document.getElementById('editObservaciones').value = est.observaciones || '';

        renderizarDocumentosEdicion();
        renderizarListaSelectorEdicion();
    }

    // -------------------------------------------------------------------------
    // Documentos del expediente dentro de la edición de matrícula
    // -------------------------------------------------------------------------
    const editDocsList = document.getElementById('editDocsList');
    const editDocFile = document.getElementById('editDocFile');
    const editDocAmbito = document.getElementById('editDocAmbito');
    const editDocTipo = document.getElementById('editDocTipo');

    function renderizarDocumentosEdicion() {
        if (!estudianteSeleccionadoEdicion) {
            editDocsList.innerHTML = '';
            return;
        }
        const docs = db.obtenerDocumentosPorEstudiante(estudianteSeleccionadoEdicion);
        if (docs.length === 0) {
            editDocsList.innerHTML = `<div class="edit-docs-empty">Este estudiante aún no tiene documentos escaneados en su expediente.</div>`;
            return;
        }
        editDocsList.innerHTML = docs.map(d => {
            const esPdf = (d.mimeType || '').includes('pdf') || (d.nombreArchivo || '').toLowerCase().endsWith('.pdf');
            const kb = Math.max(1, Math.round((d.tamanoBytes || 0) / 1024));
            return `
                <div class="edit-doc-row ${d.ambito === 'Externo' ? 'externo' : ''}">
                    <div class="edit-doc-row-info">
                        <span class="doc-format-badge ${esPdf ? 'format-pdf' : 'format-img'}">${esPdf ? 'PDF' : 'IMG'}</span>
                        <div>
                            <strong>${escaparHtml(d.tipoDocumento)}</strong>
                            <small>${escaparHtml(d.id)} • ${escaparHtml(d.ambito)}${d.esTraslado ? ' • Traslado' : ''} • ${escaparHtml(d.nombreArchivo)} (${kb} KB)</small>
                        </div>
                    </div>
                    <div class="table-actions">
                        <button type="button" class="btn btn-outline btn-sm" data-ver-doc="${escaparHtml(d.id)}">Ver</button>
                        <button type="button" class="btn btn-danger-outline btn-sm" data-eliminar-doc="${escaparHtml(d.id)}">Eliminar</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    editDocTipo.addEventListener('change', () => {
        const t = editDocTipo.value.toLowerCase();
        if (t.includes('traslado') || t.includes('vacante')) {
            editDocAmbito.value = 'Externo';
        }
    });

    document.getElementById('btnEditAddDocs').addEventListener('click', async () => {
        if (!estudianteSeleccionadoEdicion) return;
        const archivos = Array.from(editDocFile.files || []);
        if (archivos.length === 0) {
            mostrarNotificacion('Seleccione al menos un archivo PDF, PNG, JPG o JPEG para adjuntar.', 'error');
            return;
        }

        const est = db.buscarPorCodigo(estudianteSeleccionadoEdicion);
        const ambito = editDocAmbito.value;
        const tipoDoc = editDocTipo.value;
        const tl = tipoDoc.toLowerCase();
        const esTraslado = ambito === 'Externo' || tl.includes('traslado') || tl.includes('vacante');
        let agregados = 0;

        for (const archivo of archivos) {
            if (!validador.esArchivoEscaneadoValido(archivo)) {
                mostrarNotificacion(`Formato no permitido (${archivo.name}). Solo PDF, PNG, JPG y JPEG.`, 'error');
                continue;
            }
            try {
                const dataUrl = await leerArchivoComoDataURL(archivo);
                const ext = archivo.name.split('.').pop().toLowerCase();
                db.registrarDocumento({
                    codigoEstudiante: est.codigo,
                    ambito,
                    tipoDocumento: tipoDoc,
                    esTraslado,
                    colegioProcedencia: ambito === 'Externo'
                        ? (est.colegioProcedencia || 'Otra I.E.')
                        : 'Propia Institución Educativa',
                    nombreArchivo: archivo.name,
                    mimeType: archivo.type || (ext === 'pdf' ? 'application/pdf' : `image/${ext === 'jpg' ? 'jpeg' : ext}`),
                    tamanoBytes: archivo.size,
                    dataUrl,
                    observaciones: 'Agregado desde la edición de matrícula.'
                });
                agregados++;
            } catch (err) {
                mostrarNotificacion(`No se pudo leer ${archivo.name}.`, 'error');
            }
        }

        editDocFile.value = '';
        if (agregados > 0) {
            refrescarVistasDocumentos();
            mostrarNotificacion(`${agregados} documento(s) agregado(s) al expediente de ${est.codigo}.`, 'success');
        }
    });

    function refrescarVistasDocumentos() {
        actualizarIndicadoresGlobales();
        renderizarDocumentosEdicion();
        renderizarModuloDocumentos();
        if (document.getElementById('tab-buscar').classList.contains('active')) renderizarTablaBusqueda();
        if (document.getElementById('tab-dashboard').classList.contains('active')) renderizarDashboard();
    }

    formCorregir.addEventListener('submit', (e) => {
        e.preventDefault();
        const codigoOriginal = document.getElementById('editCodigoOriginal').value;
        if (!codigoOriginal) return;

        const datosActualizados = {
            nombres: document.getElementById('editNombres').value,
            apellidos: document.getElementById('editApellidos').value,
            dni: document.getElementById('editDni').value,
            correoEstudiante: document.getElementById('editCorreoEst').value,
            telefonoEstudiante: document.getElementById('editTelefonoEst').value,
            estado: document.getElementById('editEstado').value,
            nivel: document.getElementById('editNivel').value,
            grado: document.getElementById('editGrado').value,
            seccion: document.getElementById('editSeccion').value,
            modalidadIngreso: document.getElementById('editModalidad').value,
            colegioProcedencia: document.getElementById('editColegioProcedencia').value,
            parentescoApoderado: document.getElementById('editParentesco').value,
            nombresApoderado: document.getElementById('editNombresApo').value,
            apellidosApoderado: document.getElementById('editApellidosApo').value,
            telefonoApoderado: document.getElementById('editTelefonoApo').value,
            correoApoderado: document.getElementById('editCorreoApo').value,
            observaciones: document.getElementById('editObservaciones').value
        };

        if (!validarDatosFormulario(datosActualizados, 'edit', codigoOriginal)) return;

        try {
            const actualizado = db.actualizarEstudiante(codigoOriginal, datosActualizados);
            cargarEstudianteEnEditor(actualizado.codigo);
            actualizarIndicadoresGlobales();
            mostrarNotificacion(`Datos de ${actualizado.nombres} ${actualizado.apellidos} (${actualizado.codigo}) corregidos exitosamente.`, 'success');
        } catch (err) {
            mostrarNotificacion(err.message, 'error');
        }
    });

    document.getElementById('btnCancelEdit').addEventListener('click', () => {
        if (estudianteSeleccionadoEdicion) {
            cargarEstudianteEnEditor(estudianteSeleccionadoEdicion);
            mostrarNotificacion('Se restauraron los valores actuales del estudiante.', 'info');
        }
    });

    document.getElementById('btnViewCardFromEdit').addEventListener('click', () => {
        if (estudianteSeleccionadoEdicion) {
            abrirModalFichaEstudiante(estudianteSeleccionadoEdicion);
        }
    });

    document.getElementById('btnDeleteStudent').addEventListener('click', () => {
        if (!estudianteSeleccionadoEdicion) return;
        const est = db.buscarPorCodigo(estudianteSeleccionadoEdicion);
        if (!est) return;

        const confirmar = window.confirm(
            `¿Está seguro de eliminar el registro del estudiante ${est.nombres} ${est.apellidos} (${est.codigo})?\n\nEsta acción quitará al estudiante y sus documentos del padrón.`
        );
        if (confirmar) {
            db.eliminarEstudiante(est.codigo);
            estudianteSeleccionadoEdicion = null;
            formCorregir.classList.add('hidden');
            editEmptyState.classList.remove('hidden');
            renderizarListaSelectorEdicion();
            actualizarIndicadoresGlobales();
            mostrarNotificacion(`Registro ${est.codigo} eliminado correctamente.`, 'success');
        }
    });

    // =========================================================================
    // 9. SUBAPARTADO: DOCUMENTOS INTERNOS, EXTERNOS Y TRASLADOS
    // =========================================================================
    const docSelectEstudiante = document.getElementById('docSelectEstudiante');
    const docSelectAmbito = document.getElementById('docSelectAmbito');
    const docSelectTipo = document.getElementById('docSelectTipo');
    const docCheckTraslado = document.getElementById('docCheckTraslado');
    const formSubirDocRepo = document.getElementById('formSubirDocumentoRepositorio');

    function poblarSelectorEstudiantesDocumentos(codigoPreseleccionado = null) {
        const todos = db.obtenerTodos();
        if (todos.length === 0) {
            docSelectEstudiante.innerHTML = `<option value="">-- Primero registre un estudiante --</option>`;
            return;
        }
        docSelectEstudiante.innerHTML = todos
            .map(e => `<option value="${escaparHtml(e.codigo)}">${escaparHtml(e.codigo)} - ${escaparHtml(e.apellidos)}, ${escaparHtml(e.nombres)} (${e.nivel} ${e.grado}°${e.seccion})</option>`)
            .join('');

        if (codigoPreseleccionado && db.buscarPorCodigo(codigoPreseleccionado)) {
            docSelectEstudiante.value = codigoPreseleccionado;
        }
    }

    docSelectTipo.addEventListener('change', () => {
        const t = docSelectTipo.value.toLowerCase();
        if (t.includes('traslado') || t.includes('vacante') || t.includes('origen') || t.includes('procedencia')) {
            docSelectAmbito.value = 'Externo';
            docCheckTraslado.checked = true;
        }
    });

    docSelectAmbito.addEventListener('change', () => {
        if (docSelectAmbito.value === 'Externo') {
            docCheckTraslado.checked = true;
        }
    });

    formSubirDocRepo.addEventListener('submit', async (e) => {
        e.preventDefault();
        const codigoEst = docSelectEstudiante.value;
        const fileInput = document.getElementById('docInputArchivo');

        if (!codigoEst) {
            mostrarNotificacion('Seleccione un estudiante para asociar el documento.', 'error');
            return;
        }
        if (!fileInput.files || fileInput.files.length === 0) {
            mostrarNotificacion('Seleccione un archivo escaneado en formato PDF, PNG, JPG o JPEG.', 'error');
            return;
        }

        const archivo = fileInput.files[0];
        if (!validador.esArchivoEscaneadoValido(archivo)) {
            mostrarNotificacion('Formato inválido. Solo se aceptan archivos PDF, PNG, JPG y JPEG.', 'error');
            return;
        }

        try {
            const dataUrl = await leerArchivoComoDataURL(archivo);
            const ext = archivo.name.split('.').pop().toLowerCase();
            const mimeType = archivo.type || (ext === 'pdf' ? 'application/pdf' : `image/${ext === 'jpg' ? 'jpeg' : ext}`);
            const ambito = docSelectAmbito.value;
            const tipoDoc = docSelectTipo.value;
            const esTraslado = docCheckTraslado.checked || tipoDoc.toLowerCase().includes('traslado');
            const procedencia = document.getElementById('docInputProcedencia').value.trim();

            const nuevoDoc = db.registrarDocumento({
                codigoEstudiante: codigoEst,
                ambito: ambito,
                tipoDocumento: tipoDoc,
                esTraslado: esTraslado,
                colegioProcedencia: procedencia || (ambito === 'Externo' ? 'Otra I.E.' : 'Propia Institución Educativa'),
                nombreArchivo: archivo.name,
                mimeType: mimeType,
                tamanoBytes: archivo.size,
                dataUrl: dataUrl,
                observaciones: document.getElementById('docInputObservaciones').value
            });

            formSubirDocRepo.reset();
            poblarSelectorEstudiantesDocumentos(codigoEst);
            actualizarIndicadoresGlobales();
            renderizarModuloDocumentos();
            mostrarNotificacion(`Documento ${nuevoDoc.id} (${nuevoDoc.nombreArchivo}) digitalizado y archivado.`, 'success');
        } catch (err) {
            mostrarNotificacion('Error al leer el archivo escaneado.', 'error');
        }
    });

    document.querySelectorAll('.scope-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.scope-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filtroAmbitoDocumentos = btn.dataset.docScope;
            renderizarModuloDocumentos();
        });
    });

    document.getElementById('docSearchInput').addEventListener('input', renderizarModuloDocumentos);
    document.getElementById('docFormatFilter').addEventListener('change', renderizarModuloDocumentos);

    function renderizarModuloDocumentos() {
        const todosDocs = db.obtenerTodosDocumentos();
        const internos = todosDocs.filter(d => d.ambito === 'Interno');
        const externos = todosDocs.filter(d => d.ambito === 'Externo');
        const traslados = todosDocs.filter(d => d.esTraslado);

        document.getElementById('docStatTotal').textContent = todosDocs.length;
        document.getElementById('docStatInternos').textContent = internos.length;
        document.getElementById('docStatExternos').textContent = externos.length;
        document.getElementById('docStatTraslados').textContent = traslados.length;

        const query = document.getElementById('docSearchInput').value.trim().toLowerCase();
        const formato = document.getElementById('docFormatFilter').value;

        const filtrados = todosDocs.filter(d => {
            if (filtroAmbitoDocumentos === 'Interno' && d.ambito !== 'Interno') return false;
            if (filtroAmbitoDocumentos === 'Externo' && d.ambito !== 'Externo') return false;
            if (filtroAmbitoDocumentos === 'TRASLADOS' && !d.esTraslado) return false;

            const esPdf = (d.mimeType || '').includes('pdf') || (d.nombreArchivo || '').toLowerCase().endsWith('.pdf');
            if (formato === 'PDF' && !esPdf) return false;
            if (formato === 'IMAGEN' && esPdf) return false;

            if (query) {
                const texto = [
                    d.id,
                    d.codigoEstudiante,
                    d.nombreEstudiante,
                    d.tipoDocumento,
                    d.colegioProcedencia,
                    d.nombreArchivo,
                    d.observaciones
                ].join(' ').toLowerCase();
                if (!texto.includes(query)) return false;
            }
            return true;
        });

        const tbody = document.getElementById('documentsTableBody');
        if (filtrados.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align:center; padding: 34px; color:#64748b;">
                        No se encontraron documentos escaneados con los filtros actuales.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtrados.map(d => {
            const esPdf = (d.mimeType || '').includes('pdf') || (d.nombreArchivo || '').toLowerCase().endsWith('.pdf');
            return `
                <tr>
                    <td><span class="code-chip">${escaparHtml(d.id)}</span></td>
                    <td>
                        <strong>${escaparHtml(d.nombreEstudiante)}</strong>
                        <div style="font-size:0.75rem; color:#1b6e33; font-family:Consolas,monospace;">${escaparHtml(d.codigoEstudiante)}</div>
                    </td>
                    <td>
                        <span class="ambito-badge ${d.ambito === 'Interno' ? 'ambito-interno' : 'ambito-externo'}">
                            ${d.ambito === 'Interno' ? '🏛️ Interno' : '🌐 Externo'}
                        </span>
                        ${d.esTraslado ? '<div><span class="traslado-pill">🔄 Traslado Escolar</span></div>' : ''}
                    </td>
                    <td>
                        <strong>${escaparHtml(d.tipoDocumento)}</strong>
                        <div style="font-size:0.75rem; color:#64748b;">${escaparHtml(d.observaciones || '')}</div>
                    </td>
                    <td>${escaparHtml(d.colegioProcedencia || 'Propia I.E.')}</td>
                    <td>
                        <span class="doc-format-badge ${esPdf ? 'format-pdf' : 'format-img'}">${esPdf ? 'PDF' : 'PNG/JPG'}</span>
                        <span style="font-size:0.82rem; margin-left:4px;">${escaparHtml(d.nombreArchivo)}</span>
                    </td>
                    <td>
                        <span class="level-badge level-primaria">${escaparHtml(d.estadoVerificacion || 'Verificado')}</span>
                    </td>
                    <td>
                        <div class="table-actions">
                            <button type="button" class="btn btn-primary btn-sm" data-ver-doc="${escaparHtml(d.id)}">
                                Ver Escaneo
                            </button>
                            <button type="button" class="btn btn-danger-outline btn-sm" data-eliminar-doc="${escaparHtml(d.id)}">
                                ✕
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // =========================================================================
    // 10. VISOR INTEGRADO DE DOCUMENTOS ESCANEADOS (PDF, PNG, JPG, JPEG)
    // =========================================================================
    const docViewerModal = document.getElementById('documentViewerModal');

    function abrirVisorDocumento(idDoc) {
        const doc = db.buscarDocumentoPorId(idDoc);
        if (!doc) {
            mostrarNotificacion('No se encontró el documento solicitado.', 'error');
            return;
        }

        document.getElementById('viewerDocBadge').textContent =
            `${doc.id} • DOCUMENTO ${doc.ambito.toUpperCase()} ${doc.esTraslado ? '(EXPEDIENTE DE TRASLADO)' : ''}`;
        document.getElementById('viewerDocTitle').textContent = `${doc.tipoDocumento} — ${doc.nombreEstudiante}`;

        const esPdf = (doc.mimeType || '').includes('pdf') || (doc.nombreArchivo || '').toLowerCase().endsWith('.pdf');
        const viewerBody = document.getElementById('viewerDocBody');

        let previewHtml = '';
        if (!doc.dataUrl) {
            previewHtml = `<div style="color:#fff; padding:40px; text-align:center;">Vista previa no disponible para este registro.</div>`;
        } else if (esPdf) {
            previewHtml = `<iframe src="${doc.dataUrl}" title="${escaparHtml(doc.nombreArchivo)}"></iframe>`;
        } else {
            previewHtml = `<img src="${doc.dataUrl}" alt="${escaparHtml(doc.nombreArchivo)}">`;
        }

        viewerBody.innerHTML = `
            <div class="viewer-meta-bar">
                <div><strong>Estudiante:</strong> ${escaparHtml(doc.nombreEstudiante)} (${escaparHtml(doc.codigoEstudiante)})</div>
                <div><strong>Clasificación:</strong> ${escaparHtml(doc.ambito)} ${doc.esTraslado ? '• Traslado Escolar' : ''}</div>
                <div><strong>I.E. Procedencia:</strong> ${escaparHtml(doc.colegioProcedencia || 'Propia I.E.')}</div>
                <div><strong>Archivo:</strong> ${escaparHtml(doc.nombreArchivo)}</div>
                <div><strong>Subido por:</strong> ${escaparHtml(doc.subidoPor || 'Administración')}</div>
            </div>
            <div class="viewer-canvas-box">
                ${previewHtml}
            </div>
        `;

        const btnDownload = document.getElementById('btnDownloadScannedDoc');
        if (doc.dataUrl) {
            btnDownload.href = doc.dataUrl;
            btnDownload.download = doc.nombreArchivo || `${doc.id}.png`;
            btnDownload.classList.remove('hidden');
        } else {
            btnDownload.classList.add('hidden');
        }

        docViewerModal.classList.remove('hidden');
    }

    document.getElementById('btnCloseDocViewer').addEventListener('click', () => {
        docViewerModal.classList.add('hidden');
    });
    document.getElementById('btnCloseDocViewerFooter').addEventListener('click', () => {
        docViewerModal.classList.add('hidden');
    });
    docViewerModal.addEventListener('click', (e) => {
        if (e.target === docViewerModal) docViewerModal.classList.add('hidden');
    });

    // =========================================================================
    // 11. MODAL DE FICHA DE MATRÍCULA E IMPRESIÓN (CON DOCUMENTOS ADJUNTOS)
    // =========================================================================
    const studentModal = document.getElementById('studentModal');

    function abrirModalFichaEstudiante(codigo, recienRegistrado = false) {
        const est = db.buscarPorCodigo(codigo);
        if (!est) return;

        estudianteActualModal = est.codigo;
        const docsEst = db.obtenerDocumentosPorEstudiante(est.codigo);

        document.getElementById('modalStudentTitle').textContent = recienRegistrado
            ? `¡Matrícula Completada! Código Único: ${est.codigo}`
            : `Ficha Oficial de Matrícula: ${est.codigo}`;

        const listaDocsHtml = docsEst.length === 0
            ? `<div style="font-size:0.84rem; color:#64748b;">No tiene documentos escaneados adjuntos todavía.</div>`
            : docsEst.map(d => {
                const esPdf = (d.mimeType || '').includes('pdf') || (d.nombreArchivo || '').toLowerCase().endsWith('.pdf');
                return `
                    <div style="display:flex; align-items:center; justify-content:space-between; background:#fff; border:1px solid #cbd5e1; border-radius:6px; padding:8px 12px; margin-top:6px;">
                        <div>
                            <span class="doc-format-badge ${esPdf ? 'format-pdf' : 'format-img'}">${esPdf ? 'PDF' : 'IMG'}</span>
                            <strong style="font-size:0.85rem; margin-left:6px;">${escaparHtml(d.tipoDocumento)}</strong>
                            <small style="color:#64748b; margin-left:6px;">(${escaparHtml(d.ambito)} - ${escaparHtml(d.nombreArchivo)})</small>
                        </div>
                        <button type="button" class="btn btn-primary btn-sm" data-ver-doc="${escaparHtml(d.id)}">
                            Ver Escaneo
                        </button>
                    </div>
                `;
            }).join('');

        document.getElementById('modalStudentContent').innerHTML = `
            <div class="ficha-grid">
                <div class="ficha-box">
                    <span>Código Único de Estudiante</span>
                    <strong style="font-family:Consolas,monospace; color:#1b6e33; font-size:1.1rem;">${escaparHtml(est.codigo)}</strong>
                </div>
                <div class="ficha-box">
                    <span>DNI / Documento</span>
                    <strong>${escaparHtml(est.dni || 'No registrado')}</strong>
                </div>
                <div class="ficha-box full">
                    <span>Apellidos y Nombres del Estudiante</span>
                    <strong>${escaparHtml(est.apellidos)}, ${escaparHtml(est.nombres)}</strong>
                </div>
                <div class="ficha-box">
                    <span>Nivel, Grado y Sección</span>
                    <strong>${escaparHtml(est.nivel)} — ${est.grado}° Grado "${escaparHtml(est.seccion)}"</strong>
                </div>
                <div class="ficha-box">
                    <span>Modalidad de Ingreso / Traslado</span>
                    <strong>${escaparHtml(est.modalidadIngreso || 'Regular')} ${est.colegioProcedencia ? `(${escaparHtml(est.colegioProcedencia)})` : ''}</strong>
                </div>
                <div class="ficha-box">
                    <span>Correo Electrónico del Estudiante</span>
                    <strong>${escaparHtml(est.correoEstudiante || 'No registrado')}</strong>
                </div>
                <div class="ficha-box">
                    <span>Teléfono del Estudiante</span>
                    <strong>${escaparHtml(est.telefonoEstudiante || 'No registrado')}</strong>
                </div>
                <div class="ficha-box full">
                    <span>Apoderado / Padre / Madre (${escaparHtml(est.parentescoApoderado || 'Apoderado')})</span>
                    <strong>${escaparHtml(est.nombresApoderado)} ${escaparHtml(est.apellidosApoderado)}</strong>
                </div>
                <div class="ficha-box">
                    <span>Teléfono del Apoderado</span>
                    <strong>${escaparHtml(est.telefonoApoderado || 'No registrado')}</strong>
                </div>
                <div class="ficha-box">
                    <span>Correo del Apoderado</span>
                    <strong>${escaparHtml(est.correoApoderado || 'No registrado')}</strong>
                </div>
                <div class="ficha-box full">
                    <span>Documentos Escaneados en su Expediente (${docsEst.length})</span>
                    <div style="margin-top:6px;">${listaDocsHtml}</div>
                </div>
            </div>
        `;

        studentModal.classList.remove('hidden');
    }

    document.getElementById('btnCloseModal').addEventListener('click', () => {
        studentModal.classList.add('hidden');
    });

    studentModal.addEventListener('click', (e) => {
        if (e.target === studentModal) studentModal.classList.add('hidden');
    });

    document.getElementById('btnPrintFicha').addEventListener('click', () => {
        window.print();
    });

    document.getElementById('btnEditFromModal').addEventListener('click', () => {
        studentModal.classList.add('hidden');
        if (estudianteActualModal) {
            cambiarSubapartado('corregir', estudianteActualModal);
        }
    });

    // Delegación global de eventos para botones en tablas y modales
    document.body.addEventListener('click', (e) => {
        const btnFicha = e.target.closest('[data-ver-ficha]');
        if (btnFicha) {
            abrirModalFichaEstudiante(btnFicha.dataset.verFicha);
            return;
        }
        const btnCorregir = e.target.closest('[data-ir-corregir]');
        if (btnCorregir) {
            cambiarSubapartado('corregir', btnCorregir.dataset.irCorregir);
            return;
        }
        const btnVerDoc = e.target.closest('[data-ver-doc]');
        if (btnVerDoc) {
            abrirVisorDocumento(btnVerDoc.dataset.verDoc);
            return;
        }
        const btnEliminarDoc = e.target.closest('[data-eliminar-doc]');
        if (btnEliminarDoc) {
            const idDoc = btnEliminarDoc.dataset.eliminarDoc;
            if (window.confirm(`¿Desea eliminar el documento digitalizado ${idDoc}?`)) {
                db.eliminarDocumento(idDoc);
                refrescarVistasDocumentos();
                if (!studentModal.classList.contains('hidden') && estudianteActualModal) {
                    abrirModalFichaEstudiante(estudianteActualModal);
                }
                mostrarNotificacion(`Documento ${idDoc} eliminado.`, 'info');
            }
        }
    });

    // =========================================================================
    // 12. EXPORTACIÓN A EXCEL (.XLSX) Y GESTIÓN DE BASE DE DATOS
    // =========================================================================
    function descargarExcelGeneral() {
        const todos = db.obtenerTodos();
        if (todos.length === 0) {
            mostrarNotificacion('La base de datos está vacía. Registre al menos un estudiante para exportar.', 'error');
            return;
        }
        excel.exportarExcelXLSX(todos);
        mostrarNotificacion(`Base de datos y registro de documentos exportados a Excel (.xlsx).`, 'success');
    }

    document.getElementById('btnTopExportExcel').addEventListener('click', descargarExcelGeneral);
    document.getElementById('btnSidebarExportExcel').addEventListener('click', descargarExcelGeneral);
    document.getElementById('btnDbExportXlsx').addEventListener('click', descargarExcelGeneral);

    document.getElementById('btnDbExportCsvFull').addEventListener('click', () => {
        const todos = db.obtenerTodos();
        if (todos.length === 0) {
            mostrarNotificacion('No hay registros para exportar.', 'error');
            return;
        }
        excel.exportarCSVCompleto(todos);
        mostrarNotificacion('Archivo CSV completo descargado correctamente.', 'success');
    });

    document.getElementById('btnDbExportCsvCSharp').addEventListener('click', () => {
        const todos = db.obtenerTodos();
        if (todos.length === 0) {
            mostrarNotificacion('No hay registros para exportar.', 'error');
            return;
        }
        excel.exportarCSVCSharp(todos);
        mostrarNotificacion('Archivo estudiantes.csv (compatible con C#) descargado.', 'success');
    });

    document.getElementById('btnProcessImport').addEventListener('click', () => {
        const fileInput = document.getElementById('inputImportCsv');
        if (!fileInput.files || fileInput.files.length === 0) {
            mostrarNotificacion('Seleccione primero un archivo .csv para importar.', 'error');
            return;
        }

        const archivo = fileInput.files[0];
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const texto = e.target.result;
                const registros = excel.parsearCSV(texto);
                if (registros.length === 0) {
                    mostrarNotificacion('El archivo CSV no contiene registros válidos.', 'error');
                    return;
                }
                const res = db.importarRegistros(registros, 'combinar');
                fileInput.value = '';
                actualizarIndicadoresGlobales();
                mostrarNotificacion(
                    `Importación exitosa: ${res.insertados} nuevos y ${res.actualizados} actualizados.`,
                    'success'
                );
            } catch (err) {
                mostrarNotificacion('Error al procesar el archivo CSV.', 'error');
            }
        };
        reader.readAsText(archivo, 'UTF-8');
    });

    document.getElementById('btnRestoreSeed').addEventListener('click', () => {
        if (window.confirm('¿Desea restaurar los estudiantes y documentos escaneados de demostración iniciales?')) {
            db.restaurarSemilla();
            actualizarIndicadoresGlobales();
            renderizarDashboard();
            mostrarNotificacion('Datos y documentos de demostración restaurados correctamente.', 'success');
        }
    });

    document.getElementById('btnClearDatabase').addEventListener('click', () => {
        if (window.confirm('¿Está seguro de vaciar toda la base de datos y documentos? Asegúrese de haber exportado su Excel antes.')) {
            db.vaciarBaseDeDatos();
            actualizarIndicadoresGlobales();
            renderizarDashboard();
            mostrarNotificacion('La base de datos ha sido vaciada.', 'info');
        }
    });

    // =========================================================================
    // 13. UTILIDADES DE INTERFAZ Y NOTIFICACIONES
    // =========================================================================
    function mostrarNotificacion(mensaje, tipo = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast toast-${tipo}`;
        toast.textContent = mensaje;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 250);
        }, 3800);
    }

    function escaparHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Inicialización al cargar la página
    verificarEstadoSesion();
    actualizarIndicadoresGlobales();
    renderizarDashboard();
});
