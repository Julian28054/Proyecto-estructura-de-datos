const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = 3000;

// Implementación simple de Árbol B (B-Tree) en JavaScript puro
class BTreeNode {
    constructor(t, leaf = true) {
        this.t = t; // Grado mínimo
        this.leaf = leaf;
        this.keys = [];
        this.children = [];
        this.values = []; // Para almacenar valores asociados a las claves
    }
}

class BTree {
    constructor(t = 2) {
        this.root = new BTreeNode(t, true);
        this.t = t;
    }

    // Buscar una clave
    search(node, key) {
        let i = 0;
        while (i < node.keys.length && key > node.keys[i]) {
            i++;
        }
        if (i < node.keys.length && key === node.keys[i]) {
            return node.values[i];
        }
        if (node.leaf) {
            return null;
        }
        return this.search(node.children[i], key);
    }

    // Insertar una clave-valor
    insert(key, value) {
        const root = this.root;
        if (root.keys.length === 2 * this.t - 1) {
            const newRoot = new BTreeNode(this.t, false);
            newRoot.children.push(root);
            this.splitChild(newRoot, 0);
            this.root = newRoot;
        }
        this.insertNonFull(this.root, key, value);
    }

    insertNonFull(node, key, value) {
        let i = node.keys.length - 1;
        if (node.leaf) {
            while (i >= 0 && key < node.keys[i]) {
                i--;
            }
            node.keys.splice(i + 1, 0, key);
            node.values.splice(i + 1, 0, value);
        } else {
            while (i >= 0 && key < node.keys[i]) {
                i--;
            }
            i++;
            if (node.children[i].keys.length === 2 * this.t - 1) {
                this.splitChild(node, i);
                if (key > node.keys[i]) {
                    i++;
                }
            }
            this.insertNonFull(node.children[i], key, value);
        }
    }

    splitChild(parent, i) {
        const t = this.t;
        const y = parent.children[i];
        const z = new BTreeNode(t, y.leaf);
        parent.children.splice(i + 1, 0, z);
        parent.keys.splice(i, 0, y.keys[t - 1]);
        parent.values.splice(i, 0, y.values[t - 1]);
        z.keys = y.keys.splice(t);
        z.values = y.values.splice(t);
        if (!y.leaf) {
            z.children = y.children.splice(t);
        }
    }

    // Método público para buscar
    get(key) {
        return this.search(this.root, key);
    }

    // Método público para insertar
    put(key, value) {
        this.insert(key, value);
    }
}

// Árboles B en memoria para búsquedas rápidas
let btreeIds = new BTree();  // Clave: ID (número), Valor: índice secuencial (número)
let btreeNombres = new BTree();  // Clave: nombre (string minúsculas), Valor: array de índices secuenciales

// Middlewares
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cors());

// Ruta GET para probar
app.get('/data', (req, res) => {
    console.log('hicieron get');
    res.send('hicieron get');
});

// Función auxiliar para actualizar los índices y Árboles B
function actualizarIndice() {
    const archivoPacientes = 'pacientes.txt';
    const archivoIndice = 'indices.txt';
    const archivoIndiceNombres = 'indices_nombres.txt';
    
    if (!fs.existsSync(archivoPacientes)) {
        console.log('No hay pacientes.txt para indexar');
        return;
    }
    
    try {
        const contenido = fs.readFileSync(archivoPacientes, 'utf8');
        const lineas = contenido.split('\n').filter(linea => linea.trim() !== '');
        
        // Limpiar Árboles B antes de recargar
        btreeIds = new BTree();
        btreeNombres = new BTree();
        
        // Asignar índices secuenciales basados en orden de inserción
        const indiceMap = {};  // Para indices.txt: ID -> índice secuencial
        const nombresMap = {};  // Para indices_nombres.txt: nombre -> lista de índices secuenciales
        
        lineas.forEach((linea, index) => {
            const partes = linea.split('|').map(p => p.trim());
            const idPart = partes[0]; // "ID: 123"
            const nombrePart = partes[1]; // "Nombre: julian"
            if (idPart && idPart.startsWith('ID: ') && nombrePart && nombrePart.startsWith('Nombre: ')) {
                const id = parseInt(idPart.split(': ')[1].trim());
                const nombre = nombrePart.split(': ')[1].trim().toLowerCase();  // Normalizar a minúsculas
                const indiceSecuencial = index + 1;
                
                indiceMap[id] = indiceSecuencial;
                btreeIds.put(id, indiceSecuencial);  // Cargar en Árbol B
                
                // Agregar al mapa de nombres
                if (!nombresMap[nombre]) {
                    nombresMap[nombre] = [];
                }
                nombresMap[nombre].push(indiceSecuencial);
            }
        });
        
        // Actualizar indices.txt: ordenado por ID ascendente, formato "índice: ID"
        const clavesOrdenadas = Object.keys(indiceMap).sort((a, b) => parseInt(a) - parseInt(b));
        let contenidoIndice = '';
        clavesOrdenadas.forEach(clave => {
            contenidoIndice += `${indiceMap[clave]}: ${clave}\n`;
        });
        fs.writeFileSync(archivoIndice, contenidoIndice.trim());
        console.log('Índice actualizado en indices.txt (ordenado por ID ascendente, formato índice secuencial: ID)');
        
        // Actualizar indices_nombres.txt: ordenado alfabéticamente por nombre, formato "nombre: índices separados por coma"
        const nombresOrdenados = Object.keys(nombresMap).sort();  // Orden alfabético
        let contenidoIndiceNombres = '';
        nombresOrdenados.forEach(nombre => {
            const indices = nombresMap[nombre].join(',');
            contenidoIndiceNombres += `${nombre}: ${indices}\n`;
            btreeNombres.put(nombre, nombresMap[nombre]);  // Cargar en Árbol B
        });
        fs.writeFileSync(archivoIndiceNombres, contenidoIndiceNombres.trim());
        console.log('Índice actualizado en indices_nombres.txt (ordenado alfabéticamente por nombre, formato nombre: índices)');
        console.log('Árboles B actualizados en memoria');
    } catch (error) {
        console.error('Error al actualizar índices:', error);
    }
}

// Ruta POST para recibir y guardar en TXT (con validaciones reforzadas y actualización de índices)
app.post('/data', (req, res) => {
    console.log('=== INICIO DE SOLICITUD POST /data ===');  // Log de inicio
    const nuevoPaciente = req.body;  // { id_del_paciente, Nombre, Muestra_a_analizar }
    console.log('Datos crudos recibidos:', nuevoPaciente);  // Log de datos

    // Validaciones en backend (con logs extras)
    console.log('Verificando campos obligatorios...');  // Log de verificación
    if (!nuevoPaciente.id_del_paciente || !nuevoPaciente.Nombre || !nuevoPaciente.Muestra_a_analizar) {
        console.log('ERROR: Campos vacíos detectados - rechazando solicitud');  // Log de error
        return res.status(400).json({ error: 'Todos los campos son obligatorios.' });
    }
    console.log('Campos obligatorios OK');  // Log de éxito en campos

    const idNum = parseInt(nuevoPaciente.id_del_paciente);
    console.log('Verificando ID numérico positivo... ID parseado:', idNum);  // Log de ID
    if (isNaN(idNum) || idNum <= 0) {
        console.log('ERROR: ID inválido - rechazando solicitud');  // Log de error
        return res.status(400).json({ error: 'El ID debe ser un número entero positivo.' });
    }
    console.log('ID válido');  // Log de éxito en ID

    // Verificar si el ID ya existe
    const archivo = 'pacientes.txt';
    console.log('Verificando unicidad del ID...');  // Log de unicidad
    if (fs.existsSync(archivo)) {
        const contenido = fs.readFileSync(archivo, 'utf8');
        const lineas = contenido.split('\n').filter(linea => linea.trim() !== '');
        const idExiste = lineas.some(linea => linea.includes(`ID: ${idNum} |`));
        if (idExiste) {
            console.log('ERROR: ID ya existe - rechazando solicitud');  // Log de error
            return res.status(400).json({ error: 'El ID ya existe. Debe ser único.' });
        }
    }
    console.log('ID único');  // Log de éxito en unicidad

    // Formato de la línea en el TXT
    const linea = `ID: ${idNum} | Nombre: ${nuevoPaciente.Nombre} | Muestra: ${nuevoPaciente.Muestra_a_analizar} | Fecha: ${new Date().toLocaleString('es-ES')}\n`;
    console.log('Formato de línea a guardar:', linea);  // Log de formato

    try {
        fs.appendFileSync(archivo, linea);
        console.log('ÉXITO: Datos guardados en pacientes.txt');  // Log de guardado
        
        // Actualizar los índices y Árboles B después de guardar
        actualizarIndice();
        
        res.send('Datos guardados exitosamente en TXT');
    } catch (error) {
        console.error('ERROR: Error al guardar en TXT:', error);
        res.status(500).send('Error al guardar datos');
    }
    console.log('=== FIN DE SOLICITUD POST /data ===');  // Log de fin
});

// Ruta GET /buscar/:id - Busca paciente por ID usando el Árbol B (con fallback al TXT principal)
app.get('/buscar/:id', (req, res) => {
    const idBuscado = parseInt(req.params.id.trim());
    console.log(`Buscando paciente con ID: ${idBuscado}`);

    if (isNaN(idBuscado)) {
        console.log('ID no numérico en búsqueda');
        return res.status(400).json({ error: 'ID debe ser numérico' });
    }

    // Buscar en Árbol B de IDs
    const indiceSecuencial = btreeIds.get(idBuscado);
    if (indiceSecuencial !== null) {
        // Recuperar la línea completa de pacientes.txt usando el índice secuencial
        const archivo = 'pacientes.txt';
        if (fs.existsSync(archivo)) {
            try {
                const contenido = fs.readFileSync(archivo, 'utf8');
                const lineas = contenido.split('\n').filter(linea => linea.trim() !== '');
                const lineaPaciente = lineas[indiceSecuencial - 1];  // Índice 1 = línea 0
                if (lineaPaciente) {
                    const partes = lineaPaciente.split('|').map(parte => parte.trim());
                    const paciente = {
                        id: idBuscado.toString(),
                        nombre: partes[1] ? partes[1].split(': ')[1].trim() : 'No disponible',
                        muestra: partes[2] ? partes[2].split(': ')[1].trim() : 'No disponible',
                        fecha: partes[3] ? partes[3].split(': ')[1].trim() : 'No disponible'
                    };
                    console.log('Paciente encontrado vía Árbol B de IDs:', paciente);
                    return res.json(paciente);
                }
            } catch (error) {
                console.error('Error al recuperar línea de pacientes.txt:', error);
            }
        }
    }

    // Fallback: buscar en pacientes.txt si no hay Árbol B o falla
    const archivo = 'pacientes.txt';
    if (!fs.existsSync(archivo)) {
        console.log('Archivo pacientes.txt no existe');
        return res.json({ error: 'No hay datos guardados aún' });
    }

    try {
        const contenido = fs.readFileSync(archivo, 'utf8');
        const lineas = contenido.split('\n').filter(linea => linea.trim() !== '');

        console.log(`Total de líneas en el archivo: ${lineas.length}`);

        const lineaEncontrada = lineas.find(linea => linea.includes(`ID: ${idBuscado} |`));

        if (!lineaEncontrada) {
            console.log(`No se encontró paciente con ID: ${idBuscado}`);
            return res.json({ error: 'Paciente no encontrado' });
        }

        console.log(`Línea encontrada: ${lineaEncontrada}`);

        const partes = lineaEncontrada.split('|').map(parte => parte.trim());
        const paciente = {
            id: idBuscado.toString(),
            nombre: partes[1] ? partes[1].split(': ')[1].trim() : 'No disponible',
            muestra: partes[2] ? partes[2].split(': ')[1].trim() : 'No disponible',
            fecha: partes[3] ? partes[3].split(': ')[1].trim() : 'No disponible'
        };

        console.log('Paciente encontrado:', paciente);
        res.json(paciente);
    } catch (error) {
        console.error('Error al buscar en TXT:', error);
        res.status(500).json({ error: 'Error al leer el archivo' });
    }
});

// Nueva ruta GET /buscar/nombre/:nombre - Busca pacientes por nombre usando el Árbol B (con fallback al TXT principal)
app.get('/buscar/nombre/:nombre', (req, res) => {
    const nombreBuscado = req.params.nombre.trim().toLowerCase();
    console.log(`Buscando pacientes con nombre: ${nombreBuscado}`);

    if (!nombreBuscado) {
        console.log('Nombre vacío en búsqueda');
        return res.status(400).json({ error: 'Nombre requerido' });
    }

    // Buscar en Árbol B de nombres
    const indices = btreeNombres.get(nombreBuscado);
    if (indices && indices.length > 0) {
        // Recuperar las líneas completas de pacientes.txt usando los índices secuenciales
        const archivo = 'pacientes.txt';
        if (fs.existsSync(archivo)) {
            try {
                const contenido = fs.readFileSync(archivo, 'utf8');
                const lineas = contenido.split('\n').filter(linea => linea.trim() !== '');
                
                const pacientesEncontrados = indices.map(indice => {
                    const lineaPaciente = lineas[indice - 1];  // Índice 1 = línea 0
                    if (lineaPaciente) {
                        const partes = lineaPaciente.split('|').map(parte => parte.trim());
                        return {
                            id: partes[0] ? partes[0].split(': ')[1].trim() : 'No disponible',
                            nombre: partes[1] ? partes[1].split(': ')[1].trim() : 'No disponible',
                            muestra: partes[2] ? partes[2].split(': ')[1].trim() : 'No disponible',
                            fecha: partes[3] ? partes[3].split(': ')[1].trim() : 'No disponible'
                        };
                    }
                    return null;
                }).filter(p => p !== null);
                
                if (pacientesEncontrados.length > 0) {
                    console.log('Pacientes encontrados vía Árbol B de nombres:', pacientesEncontrados);
                    return res.json(pacientesEncontrados);
                }
            } catch (error) {
                console.error('Error al recuperar líneas de pacientes.txt:', error);
            }
        }
    }

    // Fallback: buscar en pacientes.txt si no hay Árbol B o falla
    const archivo = 'pacientes.txt';
    if (!fs.existsSync(archivo)) {
        console.log('Archivo pacientes.txt no existe');
        return res.json({ error: 'No hay datos guardados aún' });
    }

    try {
        const contenido = fs.readFileSync(archivo, 'utf8');
        const lineas = contenido.split('\n').filter(linea => linea.trim() !== '');

        console.log(`Total de líneas en el archivo: ${lineas.length}`);

        const pacientesEncontrados = lineas
            .filter(linea => linea.toLowerCase().includes(`nombre: ${nombreBuscado}`) || linea.toLowerCase().includes(`nombre: ${nombreBuscado} `)) // Búsqueda parcial
            .map(linea => {
                const partes = linea.split('|').map(parte => parte.trim());
                return {
                    id: partes[0] ? partes[0].split(': ')[1].trim() : 'No disponible',
                    nombre: partes[1] ? partes[1].split(': ')[1].trim() : 'No disponible',
                    muestra: partes[2] ? partes[2].split(': ')[1].trim() : 'No disponible',
                    fecha: partes[3] ? partes[3].split(': ')[1].trim() : 'No disponible'
                };
            });

        if (pacientesEncontrados.length === 0) {
            console.log(`No se encontraron pacientes con nombre: ${nombreBuscado}`);
            return res.json({ error: 'Paciente no encontrado' });
        }

        console.log('Pacientes encontrados:', pacientesEncontrados);
        res.json(pacientesEncontrados); // Devuelve array si hay múltiples
    } catch (error) {
        console.error('Error al buscar por nombre en TXT:', error);
        res.status(500).json({ error: 'Error al leer el archivo' });
    }
});

// Ruta raíz para confirmar
app.get('/', (req, res) => {
    res.send('Servidor funcionando! Envía datos con POST /data, busca por ID con GET /buscar/:id o por nombre con GET /buscar/nombre/:nombre');
});

app.listen(PORT, () => {
    console.log(`Servidor escuchando en http://localhost:${PORT}`);
    // Inicializar índices y Árboles B al iniciar el servidor si ya hay datos
    actualizarIndice();
});