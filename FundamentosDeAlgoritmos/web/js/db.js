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
function generarDocumentoEscaneadoDemoPNG(titulo, subtitulo, lineasTexto, selloColor = '#1d4ed8') {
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

        // Encabezado
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(18, 18, canvas.width - 36, 68);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 17px Segoe UI, sans-serif';
        ctx.fillText('INSTITUCIÓN EDUCATIVA - EXPEDIENTE DIGITALIZADO', 36, 46);
        ctx.fillStyle = '#93c5fd';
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
    },
    {
        id: 'est-seed-6',
        codigo: 'EST-2026-0006',
        dni: '70123406',
        nombres: 'Valeria Fernanda',
        apellidos: 'Mendoza Chávez',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'A',
        correoEstudiante: 'valeria.mendoza@colegio.edu.pe',
        telefonoEstudiante: '981000006',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Rosa María',
        apellidosApoderado: 'Chávez León',
        telefonoApoderado: '982000006',
        correoApoderado: 'rosa.chavez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula regular completa.',
        fechaRegistro: '2026-03-07T08:00:00.000Z',
        fechaActualizacion: '2026-03-07T08:00:00.000Z'
    },
    {
        id: 'est-seed-7',
        codigo: 'EST-2026-0007',
        dni: '70123407',
        nombres: 'Thiago Nicolás',
        apellidos: 'Castillo Díaz',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'B',
        correoEstudiante: 'thiago.castillo@colegio.edu.pe',
        telefonoEstudiante: '981000007',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Luis Alberto',
        apellidosApoderado: 'Castillo Reyes',
        telefonoApoderado: '982000007',
        correoApoderado: 'luis.castillo@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Ficha socioeconómica registrada.',
        fechaRegistro: '2026-03-07T08:15:00.000Z',
        fechaActualizacion: '2026-03-07T08:15:00.000Z'
    },
    {
        id: 'est-seed-8',
        codigo: 'EST-2026-0008',
        dni: '70123408',
        nombres: 'Camila Antonella',
        apellidos: 'Huamán Silva',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'C',
        correoEstudiante: 'camila.huaman@colegio.edu.pe',
        telefonoEstudiante: '981000008',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Elena Patricia',
        apellidosApoderado: 'Silva Vega',
        telefonoApoderado: '982000008',
        correoApoderado: 'elena.silva@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Participa en taller de lectura.',
        fechaRegistro: '2026-03-07T08:30:00.000Z',
        fechaActualizacion: '2026-03-07T08:30:00.000Z'
    },
    {
        id: 'est-seed-9',
        codigo: 'EST-2026-0009',
        dni: '70123409',
        nombres: 'Liam Matías',
        apellidos: 'Torres Paredes',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'A',
        correoEstudiante: 'liam.torres@colegio.edu.pe',
        telefonoEstudiante: '981000009',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Marco Antonio',
        apellidosApoderado: 'Torres Ramos',
        telefonoApoderado: '982000009',
        correoApoderado: 'marco.torres@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Documentación validada por secretaría.',
        fechaRegistro: '2026-03-07T08:45:00.000Z',
        fechaActualizacion: '2026-03-07T08:45:00.000Z'
    },
    {
        id: 'est-seed-10',
        codigo: 'EST-2026-0010',
        dni: '70123410',
        nombres: 'Mía Isabella',
        apellidos: 'Gutiérrez Flores',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'B',
        correoEstudiante: 'mia.gutierrez@colegio.edu.pe',
        telefonoEstudiante: '981000010',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Claudia Isabel',
        apellidosApoderado: 'Flores Mendoza',
        telefonoApoderado: '982000010',
        correoApoderado: 'claudia.flores@yahoo.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. Santa Rosa',
        observaciones: 'Traslado externo con partida de nacimiento y notas.',
        fechaRegistro: '2026-03-07T09:00:00.000Z',
        fechaActualizacion: '2026-03-07T09:00:00.000Z'
    },
    {
        id: 'est-seed-11',
        codigo: 'EST-2026-0011',
        dni: '70123411',
        nombres: ' Gael Sebastián',
        apellidos: 'Ramos Vargas',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'C',
        correoEstudiante: 'gael.ramos@colegio.edu.pe',
        telefonoEstudiante: '981000011',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Jorge Enrique',
        apellidosApoderado: 'Ramos Salazar',
        telefonoApoderado: '982000011',
        correoApoderado: 'jorge.ramos@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia regular.',
        fechaRegistro: '2026-03-07T09:15:00.000Z',
        fechaActualizacion: '2026-03-07T09:15:00.000Z'
    },
    {
        id: 'est-seed-12',
        codigo: 'EST-2026-0012',
        dni: '70123412',
        nombres: 'Sofía Valentina',
        apellidos: 'Navarro López',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'A',
        correoEstudiante: 'sofia.navarro@colegio.edu.pe',
        telefonoEstudiante: '981000012',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Paola Milagros',
        apellidosApoderado: 'López Castro',
        telefonoApoderado: '982000012',
        correoApoderado: 'paola.lopez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Inscrita en taller de ajedrez.',
        fechaRegistro: '2026-03-07T09:30:00.000Z',
        fechaActualizacion: '2026-03-07T09:30:00.000Z'
    },
    {
        id: 'est-seed-13',
        codigo: 'EST-2026-0013',
        dni: '70123413',
        nombres: 'Lucas Adrián',
        apellidos: 'Salazar Cruz',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'B',
        correoEstudiante: 'lucas.salazar@colegio.edu.pe',
        telefonoEstudiante: '981000013',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Carlos Manuel',
        apellidosApoderado: 'Salazar Ríos',
        telefonoApoderado: '982000013',
        correoApoderado: 'carlos.salazar@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-07T09:45:00.000Z',
        fechaActualizacion: '2026-03-07T09:45:00.000Z'
    },
    {
        id: 'est-seed-14',
        codigo: 'EST-2026-0014',
        dni: '70123414',
        nombres: 'Emma Luciana',
        apellidos: 'Vega Morales',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'C',
        correoEstudiante: 'emma.vega@colegio.edu.pe',
        telefonoEstudiante: '981000014',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Diana Carolina',
        apellidosApoderado: 'Morales Huerta',
        telefonoApoderado: '982000014',
        correoApoderado: 'diana.morales@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80004 Miguel Grau',
        observaciones: 'Traslado aceptado en marzo.',
        fechaRegistro: '2026-03-07T10:00:00.000Z',
        fechaActualizacion: '2026-03-07T10:00:00.000Z'
    },
    {
        id: 'est-seed-15',
        codigo: 'EST-2026-0015',
        dni: '70123415',
        nombres: 'Dylan Joaquín',
        apellidos: 'Ríos Mendoza',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'A',
        correoEstudiante: 'dylan.rios@colegio.edu.pe',
        telefonoEstudiante: '981000015',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Fernando José',
        apellidosApoderado: 'Ríos Delgado',
        telefonoApoderado: '982000015',
        correoApoderado: 'fernando.rios@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones pendientes.',
        fechaRegistro: '2026-03-07T10:15:00.000Z',
        fechaActualizacion: '2026-03-07T10:15:00.000Z'
    },
    {
        id: 'est-seed-16',
        codigo: 'EST-2026-0016',
        dni: '70123416',
        nombres: 'Isabella Renata',
        apellidos: 'Castro Quispe',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'B',
        correoEstudiante: 'isabella.castro@colegio.edu.pe',
        telefonoEstudiante: '981000016',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Nancy Beatriz',
        apellidosApoderado: 'Quispe Condori',
        telefonoApoderado: '982000016',
        correoApoderado: 'nancy.quispe@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Participa en coro escolar.',
        fechaRegistro: '2026-03-07T10:30:00.000Z',
        fechaActualizacion: '2026-03-07T10:30:00.000Z'
    },
    {
        id: 'est-seed-17',
        codigo: 'EST-2026-0017',
        dni: '70123417',
        nombres: 'Ian Emiliano',
        apellidos: 'Delgado Rojas',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'C',
        correoEstudiante: 'ian.delgado@colegio.edu.pe',
        telefonoEstudiante: '981000017',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Ricardo Javier',
        apellidosApoderado: 'Delgado Peña',
        telefonoApoderado: '982000017',
        correoApoderado: 'ricardo.delgado@yahoo.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio Claretiano',
        observaciones: 'Cambio de institución registrado.',
        fechaRegistro: '2026-03-07T10:45:00.000Z',
        fechaActualizacion: '2026-03-07T10:45:00.000Z'
    },
    {
        id: 'est-seed-18',
        codigo: 'EST-2026-0018',
        dni: '70123418',
        nombres: 'Ariana Nicole',
        apellidos: 'Peña Vargas',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'A',
        correoEstudiante: 'ariana.pena@colegio.edu.pe',
        telefonoEstudiante: '981000018',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Karina Esther',
        apellidosApoderado: 'Vargas Soto',
        telefonoApoderado: '982000018',
        correoApoderado: 'karina.vargas@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Delegada de aula.',
        fechaRegistro: '2026-03-07T11:00:00.000Z',
        fechaActualizacion: '2026-03-07T11:00:00.000Z'
    },
    {
        id: 'est-seed-19',
        codigo: 'EST-2026-0019',
        dni: '70123419',
        nombres: 'Noah Benjamín',
        apellidos: 'Soto Flores',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'B',
        correoEstudiante: 'noah.soto@colegio.edu.pe',
        telefonoEstudiante: '981000019',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Hugo César',
        apellidosApoderado: 'Soto Paredes',
        telefonoApoderado: '982000019',
        correoApoderado: 'hugo.soto@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Documentación al día.',
        fechaRegistro: '2026-03-07T11:15:00.000Z',
        fechaActualizacion: '2026-03-07T11:15:00.000Z'
    },
    {
        id: 'est-seed-20',
        codigo: 'EST-2026-0020',
        dni: '70123420',
        nombres: 'Ximena Abril',
        apellidos: 'Paredes Chávez',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'C',
        correoEstudiante: 'ximena.paredes@colegio.edu.pe',
        telefonoEstudiante: '981000020',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Mónica Lizeth',
        apellidosApoderado: 'Chávez Torres',
        telefonoApoderado: '982000020',
        correoApoderado: 'monica.chavez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-07T11:30:00.000Z',
        fechaActualizacion: '2026-03-07T11:30:00.000Z'
    },
    {
        id: 'est-seed-21',
        codigo: 'EST-2026-0021',
        dni: '70123421',
        nombres: 'Maximiliano David',
        apellidos: 'Reyes Huamán',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'A',
        correoEstudiante: 'maximiliano.reyes@colegio.edu.pe',
        telefonoEstudiante: '981000021',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Víctor Raúl',
        apellidosApoderado: 'Reyes García',
        telefonoApoderado: '982000021',
        correoApoderado: 'victor.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Promoción primaria.',
        fechaRegistro: '2026-03-07T11:45:00.000Z',
        fechaActualizacion: '2026-03-07T11:45:00.000Z'
    },
    {
        id: 'est-seed-22',
        codigo: 'EST-2026-0022',
        dni: '70123422',
        nombres: 'Antonella Lucía',
        apellidos: 'García Díaz',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'B',
        correoEstudiante: 'antonella.garcia@colegio.edu.pe',
        telefonoEstudiante: '981000022',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Silvia Roxana',
        apellidosApoderado: 'Díaz Navarro',
        telefonoApoderado: '982000022',
        correoApoderado: 'silvia.diaz@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. Hermanos Blanco',
        observaciones: 'Traslado externo con ficha SIAGIE.',
        fechaRegistro: '2026-03-07T12:00:00.000Z',
        fechaActualizacion: '2026-03-07T12:00:00.000Z'
    },
    {
        id: 'est-seed-23',
        codigo: 'EST-2026-0023',
        dni: '70123423',
        nombres: 'Bastian Samuel',
        apellidos: 'Condori Silva',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'C',
        correoEstudiante: 'bastian.condori@colegio.edu.pe',
        telefonoEstudiante: '981000023',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Gladys Esther',
        apellidosApoderado: 'Silva Mendoza',
        telefonoApoderado: '982000023',
        correoApoderado: 'gladys.silva@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Entrega de constancia de vacante.',
        fechaRegistro: '2026-03-07T12:15:00.000Z',
        fechaActualizacion: '2026-03-07T12:15:00.000Z'
    },
    {
        id: 'est-seed-24',
        codigo: 'EST-2026-0024',
        dni: '70123424',
        nombres: 'Renata Guadalupe',
        apellidos: 'Huerta Ramos',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'A',
        correoEstudiante: 'renata.huerta@colegio.edu.pe',
        telefonoEstudiante: '981000024',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Marisol Elena',
        apellidosApoderado: 'Ramos Gutiérrez',
        telefonoApoderado: '982000024',
        correoApoderado: 'marisol.ramos@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Ingreso a primer año de secundaria.',
        fechaRegistro: '2026-03-07T12:30:00.000Z',
        fechaActualizacion: '2026-03-07T12:30:00.000Z'
    },
    {
        id: 'est-seed-25',
        codigo: 'EST-2026-0025',
        dni: '70123425',
        nombres: 'Alejandro Tomás',
        apellidos: 'Mendoza López',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'B',
        correoEstudiante: 'alejandro.mendoza@colegio.edu.pe',
        telefonoEstudiante: '981000025',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Miguel Ángel',
        apellidosApoderado: 'Mendoza Cruz',
        telefonoApoderado: '982000025',
        correoApoderado: 'miguel.mendoza@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente verificado.',
        fechaRegistro: '2026-03-07T12:45:00.000Z',
        fechaActualizacion: '2026-03-07T12:45:00.000Z'
    },
    {
        id: 'est-seed-26',
        codigo: 'EST-2026-0026',
        dni: '70123426',
        nombres: 'Nicole Andrea',
        apellidos: 'Cruz Vega',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'C',
        correoEstudiante: 'nicole.cruz@colegio.edu.pe',
        telefonoEstudiante: '981000026',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Verónica Lucía',
        apellidosApoderado: 'Vega Morales',
        telefonoApoderado: '982000026',
        correoApoderado: 'veronica.vega@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Inscripción completada.',
        fechaRegistro: '2026-03-07T13:00:00.000Z',
        fechaActualizacion: '2026-03-07T13:00:00.000Z'
    },
    {
        id: 'est-seed-27',
        codigo: 'EST-2026-0027',
        dni: '70123427',
        nombres: 'Santiago Andrés',
        apellidos: 'Morales Ríos',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'D',
        correoEstudiante: 'santiago.morales@colegio.edu.pe',
        telefonoEstudiante: '981000027',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Eduardo Martín',
        apellidosApoderado: 'Morales Delgado',
        telefonoApoderado: '982000027',
        correoApoderado: 'eduardo.morales@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80821 César Vallejo',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-07T13:15:00.000Z',
        fechaActualizacion: '2026-03-07T13:15:00.000Z'
    },
    {
        id: 'est-seed-28',
        codigo: 'EST-2026-0028',
        dni: '70123428',
        nombres: 'Mariana Belén',
        apellidos: 'Castillo Peña',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'A',
        correoEstudiante: 'mariana.castillo@colegio.edu.pe',
        telefonoEstudiante: '981000028',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Lourdes María',
        apellidosApoderado: 'Peña Soto',
        telefonoApoderado: '982000028',
        correoApoderado: 'lourdes.pena@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Integrante del taller de danza.',
        fechaRegistro: '2026-03-07T13:30:00.000Z',
        fechaActualizacion: '2026-03-07T13:30:00.000Z'
    },
    {
        id: 'est-seed-29',
        codigo: 'EST-2026-0029',
        dni: '70123429',
        nombres: 'Joaquín Eduardo',
        apellidos: 'Rojas Paredes',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'B',
        correoEstudiante: 'joaquin.rojas@colegio.edu.pe',
        telefonoEstudiante: '981000029',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Ramiro José',
        apellidosApoderado: 'Rojas Reyes',
        telefonoApoderado: '982000029',
        correoApoderado: 'ramiro.rojas@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-07T13:45:00.000Z',
        fechaActualizacion: '2026-03-07T13:45:00.000Z'
    },
    {
        id: 'est-seed-30',
        codigo: 'EST-2026-0030',
        dni: '70123430',
        nombres: 'Alessia Sofía',
        apellidos: 'Vargas León',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'C',
        correoEstudiante: 'alessia.vargas@colegio.edu.pe',
        telefonoEstudiante: '981000030',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Sandra Patricia',
        apellidosApoderado: 'León Castro',
        telefonoApoderado: '982000030',
        correoApoderado: 'sandra.leon@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Documentación conforme.',
        fechaRegistro: '2026-03-07T14:00:00.000Z',
        fechaActualizacion: '2026-03-07T14:00:00.000Z'
    },
    {
        id: 'est-seed-31',
        codigo: 'EST-2026-0031',
        dni: '70123431',
        nombres: 'Matías Ignacio',
        apellidos: 'Flores Quispe',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'D',
        correoEstudiante: 'matias.flores@colegio.edu.pe',
        telefonoEstudiante: '981000031',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Carmen Julia',
        apellidosApoderado: 'Quispe Salazar',
        telefonoApoderado: '982000031',
        correoApoderado: 'carmen.quispe@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia continua.',
        fechaRegistro: '2026-03-07T14:15:00.000Z',
        fechaActualizacion: '2026-03-07T14:15:00.000Z'
    },
    {
        id: 'est-seed-32',
        codigo: 'EST-2026-0032',
        dni: '70123432',
        nombres: 'Daniela Alejandra',
        apellidos: 'Chávez García',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'A',
        correoEstudiante: 'daniela.chavez@colegio.edu.pe',
        telefonoEstudiante: '981000032',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Elizabeth Rosa',
        apellidosApoderado: 'García Díaz',
        telefonoApoderado: '982000032',
        correoApoderado: 'elizabeth.garcia@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Participa en olimpiadas de matemática.',
        fechaRegistro: '2026-03-07T14:30:00.000Z',
        fechaActualizacion: '2026-03-07T14:30:00.000Z'
    },
    {
        id: 'est-seed-33',
        codigo: 'EST-2026-0033',
        dni: '70123433',
        nombres: 'Gabriel Alonso',
        apellidos: 'Díaz Navarro',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'B',
        correoEstudiante: 'gabriel.diaz@colegio.edu.pe',
        telefonoEstudiante: '981000033',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Julio César',
        apellidosApoderado: 'Díaz Huamán',
        telefonoApoderado: '982000033',
        correoApoderado: 'julio.diaz@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. Santa Edelmira',
        observaciones: 'Traslado con documentación completa.',
        fechaRegistro: '2026-03-07T14:45:00.000Z',
        fechaActualizacion: '2026-03-07T14:45:00.000Z'
    },
    {
        id: 'est-seed-34',
        codigo: 'EST-2026-0034',
        dni: '70123434',
        nombres: 'Fiorella Camila',
        apellidos: 'Huamán Torres',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'C',
        correoEstudiante: 'fiorella.huaman@colegio.edu.pe',
        telefonoEstudiante: '981000034',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Nelly Isabel',
        apellidosApoderado: 'Torres Silva',
        telefonoApoderado: '982000034',
        correoApoderado: 'nelly.torres@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente actualizado.',
        fechaRegistro: '2026-03-07T15:00:00.000Z',
        fechaActualizacion: '2026-03-07T15:00:00.000Z'
    },
    {
        id: 'est-seed-35',
        codigo: 'EST-2026-0035',
        dni: '70123435',
        nombres: 'Sebastián Emilio',
        apellidos: 'Silva Ramos',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'D',
        correoEstudiante: 'sebastian.silva@colegio.edu.pe',
        telefonoEstudiante: '981000035',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Óscar Alberto',
        apellidosApoderado: 'Silva Morales',
        telefonoApoderado: '982000035',
        correoApoderado: 'oscar.silva@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula activa.',
        fechaRegistro: '2026-03-07T15:15:00.000Z',
        fechaActualizacion: '2026-03-07T15:15:00.000Z'
    },
    {
        id: 'est-seed-36',
        codigo: 'EST-2026-0036',
        dni: '70123436',
        nombres: 'Jimena Valeria',
        apellidos: 'Torres Mendoza',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'A',
        correoEstudiante: 'jimena.torres@colegio.edu.pe',
        telefonoEstudiante: '981000036',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Milagros Janet',
        apellidosApoderado: 'Mendoza Vega',
        telefonoApoderado: '982000036',
        correoApoderado: 'milagros.mendoza@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-07T15:30:00.000Z',
        fechaActualizacion: '2026-03-07T15:30:00.000Z'
    },
    {
        id: 'est-seed-37',
        codigo: 'EST-2026-0037',
        dni: '70123437',
        nombres: 'Emiliano José',
        apellidos: 'Ramos Gutiérrez',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'B',
        correoEstudiante: 'emiliano.ramos@colegio.edu.pe',
        telefonoEstudiante: '981000037',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Walter Enrique',
        apellidosApoderado: 'Ramos Peña',
        telefonoApoderado: '982000037',
        correoApoderado: 'walter.ramos@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Inscrito en taller de robótica.',
        fechaRegistro: '2026-03-07T15:45:00.000Z',
        fechaActualizacion: '2026-03-07T15:45:00.000Z'
    },
    {
        id: 'est-seed-38',
        codigo: 'EST-2026-0038',
        dni: '70123438',
        nombres: 'Luciana Isabel',
        apellidos: 'Gutiérrez Castro',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'C',
        correoEstudiante: 'luciana.gutierrez@colegio.edu.pe',
        telefonoEstudiante: '981000038',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Rocío del Pilar',
        apellidosApoderado: 'Castro Rojas',
        telefonoApoderado: '982000038',
        correoApoderado: 'rocio.castro@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80002 Antonio Raimondi',
        observaciones: 'Traslado externo aprobado.',
        fechaRegistro: '2026-03-07T16:00:00.000Z',
        fechaActualizacion: '2026-03-07T16:00:00.000Z'
    },
    {
        id: 'est-seed-39',
        codigo: 'EST-2026-0039',
        dni: '70123439',
        nombres: 'Ángel Fabricio',
        apellidos: 'Castro Delgado',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'D',
        correoEstudiante: 'angel.castro@colegio.edu.pe',
        telefonoEstudiante: '981000039',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Jesús María',
        apellidosApoderado: 'Delgado Soto',
        telefonoApoderado: '982000039',
        correoApoderado: 'jesus.delgado@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-07T16:15:00.000Z',
        fechaActualizacion: '2026-03-07T16:15:00.000Z'
    },
    {
        id: 'est-seed-40',
        codigo: 'EST-2026-0040',
        dni: '70123440',
        nombres: 'Stephany Paola',
        apellidos: 'Delgado Reyes',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'A',
        correoEstudiante: 'stephany.delgado@colegio.edu.pe',
        telefonoEstudiante: '981000040',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Patricia Elena',
        apellidosApoderado: 'Reyes Vargas',
        telefonoApoderado: '982000040',
        correoApoderado: 'patricia.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Quinto año de secundaria.',
        fechaRegistro: '2026-03-07T16:30:00.000Z',
        fechaActualizacion: '2026-03-07T16:30:00.000Z'
    },
    {
        id: 'est-seed-41',
        codigo: 'EST-2026-0041',
        dni: '70123441',
        nombres: 'Rodrigo César',
        apellidos: 'Reyes Chávez',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'B',
        correoEstudiante: 'rodrigo.reyes@colegio.edu.pe',
        telefonoEstudiante: '981000041',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'César Augusto',
        apellidosApoderado: 'Reyes Flores',
        telefonoApoderado: '982000041',
        correoApoderado: 'cesar.reyes@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-07T16:45:00.000Z',
        fechaActualizacion: '2026-03-07T16:45:00.000Z'
    },
    {
        id: 'est-seed-42',
        codigo: 'EST-2026-0042',
        dni: '70123442',
        nombres: 'Kiara Abigail',
        apellidos: 'Chávez Huamán',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'C',
        correoEstudiante: 'kiara.chavez@colegio.edu.pe',
        telefonoEstudiante: '981000042',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Ana María',
        apellidosApoderado: 'Huamán Paredes',
        telefonoApoderado: '982000042',
        correoApoderado: 'ana.huaman@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio Modelo',
        observaciones: 'Traslado externo regularizado.',
        fechaRegistro: '2026-03-07T17:00:00.000Z',
        fechaActualizacion: '2026-03-07T17:00:00.000Z'
    },
    {
        id: 'est-seed-43',
        codigo: 'EST-2026-0043',
        dni: '70123443',
        nombres: ' Franco Aarón',
        apellidos: 'Huamán García',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'D',
        correoEstudiante: 'franco.huaman@colegio.edu.pe',
        telefonoEstudiante: '981000043',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Manuel Antonio',
        apellidosApoderado: 'Huamán Díaz',
        telefonoApoderado: '982000043',
        correoApoderado: 'manuel.huaman@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-07T17:15:00.000Z',
        fechaActualizacion: '2026-03-07T17:15:00.000Z'
    },
    {
        id: 'est-seed-44',
        codigo: 'EST-2026-0044',
        dni: '70123444',
        nombres: 'Abril Esperanza',
        apellidos: 'García Silva',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'A',
        correoEstudiante: 'abril.garcia@colegio.edu.pe',
        telefonoEstudiante: '981000044',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Brenda Lucía',
        apellidosApoderado: 'Silva Condori',
        telefonoApoderado: '982000044',
        correoApoderado: 'brenda.silva@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Ficha de matrícula archivada.',
        fechaRegistro: '2026-03-08T08:00:00.000Z',
        fechaActualizacion: '2026-03-08T08:00:00.000Z'
    },
    {
        id: 'est-seed-45',
        codigo: 'EST-2026-0045',
        dni: '70123445',
        nombres: 'Caleb Mateo',
        apellidos: 'Silva Torres',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'B',
        correoEstudiante: 'caleb.silva@colegio.edu.pe',
        telefonoEstudiante: '981000045',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Enrique José',
        apellidosApoderado: 'Silva Huerta',
        telefonoApoderado: '982000045',
        correoApoderado: 'enrique.silva@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia regular.',
        fechaRegistro: '2026-03-08T08:15:00.000Z',
        fechaActualizacion: '2026-03-08T08:15:00.000Z'
    },
    {
        id: 'est-seed-46',
        codigo: 'EST-2026-0046',
        dni: '70123446',
        nombres: 'Zoe Valentina',
        apellidos: 'Torres López',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'C',
        correoEstudiante: 'zoe.torres@colegio.edu.pe',
        telefonoEstudiante: '981000046',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Fiorella Rosa',
        apellidosApoderado: 'López Mendoza',
        telefonoApoderado: '982000046',
        correoApoderado: 'fiorella.lopez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Documentación completa.',
        fechaRegistro: '2026-03-08T08:30:00.000Z',
        fechaActualizacion: '2026-03-08T08:30:00.000Z'
    },
    {
        id: 'est-seed-47',
        codigo: 'EST-2026-0047',
        dni: '70123447',
        nombres: 'Ethan Gael',
        apellidos: 'López Cruz',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'A',
        correoEstudiante: 'ethan.lopez@colegio.edu.pe',
        telefonoEstudiante: '981000047',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Pedro Luis',
        apellidosApoderado: 'López Vega',
        telefonoApoderado: '982000047',
        correoApoderado: 'pedro.lopez@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-08T08:45:00.000Z',
        fechaActualizacion: '2026-03-08T08:45:00.000Z'
    },
    {
        id: 'est-seed-48',
        codigo: 'EST-2026-0048',
        dni: '70123448',
        nombres: 'Alma Sofía',
        apellidos: 'Cruz Morales',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'B',
        correoEstudiante: 'alma.cruz@colegio.edu.pe',
        telefonoEstudiante: '981000048',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Yesenia Carol',
        apellidosApoderado: 'Morales Ríos',
        telefonoApoderado: '982000048',
        correoApoderado: 'yesenia.morales@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80001 Luis José de Orbegoso',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-08T09:00:00.000Z',
        fechaActualizacion: '2026-03-08T09:00:00.000Z'
    },
    {
        id: 'est-seed-49',
        codigo: 'EST-2026-0049',
        dni: '70123449',
        nombres: 'Iker Nicolás',
        apellidos: 'Morales Peña',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'C',
        correoEstudiante: 'iker.morales@colegio.edu.pe',
        telefonoEstudiante: '981000049',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Doris Esther',
        apellidosApoderado: 'Peña Castillo',
        telefonoApoderado: '982000049',
        correoApoderado: 'doris.pena@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula regular.',
        fechaRegistro: '2026-03-08T09:15:00.000Z',
        fechaActualizacion: '2026-03-08T09:15:00.000Z'
    },
    {
        id: 'est-seed-50',
        codigo: 'EST-2026-0050',
        dni: '70123450',
        nombres: 'Maite Camila',
        apellidos: 'Peña Rojas',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'A',
        correoEstudiante: 'maite.pena@colegio.edu.pe',
        telefonoEstudiante: '981000050',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Katia Lorena',
        apellidosApoderado: 'Rojas Vargas',
        telefonoApoderado: '982000050',
        correoApoderado: 'katia.rojas@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-08T09:30:00.000Z',
        fechaActualizacion: '2026-03-08T09:30:00.000Z'
    },
    {
        id: 'est-seed-51',
        codigo: 'EST-2026-0051',
        dni: '70123451',
        nombres: 'Jaden Tomás',
        apellidos: 'Rojas Flores',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'B',
        correoEstudiante: 'jaden.rojas@colegio.edu.pe',
        telefonoEstudiante: '981000051',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Alonso Javier',
        apellidosApoderado: 'Rojas Chávez',
        telefonoApoderado: '982000051',
        correoApoderado: 'alonso.rojas@yahoo.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio San José Obrero',
        observaciones: 'Traslado externo con resolución.',
        fechaRegistro: '2026-03-08T09:45:00.000Z',
        fechaActualizacion: '2026-03-08T09:45:00.000Z'
    },
    {
        id: 'est-seed-52',
        codigo: 'EST-2026-0052',
        dni: '70123452',
        nombres: 'Mía Renata',
        apellidos: 'Flores Castro',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'C',
        correoEstudiante: 'mia.flores@colegio.edu.pe',
        telefonoEstudiante: '981000052',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Janet Patricia',
        apellidosApoderado: 'Castro Reyes',
        telefonoApoderado: '982000052',
        correoApoderado: 'janet.castro@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia regular.',
        fechaRegistro: '2026-03-08T10:00:00.000Z',
        fechaActualizacion: '2026-03-08T10:00:00.000Z'
    },
    {
        id: 'est-seed-53',
        codigo: 'EST-2026-0053',
        dni: '70123453',
        nombres: 'Luka Adrián',
        apellidos: 'Castro Delgado',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'A',
        correoEstudiante: 'luka.castro@colegio.edu.pe',
        telefonoEstudiante: '981000053',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Roberto Carlos',
        apellidosApoderado: 'Castro Huamán',
        telefonoApoderado: '982000053',
        correoApoderado: 'roberto.castro@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-08T10:15:00.000Z',
        fechaActualizacion: '2026-03-08T10:15:00.000Z'
    },
    {
        id: 'est-seed-54',
        codigo: 'EST-2026-0054',
        dni: '70123454',
        nombres: 'Amara Lucía',
        apellidos: 'Delgado Reyes',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'B',
        correoEstudiante: 'amara.delgado@colegio.edu.pe',
        telefonoEstudiante: '981000054',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Sonia Margarita',
        apellidosApoderado: 'Reyes García',
        telefonoApoderado: '982000054',
        correoApoderado: 'sonia.reyes@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Documentación al día.',
        fechaRegistro: '2026-03-08T10:30:00.000Z',
        fechaActualizacion: '2026-03-08T10:30:00.000Z'
    },
    {
        id: 'est-seed-55',
        codigo: 'EST-2026-0055',
        dni: '70123455',
        nombres: 'enzo Joaquín',
        apellidos: 'Reyes Chávez',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'C',
        correoEstudiante: 'enzo.reyes@colegio.edu.pe',
        telefonoEstudiante: '981000055',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Darío Andrés',
        apellidosApoderado: 'Reyes Silva',
        telefonoApoderado: '982000055',
        correoApoderado: 'dario.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-08T10:45:00.000Z',
        fechaActualizacion: '2026-03-08T10:45:00.000Z'
    },
    {
        id: 'est-seed-56',
        codigo: 'EST-2026-0056',
        dni: '70123456',
        nombres: 'Catalina Belén',
        apellidos: 'Chávez García',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'A',
        correoEstudiante: 'catalina.chavez@colegio.edu.pe',
        telefonoEstudiante: '981000056',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Liliana Esther',
        apellidosApoderado: 'García Torres',
        telefonoApoderado: '982000056',
        correoApoderado: 'liliana.garcia@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Participa en taller de arte.',
        fechaRegistro: '2026-03-08T11:00:00.000Z',
        fechaActualizacion: '2026-03-08T11:00:00.000Z'
    },
    {
        id: 'est-seed-57',
        codigo: 'EST-2026-0057',
        dni: '70123457',
        nombres: 'Milo Benjamín',
        apellidos: 'García Díaz',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'B',
        correoEstudiante: 'milo.garcia@colegio.edu.pe',
        telefonoEstudiante: '981000057',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Wilfredo José',
        apellidosApoderado: 'Díaz López',
        telefonoApoderado: '982000057',
        correoApoderado: 'wilfredo.diaz@yahoo.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80005 Víctor Larco',
        observaciones: 'Traslado externo completado.',
        fechaRegistro: '2026-03-08T11:15:00.000Z',
        fechaActualizacion: '2026-03-08T11:15:00.000Z'
    },
    {
        id: 'est-seed-58',
        codigo: 'EST-2026-0058',
        dni: '70123458',
        nombres: 'Victoria Abril',
        apellidos: 'Díaz Silva',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'C',
        correoEstudiante: 'victoria.diaz@colegio.edu.pe',
        telefonoEstudiante: '981000058',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Gisela María',
        apellidosApoderado: 'Silva Cruz',
        telefonoApoderado: '982000058',
        correoApoderado: 'gisela.silva@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-08T11:30:00.000Z',
        fechaActualizacion: '2026-03-08T11:30:00.000Z'
    },
    {
        id: 'est-seed-59',
        codigo: 'EST-2026-0059',
        dni: '70123459',
        nombres: 'Cristóbal Andrés',
        apellidos: 'Silva Torres',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'A',
        correoEstudiante: 'cristobal.silva@colegio.edu.pe',
        telefonoEstudiante: '981000059',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Ernesto Raúl',
        apellidosApoderado: 'Silva Morales',
        telefonoApoderado: '982000059',
        correoApoderado: 'ernesto.silva@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sexto grado de primaria.',
        fechaRegistro: '2026-03-08T11:45:00.000Z',
        fechaActualizacion: '2026-03-08T11:45:00.000Z'
    },
    {
        id: 'est-seed-60',
        codigo: 'EST-2026-0060',
        dni: '70123460',
        nombres: 'Julieta Sofía',
        apellidos: 'Torres López',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'B',
        correoEstudiante: 'julieta.torres@colegio.edu.pe',
        telefonoEstudiante: '981000060',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Evelyn Paola',
        apellidosApoderado: 'López Peña',
        telefonoApoderado: '982000060',
        correoApoderado: 'evelyn.lopez@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-08T12:00:00.000Z',
        fechaActualizacion: '2026-03-08T12:00:00.000Z'
    },
    {
        id: 'est-seed-61',
        codigo: 'EST-2026-0061',
        dni: '70123461',
        nombres: 'Bruno Mateo',
        apellidos: 'López Cruz',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'C',
        correoEstudiante: 'bruno.lopez@colegio.edu.pe',
        telefonoEstudiante: '981000061',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Andrés Felipe',
        apellidosApoderado: 'López Rojas',
        telefonoApoderado: '982000061',
        correoApoderado: 'andres.lopez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula regular confirmada.',
        fechaRegistro: '2026-03-08T12:15:00.000Z',
        fechaActualizacion: '2026-03-08T12:15:00.000Z'
    },
    {
        id: 'est-seed-62',
        codigo: 'EST-2026-0062',
        dni: '70123462',
        nombres: 'Rafaela Nicole',
        apellidos: 'Cruz Morales',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'A',
        correoEstudiante: 'rafaela.cruz@colegio.edu.pe',
        telefonoEstudiante: '981000062',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Yolanda Isabel',
        apellidosApoderado: 'Morales Flores',
        telefonoApoderado: '982000062',
        correoApoderado: 'yolanda.morales@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Documentación validada.',
        fechaRegistro: '2026-03-08T12:30:00.000Z',
        fechaActualizacion: '2026-03-08T12:30:00.000Z'
    },
    {
        id: 'est-seed-63',
        codigo: 'EST-2026-0063',
        dni: '70123463',
        nombres: 'Dante Emiliano',
        apellidos: 'Morales Peña',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'B',
        correoEstudiante: 'dante.morales@colegio.edu.pe',
        telefonoEstudiante: '981000063',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Mauricio José',
        apellidosApoderado: 'Morales Castro',
        telefonoApoderado: '982000063',
        correoApoderado: 'mauricio.morales@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80890 José Carlos Mariátegui',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-08T12:45:00.000Z',
        fechaActualizacion: '2026-03-08T12:45:00.000Z'
    },
    {
        id: 'est-seed-64',
        codigo: 'EST-2026-0064',
        dni: '70123464',
        nombres: 'Aitana Valentina',
        apellidos: 'Peña Rojas',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'C',
        correoEstudiante: 'aitana.pena@colegio.edu.pe',
        telefonoEstudiante: '981000064',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Cinthia Andrea',
        apellidosApoderado: 'Rojas Delgado',
        telefonoApoderado: '982000064',
        correoApoderado: 'cinthia.rojas@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-08T13:00:00.000Z',
        fechaActualizacion: '2026-03-08T13:00:00.000Z'
    },
    {
        id: 'est-seed-65',
        codigo: 'EST-2026-0065',
        dni: '70123465',
        nombres: 'León Sebastián',
        apellidos: 'Rojas Flores',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'D',
        correoEstudiante: 'leon.rojas@colegio.edu.pe',
        telefonoEstudiante: '981000065',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Nora Cecilia',
        apellidosApoderado: 'Flores Reyes',
        telefonoApoderado: '982000065',
        correoApoderado: 'nora.flores@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia continua.',
        fechaRegistro: '2026-03-08T13:15:00.000Z',
        fechaActualizacion: '2026-03-08T13:15:00.000Z'
    },
    {
        id: 'est-seed-66',
        codigo: 'EST-2026-0066',
        dni: '70123466',
        nombres: 'Salomé Camila',
        apellidos: 'Flores Castro',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'A',
        correoEstudiante: 'salome.flores@colegio.edu.pe',
        telefonoEstudiante: '981000066',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Patricia Cecilia',
        apellidosApoderado: 'Castro Chávez',
        telefonoApoderado: '982000066',
        correoApoderado: 'patricia.castro@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-08T13:30:00.000Z',
        fechaActualizacion: '2026-03-08T13:30:00.000Z'
    },
    {
        id: 'est-seed-67',
        codigo: 'EST-2026-0067',
        dni: '70123467',
        nombres: 'Gael Matías',
        apellidos: 'Castro Delgado',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'B',
        correoEstudiante: 'gael.castro@colegio.edu.pe',
        telefonoEstudiante: '981000067',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Javier Antonio',
        apellidosApoderado: 'Castro García',
        telefonoApoderado: '982000067',
        correoApoderado: 'javier.castro@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-08T13:45:00.000Z',
        fechaActualizacion: '2026-03-08T13:45:00.000Z'
    },
    {
        id: 'est-seed-68',
        codigo: 'EST-2026-0068',
        dni: '70123468',
        nombres: 'Isidora Lucía',
        apellidos: 'Delgado Reyes',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'C',
        correoEstudiante: 'isidora.delgado@colegio.edu.pe',
        telefonoEstudiante: '981000068',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Leticia Rosa',
        apellidosApoderado: 'Reyes Díaz',
        telefonoApoderado: '982000068',
        correoApoderado: 'leticia.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-08T14:00:00.000Z',
        fechaActualizacion: '2026-03-08T14:00:00.000Z'
    },
    {
        id: 'est-seed-69',
        codigo: 'EST-2026-0069',
        dni: '70123469',
        nombres: 'Tomás Ignacio',
        apellidos: 'Reyes Chávez',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'D',
        correoEstudiante: 'tomas.reyes@colegio.edu.pe',
        telefonoEstudiante: '981000069',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Félix Alberto',
        apellidosApoderado: 'Reyes Silva',
        telefonoApoderado: '982000069',
        correoApoderado: 'felix.reyes@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio Santa María',
        observaciones: 'Traslado externo con ficha de matrícula.',
        fechaRegistro: '2026-03-08T14:15:00.000Z',
        fechaActualizacion: '2026-03-08T14:15:00.000Z'
    },
    {
        id: 'est-seed-70',
        codigo: 'EST-2026-0070',
        dni: '70123470',
        nombres: 'Martina Alejandra',
        apellidos: 'Chávez García',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'A',
        correoEstudiante: 'martina.chavez@colegio.edu.pe',
        telefonoEstudiante: '981000070',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Mirella Sofía',
        apellidosApoderado: 'García Torres',
        telefonoApoderado: '982000070',
        correoApoderado: 'mirella.garcia@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Delegada de sección.',
        fechaRegistro: '2026-03-08T14:30:00.000Z',
        fechaActualizacion: '2026-03-08T14:30:00.000Z'
    },
    {
        id: 'est-seed-71',
        codigo: 'EST-2026-0071',
        dni: '70123471',
        nombres: 'Samuel David',
        apellidos: 'García Díaz',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'B',
        correoEstudiante: 'samuel.garcia@colegio.edu.pe',
        telefonoEstudiante: '981000071',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Martín José',
        apellidosApoderado: 'García López',
        telefonoApoderado: '982000071',
        correoApoderado: 'martin.garcia@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-08T14:45:00.000Z',
        fechaActualizacion: '2026-03-08T14:45:00.000Z'
    },
    {
        id: 'est-seed-72',
        codigo: 'EST-2026-0072',
        dni: '70123472',
        nombres: 'Constanza Belén',
        apellidos: 'Díaz Silva',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'C',
        correoEstudiante: 'constanza.diaz@colegio.edu.pe',
        telefonoEstudiante: '981000072',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Norma Elena',
        apellidosApoderado: 'Silva Cruz',
        telefonoApoderado: '982000072',
        correoApoderado: 'norma.silva@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-08T15:00:00.000Z',
        fechaActualizacion: '2026-03-08T15:00:00.000Z'
    },
    {
        id: 'est-seed-73',
        codigo: 'EST-2026-0073',
        dni: '70123473',
        nombres: 'Nicolás Eduardo',
        apellidos: 'Silva Torres',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'D',
        correoEstudiante: 'nicolas.silva@colegio.edu.pe',
        telefonoEstudiante: '981000073',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Lucía Esther',
        apellidosApoderado: 'Torres Morales',
        telefonoApoderado: '982000073',
        correoApoderado: 'lucia.torres@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-08T15:15:00.000Z',
        fechaActualizacion: '2026-03-08T15:15:00.000Z'
    },
    {
        id: 'est-seed-74',
        codigo: 'EST-2026-0074',
        dni: '70123474',
        nombres: 'Amanda Sofía',
        apellidos: 'Torres López',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'A',
        correoEstudiante: 'amanda.torres@colegio.edu.pe',
        telefonoEstudiante: '981000074',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Cecilia Rosa',
        apellidosApoderado: 'López Peña',
        telefonoApoderado: '982000074',
        correoApoderado: 'cecilia.lopez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Participa en taller de teatro.',
        fechaRegistro: '2026-03-08T15:30:00.000Z',
        fechaActualizacion: '2026-03-08T15:30:00.000Z'
    },
    {
        id: 'est-seed-75',
        codigo: 'EST-2026-0075',
        dni: '70123475',
        nombres: 'Adrián Mateo',
        apellidos: 'López Cruz',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'B',
        correoEstudiante: 'adrian.lopez@colegio.edu.pe',
        telefonoEstudiante: '981000075',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Gustavo Adolfo',
        apellidosApoderado: 'López Rojas',
        telefonoApoderado: '982000075',
        correoApoderado: 'gustavo.lopez@hotmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80008 Ramiro Ñique',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-08T15:45:00.000Z',
        fechaActualizacion: '2026-03-08T15:45:00.000Z'
    },
    {
        id: 'est-seed-76',
        codigo: 'EST-2026-0076',
        dni: '70123476',
        nombres: 'Valeria Isabel',
        apellidos: 'Cruz Morales',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'C',
        correoEstudiante: 'valeria.cruz@colegio.edu.pe',
        telefonoEstudiante: '981000076',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Susana Beatriz',
        apellidosApoderado: 'Morales Flores',
        telefonoApoderado: '982000076',
        correoApoderado: 'susana.morales@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-08T16:00:00.000Z',
        fechaActualizacion: '2026-03-08T16:00:00.000Z'
    },
    {
        id: 'est-seed-77',
        codigo: 'EST-2026-0077',
        dni: '70123477',
        nombres: 'Dylan Gabriel',
        apellidos: 'Morales Peña',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'D',
        correoEstudiante: 'dylan.morales@colegio.edu.pe',
        telefonoEstudiante: '981000077',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Héctor Luis',
        apellidosApoderado: 'Morales Castro',
        telefonoApoderado: '982000077',
        correoApoderado: 'hector.morales@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-08T16:15:00.000Z',
        fechaActualizacion: '2026-03-08T16:15:00.000Z'
    },
    {
        id: 'est-seed-78',
        codigo: 'EST-2026-0078',
        dni: '70123478',
        nombres: 'Naomi Valentina',
        apellidos: 'Peña Rojas',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'A',
        correoEstudiante: 'naomi.pena@colegio.edu.pe',
        telefonoEstudiante: '981000078',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Mercedes Ana',
        apellidosApoderado: 'Rojas Delgado',
        telefonoApoderado: '982000078',
        correoApoderado: 'mercedes.rojas@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Quinto año, documentación completa.',
        fechaRegistro: '2026-03-08T16:30:00.000Z',
        fechaActualizacion: '2026-03-08T16:30:00.000Z'
    },
    {
        id: 'est-seed-79',
        codigo: 'EST-2026-0079',
        dni: '70123479',
        nombres: 'Liam Joaquín',
        apellidos: 'Rojas Flores',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'B',
        correoEstudiante: 'liam.rojas@colegio.edu.pe',
        telefonoEstudiante: '981000079',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Jorge Armando',
        apellidosApoderado: 'Rojas Reyes',
        telefonoApoderado: '982000079',
        correoApoderado: 'jorge.rojas@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-08T16:45:00.000Z',
        fechaActualizacion: '2026-03-08T16:45:00.000Z'
    },
    {
        id: 'est-seed-80',
        codigo: 'EST-2026-0080',
        dni: '70123480',
        nombres: 'Camila Abril',
        apellidos: 'Flores Castro',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'C',
        correoEstudiante: 'camila.flores@colegio.edu.pe',
        telefonoEstudiante: '981000080',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Margarita Rosa',
        apellidosApoderado: 'Castro Chávez',
        telefonoApoderado: '982000080',
        correoApoderado: 'margarita.castro@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente actualizado.',
        fechaRegistro: '2026-03-08T17:00:00.000Z',
        fechaActualizacion: '2026-03-08T17:00:00.000Z'
    },
    {
        id: 'est-seed-81',
        codigo: 'EST-2026-0081',
        dni: '70123481',
        nombres: 'Thiago Emilio',
        apellidos: 'Castro Delgado',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'D',
        correoEstudiante: 'thiago.castro@colegio.edu.pe',
        telefonoEstudiante: '981000081',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Raúl Enrique',
        apellidosApoderado: 'Castro García',
        telefonoApoderado: '982000081',
        correoApoderado: 'raul.castro@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio La Asunción',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-08T17:15:00.000Z',
        fechaActualizacion: '2026-03-08T17:15:00.000Z'
    },
    {
        id: 'est-seed-82',
        codigo: 'EST-2026-0082',
        dni: '70123482',
        nombres: 'Antonella Renata',
        apellidos: 'Delgado Reyes',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'A',
        correoEstudiante: 'antonella.delgado@colegio.edu.pe',
        telefonoEstudiante: '981000082',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Elena Isabel',
        apellidosApoderado: 'Reyes Díaz',
        telefonoApoderado: '982000082',
        correoApoderado: 'elena.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Primer grado, matrícula completa.',
        fechaRegistro: '2026-03-09T08:00:00.000Z',
        fechaActualizacion: '2026-03-09T08:00:00.000Z'
    },
    {
        id: 'est-seed-83',
        codigo: 'EST-2026-0083',
        dni: '70123483',
        nombres: 'Ian Benjamín',
        apellidos: 'Reyes Chávez',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'B',
        correoEstudiante: 'ian.reyes@colegio.edu.pe',
        telefonoEstudiante: '981000083',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Carlos Eduardo',
        apellidosApoderado: 'Reyes Silva',
        telefonoApoderado: '982000083',
        correoApoderado: 'carlos.reyes@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T08:15:00.000Z',
        fechaActualizacion: '2026-03-09T08:15:00.000Z'
    },
    {
        id: 'est-seed-84',
        codigo: 'EST-2026-0084',
        dni: '70123484',
        nombres: 'Luciana Camila',
        apellidos: 'Chávez García',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'C',
        correoEstudiante: 'luciana.chavez@colegio.edu.pe',
        telefonoEstudiante: '981000084',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Roxana Patricia',
        apellidosApoderado: 'García Torres',
        telefonoApoderado: '982000084',
        correoApoderado: 'roxana.garcia@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia regular.',
        fechaRegistro: '2026-03-09T08:30:00.000Z',
        fechaActualizacion: '2026-03-09T08:30:00.000Z'
    },
    {
        id: 'est-seed-85',
        codigo: 'EST-2026-0085',
        dni: '70123485',
        nombres: 'Noah Andrés',
        apellidos: 'García Díaz',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'A',
        correoEstudiante: 'noah.garcia@colegio.edu.pe',
        telefonoEstudiante: '981000085',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'José Luis',
        apellidosApoderado: 'Díaz López',
        telefonoApoderado: '982000085',
        correoApoderado: 'jose.diaz@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Documentación validada.',
        fechaRegistro: '2026-03-09T08:45:00.000Z',
        fechaActualizacion: '2026-03-09T08:45:00.000Z'
    },
    {
        id: 'est-seed-86',
        codigo: 'EST-2026-0086',
        dni: '70123486',
        nombres: 'Sofía Belén',
        apellidos: 'Díaz Silva',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'B',
        correoEstudiante: 'sofia.diaz@colegio.edu.pe',
        telefonoEstudiante: '981000086',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Mariana Esther',
        apellidosApoderado: 'Silva Cruz',
        telefonoApoderado: '982000086',
        correoApoderado: 'mariana.silva@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80017 María Negrón Ugarte',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-09T09:00:00.000Z',
        fechaActualizacion: '2026-03-09T09:00:00.000Z'
    },
    {
        id: 'est-seed-87',
        codigo: 'EST-2026-0087',
        dni: '70123487',
        nombres: 'Lucas Mateo',
        apellidos: 'Silva Torres',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'C',
        correoEstudiante: 'lucas.silva@colegio.edu.pe',
        telefonoEstudiante: '981000087',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Alberto Javier',
        apellidosApoderado: 'Silva Morales',
        telefonoApoderado: '982000087',
        correoApoderado: 'alberto.silva@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T09:15:00.000Z',
        fechaActualizacion: '2026-03-09T09:15:00.000Z'
    },
    {
        id: 'est-seed-88',
        codigo: 'EST-2026-0088',
        dni: '70123488',
        nombres: 'Emma Lucía',
        apellidos: 'Torres López',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'A',
        correoEstudiante: 'emma.torres@colegio.edu.pe',
        telefonoEstudiante: '981000088',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Karina Paola',
        apellidosApoderado: 'López Peña',
        telefonoApoderado: '982000088',
        correoApoderado: 'karina.lopez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-09T09:30:00.000Z',
        fechaActualizacion: '2026-03-09T09:30:00.000Z'
    },
    {
        id: 'est-seed-89',
        codigo: 'EST-2026-0089',
        dni: '70123489',
        nombres: 'Maximiliano José',
        apellidos: 'López Cruz',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'B',
        correoEstudiante: 'maximiliano.lopez@colegio.edu.pe',
        telefonoEstudiante: '981000089',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Fernando Raúl',
        apellidosApoderado: 'López Rojas',
        telefonoApoderado: '982000089',
        correoApoderado: 'fernando.lopez@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio San Vicente',
        observaciones: 'Traslado externo completado.',
        fechaRegistro: '2026-03-09T09:45:00.000Z',
        fechaActualizacion: '2026-03-09T09:45:00.000Z'
    },
    {
        id: 'est-seed-90',
        codigo: 'EST-2026-0090',
        dni: '70123490',
        nombres: 'Isabella Sofía',
        apellidos: 'Cruz Morales',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'C',
        correoEstudiante: 'isabella.cruz@colegio.edu.pe',
        telefonoEstudiante: '981000090',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Diana Isabel',
        apellidosApoderado: 'Morales Flores',
        telefonoApoderado: '982000090',
        correoApoderado: 'diana.morales2@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-09T10:00:00.000Z',
        fechaActualizacion: '2026-03-09T10:00:00.000Z'
    },
    {
        id: 'est-seed-91',
        codigo: 'EST-2026-0091',
        dni: '70123491',
        nombres: 'Bastian Tomás',
        apellidos: 'Morales Peña',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'A',
        correoEstudiante: 'bastian.morales@colegio.edu.pe',
        telefonoEstudiante: '981000091',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Hugo Enrique',
        apellidosApoderado: 'Morales Castro',
        telefonoApoderado: '982000091',
        correoApoderado: 'hugo.morales@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T10:15:00.000Z',
        fechaActualizacion: '2026-03-09T10:15:00.000Z'
    },
    {
        id: 'est-seed-92',
        codigo: 'EST-2026-0092',
        dni: '70123492',
        nombres: 'Ximena Nicole',
        apellidos: 'Peña Rojas',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'B',
        correoEstudiante: 'ximena.pena@colegio.edu.pe',
        telefonoEstudiante: '981000092',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Paola Andrea',
        apellidosApoderado: 'Rojas Delgado',
        telefonoApoderado: '982000092',
        correoApoderado: 'paola.rojas@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia regular.',
        fechaRegistro: '2026-03-09T10:30:00.000Z',
        fechaActualizacion: '2026-03-09T10:30:00.000Z'
    },
    {
        id: 'est-seed-93',
        codigo: 'EST-2026-0093',
        dni: '70123493',
        nombres: 'Gabriel Emiliano',
        apellidos: 'Rojas Flores',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'C',
        correoEstudiante: 'gabriel.rojas@colegio.edu.pe',
        telefonoEstudiante: '981000093',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Marco César',
        apellidosApoderado: 'Rojas Reyes',
        telefonoApoderado: '982000093',
        correoApoderado: 'marco.rojas@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-09T10:45:00.000Z',
        fechaActualizacion: '2026-03-09T10:45:00.000Z'
    },
    {
        id: 'est-seed-94',
        codigo: 'EST-2026-0094',
        dni: '70123494',
        nombres: 'Ariana Valentina',
        apellidos: 'Flores Castro',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'A',
        correoEstudiante: 'ariana.flores@colegio.edu.pe',
        telefonoEstudiante: '981000094',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Sandra Lucía',
        apellidosApoderado: 'Castro Chávez',
        telefonoApoderado: '982000094',
        correoApoderado: 'sandra.castro@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-09T11:00:00.000Z',
        fechaActualizacion: '2026-03-09T11:00:00.000Z'
    },
    {
        id: 'est-seed-95',
        codigo: 'EST-2026-0095',
        dni: '70123495',
        nombres: 'Matías Adrián',
        apellidos: 'Castro Delgado',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'B',
        correoEstudiante: 'matias.castro@colegio.edu.pe',
        telefonoEstudiante: '981000095',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Silvia Elena',
        apellidosApoderado: 'Delgado Reyes',
        telefonoApoderado: '982000095',
        correoApoderado: 'silvia.delgado@yahoo.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80003 María Alvarado',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-09T11:15:00.000Z',
        fechaActualizacion: '2026-03-09T11:15:00.000Z'
    },
    {
        id: 'est-seed-96',
        codigo: 'EST-2026-0096',
        dni: '70123496',
        nombres: 'Renata Belén',
        apellidos: 'Delgado Reyes',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'C',
        correoEstudiante: 'renata.delgado@colegio.edu.pe',
        telefonoEstudiante: '981000096',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Verónica Rosa',
        apellidosApoderado: 'Reyes Chávez',
        telefonoApoderado: '982000096',
        correoApoderado: 'veronica.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T11:30:00.000Z',
        fechaActualizacion: '2026-03-09T11:30:00.000Z'
    },
    {
        id: 'est-seed-97',
        codigo: 'EST-2026-0097',
        dni: '70123497',
        nombres: 'Alejandro Joaquín',
        apellidos: 'Reyes Chávez',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'A',
        correoEstudiante: 'alejandro.reyes@colegio.edu.pe',
        telefonoEstudiante: '981000097',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Luis Miguel',
        apellidosApoderado: 'Reyes García',
        telefonoApoderado: '982000097',
        correoApoderado: 'luis.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sexto grado, documentación conforme.',
        fechaRegistro: '2026-03-09T11:45:00.000Z',
        fechaActualizacion: '2026-03-09T11:45:00.000Z'
    },
    {
        id: 'est-seed-98',
        codigo: 'EST-2026-0098',
        dni: '70123498',
        nombres: 'Daniela Sofía',
        apellidos: 'Chávez García',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'B',
        correoEstudiante: 'daniela.chavez2@colegio.edu.pe',
        telefonoEstudiante: '981000098',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Lourdes Isabel',
        apellidosApoderado: 'García Díaz',
        telefonoApoderado: '982000098',
        correoApoderado: 'lourdes.garcia@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-09T12:00:00.000Z',
        fechaActualizacion: '2026-03-09T12:00:00.000Z'
    },
    {
        id: 'est-seed-99',
        codigo: 'EST-2026-0099',
        dni: '70123499',
        nombres: 'Sebastián Andrés',
        apellidos: 'García Díaz',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'C',
        correoEstudiante: 'sebastian.garcia@colegio.edu.pe',
        telefonoEstudiante: '981000099',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Óscar Javier',
        apellidosApoderado: 'García Silva',
        telefonoApoderado: '982000099',
        correoApoderado: 'oscar.garcia@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-09T12:15:00.000Z',
        fechaActualizacion: '2026-03-09T12:15:00.000Z'
    },
    {
        id: 'est-seed-100',
        codigo: 'EST-2026-0100',
        dni: '70123500',
        nombres: 'Fiorella Camila',
        apellidos: 'Díaz Silva',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'A',
        correoEstudiante: 'fiorella.diaz@colegio.edu.pe',
        telefonoEstudiante: '981000100',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Elizabeth Paola',
        apellidosApoderado: 'Silva Torres',
        telefonoApoderado: '982000100',
        correoApoderado: 'elizabeth.silva@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Primer año de secundaria.',
        fechaRegistro: '2026-03-09T12:30:00.000Z',
        fechaActualizacion: '2026-03-09T12:30:00.000Z'
    },
    {
        id: 'est-seed-101',
        codigo: 'EST-2026-0101',
        dni: '70123501',
        nombres: 'Joaquín Mateo',
        apellidos: 'Silva Torres',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'B',
        correoEstudiante: 'joaquin.silva@colegio.edu.pe',
        telefonoEstudiante: '981000101',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Ricardo Manuel',
        apellidosApoderado: 'Silva López',
        telefonoApoderado: '982000101',
        correoApoderado: 'ricardo.silva@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T12:45:00.000Z',
        fechaActualizacion: '2026-03-09T12:45:00.000Z'
    },
    {
        id: 'est-seed-102',
        codigo: 'EST-2026-0102',
        dni: '70123502',
        nombres: 'Mariana Isabel',
        apellidos: 'Torres López',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'C',
        correoEstudiante: 'mariana.torres@colegio.edu.pe',
        telefonoEstudiante: '981000102',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Nancy Esther',
        apellidosApoderado: 'López Cruz',
        telefonoApoderado: '982000102',
        correoApoderado: 'nancy.lopez@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80819 Elías Aguirre',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-09T13:00:00.000Z',
        fechaActualizacion: '2026-03-09T13:00:00.000Z'
    },
    {
        id: 'est-seed-103',
        codigo: 'EST-2026-0103',
        dni: '70123503',
        nombres: 'Rodrigo Nicolás',
        apellidos: 'López Cruz',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'D',
        correoEstudiante: 'rodrigo.lopez@colegio.edu.pe',
        telefonoEstudiante: '981000103',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Walter José',
        apellidosApoderado: 'López Morales',
        telefonoApoderado: '982000103',
        correoApoderado: 'walter.lopez@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-09T13:15:00.000Z',
        fechaActualizacion: '2026-03-09T13:15:00.000Z'
    },
    {
        id: 'est-seed-104',
        codigo: 'EST-2026-0104',
        dni: '70123504',
        nombres: 'Jimena Lucía',
        apellidos: 'Cruz Morales',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'A',
        correoEstudiante: 'jimena.cruz@colegio.edu.pe',
        telefonoEstudiante: '981000104',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Marisol Patricia',
        apellidosApoderado: 'Morales Peña',
        telefonoApoderado: '982000104',
        correoApoderado: 'marisol.morales@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-09T13:30:00.000Z',
        fechaActualizacion: '2026-03-09T13:30:00.000Z'
    },
    {
        id: 'est-seed-105',
        codigo: 'EST-2026-0105',
        dni: '70123505',
        nombres: 'Emiliano Tomás',
        apellidos: 'Morales Peña',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'B',
        correoEstudiante: 'emiliano.morales@colegio.edu.pe',
        telefonoEstudiante: '981000105',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Carmen Rosa',
        apellidosApoderado: 'Peña Rojas',
        telefonoApoderado: '982000105',
        correoApoderado: 'carmen.pena@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia regular.',
        fechaRegistro: '2026-03-09T13:45:00.000Z',
        fechaActualizacion: '2026-03-09T13:45:00.000Z'
    },
    {
        id: 'est-seed-106',
        codigo: 'EST-2026-0106',
        dni: '70123506',
        nombres: 'Alessia Belén',
        apellidos: 'Peña Rojas',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'C',
        correoEstudiante: 'alessia.pena@colegio.edu.pe',
        telefonoEstudiante: '981000106',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Silvia Janet',
        apellidosApoderado: 'Rojas Flores',
        telefonoApoderado: '982000106',
        correoApoderado: 'silvia.rojas@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T14:00:00.000Z',
        fechaActualizacion: '2026-03-09T14:00:00.000Z'
    },
    {
        id: 'est-seed-107',
        codigo: 'EST-2026-0107',
        dni: '70123507',
        nombres: 'Ángel Gabriel',
        apellidos: 'Rojas Flores',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'D',
        correoEstudiante: 'angel.rojas@colegio.edu.pe',
        telefonoEstudiante: '981000107',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Manuel Enrique',
        apellidosApoderado: 'Rojas Castro',
        telefonoApoderado: '982000107',
        correoApoderado: 'manuel.rojas@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-09T14:15:00.000Z',
        fechaActualizacion: '2026-03-09T14:15:00.000Z'
    },
    {
        id: 'est-seed-108',
        codigo: 'EST-2026-0108',
        dni: '70123508',
        nombres: 'Stephany Sofía',
        apellidos: 'Flores Castro',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'A',
        correoEstudiante: 'stephany.flores@colegio.edu.pe',
        telefonoEstudiante: '981000108',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Rocío Isabel',
        apellidosApoderado: 'Castro Delgado',
        telefonoApoderado: '982000108',
        correoApoderado: 'rocio.castro2@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio Santa Clara',
        observaciones: 'Traslado externo con ficha SIAGIE.',
        fechaRegistro: '2026-03-09T14:30:00.000Z',
        fechaActualizacion: '2026-03-09T14:30:00.000Z'
    },
    {
        id: 'est-seed-109',
        codigo: 'EST-2026-0109',
        dni: '70123509',
        nombres: 'Franco Emiliano',
        apellidos: 'Castro Delgado',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'B',
        correoEstudiante: 'franco.castro@colegio.edu.pe',
        telefonoEstudiante: '981000109',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Julio Alberto',
        apellidosApoderado: 'Castro Reyes',
        telefonoApoderado: '982000109',
        correoApoderado: 'julio.castro@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-09T14:45:00.000Z',
        fechaActualizacion: '2026-03-09T14:45:00.000Z'
    },
    {
        id: 'est-seed-110',
        codigo: 'EST-2026-0110',
        dni: '70123510',
        nombres: 'Kiara Valentina',
        apellidos: 'Delgado Reyes',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'C',
        correoEstudiante: 'kiara.delgado@colegio.edu.pe',
        telefonoEstudiante: '981000110',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Ana Cecilia',
        apellidosApoderado: 'Reyes Chávez',
        telefonoApoderado: '982000110',
        correoApoderado: 'ana.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T15:00:00.000Z',
        fechaActualizacion: '2026-03-09T15:00:00.000Z'
    },
    {
        id: 'est-seed-111',
        codigo: 'EST-2026-0111',
        dni: '70123511',
        nombres: 'Caleb Joaquín',
        apellidos: 'Reyes Chávez',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'D',
        correoEstudiante: 'caleb.reyes@colegio.edu.pe',
        telefonoEstudiante: '981000111',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Pedro José',
        apellidosApoderado: 'Reyes García',
        telefonoApoderado: '982000111',
        correoApoderado: 'pedro.reyes@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-09T15:15:00.000Z',
        fechaActualizacion: '2026-03-09T15:15:00.000Z'
    },
    {
        id: 'est-seed-112',
        codigo: 'EST-2026-0112',
        dni: '70123512',
        nombres: 'Abril Nicole',
        apellidos: 'Chávez García',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'A',
        correoEstudiante: 'abril.chavez@colegio.edu.pe',
        telefonoEstudiante: '981000112',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Brenda María',
        apellidosApoderado: 'García Díaz',
        telefonoApoderado: '982000112',
        correoApoderado: 'brenda.garcia@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-09T15:30:00.000Z',
        fechaActualizacion: '2026-03-09T15:30:00.000Z'
    },
    {
        id: 'est-seed-113',
        codigo: 'EST-2026-0113',
        dni: '70123513',
        nombres: 'Zoe Camila',
        apellidos: 'García Díaz',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'B',
        correoEstudiante: 'zoe.garcia@colegio.edu.pe',
        telefonoEstudiante: '981000113',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Katia Esther',
        apellidosApoderado: 'Díaz Silva',
        telefonoApoderado: '982000113',
        correoApoderado: 'katia.diaz@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T15:45:00.000Z',
        fechaActualizacion: '2026-03-09T15:45:00.000Z'
    },
    {
        id: 'est-seed-114',
        codigo: 'EST-2026-0114',
        dni: '70123514',
        nombres: 'Ethan Adrián',
        apellidos: 'Díaz Silva',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'C',
        correoEstudiante: 'ethan.diaz@colegio.edu.pe',
        telefonoEstudiante: '981000114',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Enrique Luis',
        apellidosApoderado: 'Díaz Torres',
        telefonoApoderado: '982000114',
        correoApoderado: 'enrique.diaz@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia regular.',
        fechaRegistro: '2026-03-09T16:00:00.000Z',
        fechaActualizacion: '2026-03-09T16:00:00.000Z'
    },
    {
        id: 'est-seed-115',
        codigo: 'EST-2026-0115',
        dni: '70123515',
        nombres: 'Alma Isabel',
        apellidos: 'Silva Torres',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'D',
        correoEstudiante: 'alma.silva@colegio.edu.pe',
        telefonoEstudiante: '981000115',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Nelly Rosa',
        apellidosApoderado: 'Torres López',
        telefonoApoderado: '982000115',
        correoApoderado: 'nelly.torres2@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80006 Ricardo Palma',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-09T16:15:00.000Z',
        fechaActualizacion: '2026-03-09T16:15:00.000Z'
    },
    {
        id: 'est-seed-116',
        codigo: 'EST-2026-0116',
        dni: '70123516',
        nombres: 'Iker Benjamín',
        apellidos: 'Torres López',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'A',
        correoEstudiante: 'iker.torres@colegio.edu.pe',
        telefonoEstudiante: '981000116',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Alonso Raúl',
        apellidosApoderado: 'Torres Cruz',
        telefonoApoderado: '982000116',
        correoApoderado: 'alonso.torres@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Quinto año, matrícula completa.',
        fechaRegistro: '2026-03-09T16:30:00.000Z',
        fechaActualizacion: '2026-03-09T16:30:00.000Z'
    },
    {
        id: 'est-seed-117',
        codigo: 'EST-2026-0117',
        dni: '70123517',
        nombres: 'Maite Sofía',
        apellidos: 'López Cruz',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'B',
        correoEstudiante: 'maite.lopez@colegio.edu.pe',
        telefonoEstudiante: '981000117',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Janet Elena',
        apellidosApoderado: 'Cruz Morales',
        telefonoApoderado: '982000117',
        correoApoderado: 'janet.cruz@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-09T16:45:00.000Z',
        fechaActualizacion: '2026-03-09T16:45:00.000Z'
    },
    {
        id: 'est-seed-118',
        codigo: 'EST-2026-0118',
        dni: '70123518',
        nombres: 'Jaden Andrés',
        apellidos: 'Cruz Morales',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'C',
        correoEstudiante: 'jaden.cruz@colegio.edu.pe',
        telefonoEstudiante: '981000118',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Darío César',
        apellidosApoderado: 'Cruz Peña',
        telefonoApoderado: '982000118',
        correoApoderado: 'dario.cruz@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente actualizado.',
        fechaRegistro: '2026-03-09T17:00:00.000Z',
        fechaActualizacion: '2026-03-09T17:00:00.000Z'
    },
    {
        id: 'est-seed-119',
        codigo: 'EST-2026-0119',
        dni: '70123519',
        nombres: 'Mía Belén',
        apellidos: 'Morales Peña',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'D',
        correoEstudiante: 'mia.morales@colegio.edu.pe',
        telefonoEstudiante: '981000119',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Liliana Paola',
        apellidosApoderado: 'Peña Rojas',
        telefonoApoderado: '982000119',
        correoApoderado: 'liliana.pena@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Matrícula confirmada.',
        fechaRegistro: '2026-03-09T17:15:00.000Z',
        fechaActualizacion: '2026-03-09T17:15:00.000Z'
    },
    {
        id: 'est-seed-120',
        codigo: 'EST-2026-0120',
        dni: '70123520',
        nombres: 'Luka Joaquín',
        apellidos: 'Peña Rojas',
        nivel: 'Primaria',
        grado: 1,
        seccion: 'A',
        correoEstudiante: 'luka.pena@colegio.edu.pe',
        telefonoEstudiante: '981000120',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Ernesto Javier',
        apellidosApoderado: 'Peña Flores',
        telefonoApoderado: '982000120',
        correoApoderado: 'ernesto.pena@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Primer grado, matrícula regular.',
        fechaRegistro: '2026-03-10T08:00:00.000Z',
        fechaActualizacion: '2026-03-10T08:00:00.000Z'
    },
    {
        id: 'est-seed-121',
        codigo: 'EST-2026-0121',
        dni: '70123521',
        nombres: 'Amara Valentina',
        apellidos: 'Rojas Flores',
        nivel: 'Primaria',
        grado: 2,
        seccion: 'B',
        correoEstudiante: 'amara.rojas@colegio.edu.pe',
        telefonoEstudiante: '981000121',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Evelyn Isabel',
        apellidosApoderado: 'Flores Castro',
        telefonoApoderado: '982000121',
        correoApoderado: 'evelyn.flores@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-10T08:15:00.000Z',
        fechaActualizacion: '2026-03-10T08:15:00.000Z'
    },
    {
        id: 'est-seed-122',
        codigo: 'EST-2026-0122',
        dni: '70123522',
        nombres: 'Enzo Mateo',
        apellidos: 'Flores Castro',
        nivel: 'Primaria',
        grado: 3,
        seccion: 'C',
        correoEstudiante: 'enzo.flores@colegio.edu.pe',
        telefonoEstudiante: '981000122',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Mauricio Raúl',
        apellidosApoderado: 'Flores Delgado',
        telefonoApoderado: '982000122',
        correoApoderado: 'mauricio.flores@hotmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'I.E. 80015 Corazón de Jesús',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-10T08:30:00.000Z',
        fechaActualizacion: '2026-03-10T08:30:00.000Z'
    },
    {
        id: 'est-seed-123',
        codigo: 'EST-2026-0123',
        dni: '70123523',
        nombres: 'Catalina Camila',
        apellidos: 'Castro Delgado',
        nivel: 'Primaria',
        grado: 4,
        seccion: 'A',
        correoEstudiante: 'catalina.castro@colegio.edu.pe',
        telefonoEstudiante: '981000123',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Yolanda Esther',
        apellidosApoderado: 'Delgado Reyes',
        telefonoApoderado: '982000123',
        correoApoderado: 'yolanda.delgado@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-10T08:45:00.000Z',
        fechaActualizacion: '2026-03-10T08:45:00.000Z'
    },
    {
        id: 'est-seed-124',
        codigo: 'EST-2026-0124',
        dni: '70123524',
        nombres: 'Milo Nicolás',
        apellidos: 'Delgado Reyes',
        nivel: 'Primaria',
        grado: 5,
        seccion: 'B',
        correoEstudiante: 'milo.delgado@colegio.edu.pe',
        telefonoEstudiante: '981000124',
        parentescoApoderado: 'Apoderado / Tutor',
        nombresApoderado: 'Cinthia Patricia',
        apellidosApoderado: 'Reyes Chávez',
        telefonoApoderado: '982000124',
        correoApoderado: 'cinthia.reyes@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Asistencia regular.',
        fechaRegistro: '2026-03-10T09:00:00.000Z',
        fechaActualizacion: '2026-03-10T09:00:00.000Z'
    },
    {
        id: 'est-seed-125',
        codigo: 'EST-2026-0125',
        dni: '70123525',
        nombres: 'Victoria Sofía',
        apellidos: 'Reyes Chávez',
        nivel: 'Primaria',
        grado: 6,
        seccion: 'C',
        correoEstudiante: 'victoria.reyes@colegio.edu.pe',
        telefonoEstudiante: '981000125',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Mirella Rosa',
        apellidosApoderado: 'Chávez García',
        telefonoApoderado: '982000125',
        correoApoderado: 'mirella.chavez@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sexto grado, matrícula confirmada.',
        fechaRegistro: '2026-03-10T09:15:00.000Z',
        fechaActualizacion: '2026-03-10T09:15:00.000Z'
    },
    {
        id: 'est-seed-126',
        codigo: 'EST-2026-0126',
        dni: '70123526',
        nombres: 'Cristóbal Emiliano',
        apellidos: 'Chávez García',
        nivel: 'Secundaria',
        grado: 1,
        seccion: 'A',
        correoEstudiante: 'cristobal.chavez@colegio.edu.pe',
        telefonoEstudiante: '981000126',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Félix José',
        apellidosApoderado: 'Chávez Díaz',
        telefonoApoderado: '982000126',
        correoApoderado: 'felix.chavez@yahoo.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Primer año, sección A.',
        fechaRegistro: '2026-03-10T09:30:00.000Z',
        fechaActualizacion: '2026-03-10T09:30:00.000Z'
    },
    {
        id: 'est-seed-127',
        codigo: 'EST-2026-0127',
        dni: '70123527',
        nombres: 'Julieta Belén',
        apellidos: 'García Díaz',
        nivel: 'Secundaria',
        grado: 2,
        seccion: 'B',
        correoEstudiante: 'julieta.garcia@colegio.edu.pe',
        telefonoEstudiante: '981000127',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Norma Isabel',
        apellidosApoderado: 'Díaz Silva',
        telefonoApoderado: '982000127',
        correoApoderado: 'norma.diaz@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Sin observaciones.',
        fechaRegistro: '2026-03-10T09:45:00.000Z',
        fechaActualizacion: '2026-03-10T09:45:00.000Z'
    },
    {
        id: 'est-seed-128',
        codigo: 'EST-2026-0128',
        dni: '70123528',
        nombres: 'Bruno Joaquín',
        apellidos: 'Díaz Silva',
        nivel: 'Secundaria',
        grado: 3,
        seccion: 'C',
        correoEstudiante: 'bruno.diaz@colegio.edu.pe',
        telefonoEstudiante: '981000128',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Gustavo Enrique',
        apellidosApoderado: 'Díaz Torres',
        telefonoApoderado: '982000128',
        correoApoderado: 'gustavo.diaz@gmail.com',
        estado: 'Trasladado',
        modalidadIngreso: 'Traslado Externo Entrante',
        colegioProcedencia: 'Colegio San Juan',
        observaciones: 'Traslado externo registrado.',
        fechaRegistro: '2026-03-10T10:00:00.000Z',
        fechaActualizacion: '2026-03-10T10:00:00.000Z'
    },
    {
        id: 'est-seed-129',
        codigo: 'EST-2026-0129',
        dni: '70123529',
        nombres: 'Rafaela Abril',
        apellidos: 'Silva Torres',
        nivel: 'Secundaria',
        grado: 4,
        seccion: 'D',
        correoEstudiante: 'rafaela.silva@colegio.edu.pe',
        telefonoEstudiante: '981000129',
        parentescoApoderado: 'Madre',
        nombresApoderado: 'Susana Paola',
        apellidosApoderado: 'Torres López',
        telefonoApoderado: '982000129',
        correoApoderado: 'susana.torres@gmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Expediente completo.',
        fechaRegistro: '2026-03-10T10:15:00.000Z',
        fechaActualizacion: '2026-03-10T10:15:00.000Z'
    },
    {
        id: 'est-seed-130',
        codigo: 'EST-2026-0130',
        dni: '70123530',
        nombres: 'Dante Andrés',
        apellidos: 'Torres López',
        nivel: 'Secundaria',
        grado: 5,
        seccion: 'A',
        correoEstudiante: 'dante.torres@colegio.edu.pe',
        telefonoEstudiante: '981000130',
        parentescoApoderado: 'Padre',
        nombresApoderado: 'Héctor Raúl',
        apellidosApoderado: 'Torres Cruz',
        telefonoApoderado: '982000130',
        correoApoderado: 'hector.torres@hotmail.com',
        estado: 'Activo',
        modalidadIngreso: 'Regular',
        colegioProcedencia: '',
        observaciones: 'Quinto año, sección A, matrícula completa.',
        fechaRegistro: '2026-03-10T10:30:00.000Z',
        fechaActualizacion: '2026-03-10T10:30:00.000Z'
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
        '#1d4ed8'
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

                storeDocs.clear();
                for (const doc of this.documentos) {
                    const dataUrl = doc.dataUrl || this.archivosEnMemoria.get(doc.id) || '';
                    storeDocs.put({ ...doc, dataUrl });
                }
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
