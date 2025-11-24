// Función para limpiar errores previos
function limpiarErrores() {
    document.getElementById('error-id').style.display = 'none';
    document.getElementById('error-nombre').style.display = 'none';
    document.getElementById('error-muestra').style.display = 'none';
    document.getElementById('resultados').innerHTML = '';  // Limpiar también el área de resultados
}

// Función para mostrar error en un campo específico
function mostrarError(campo, mensaje) {
    const errorSpan = document.getElementById('error-' + campo);
    errorSpan.textContent = mensaje;
    errorSpan.style.display = 'inline';
}

// Código para GUARDAR (con validaciones inline)
const form = document.getElementById('pacientes');
form.addEventListener('submit', (event) => {
    event.preventDefault();
    limpiarErrores();  // Limpiar errores previos

    let id_del_paciente = document.getElementById('id_del_paciente').value.trim();
    let Nombre = document.getElementById('Nombre').value.trim();
    let Muestra_a_analizar = document.getElementById('Muestra_a_analizar').value.trim();

    let hayErrores = false;

    // Validar ID
    if (!id_del_paciente) {
        mostrarError('id', 'Este campo es obligatorio.');
        hayErrores = true;
    } else {
        const idNum = parseInt(id_del_paciente);
        if (isNaN(idNum) || idNum <= 0) {
            mostrarError('id', 'Debe ser un número entero positivo.');
            hayErrores = true;
        }
    }

    // Validar Nombre
    if (!Nombre) {
        mostrarError('nombre', 'Este campo es obligatorio.');
        hayErrores = true;
    }

    // Validar Muestra
    if (!Muestra_a_analizar) {
        mostrarError('muestra', 'Este campo es obligatorio.');
        hayErrores = true;
    }

    // Si hay errores, no enviar
    if (hayErrores) {
        console.log('Errores detectados en frontend - no se envía');
        return;
    }

    // Si todo está bien, enviar
    const idNum = parseInt(id_del_paciente);
    let guardar = { id_del_paciente: idNum.toString(), Nombre, Muestra_a_analizar };
    let guardarJson = JSON.stringify(guardar);
    console.log('Enviando JSON válido:', guardarJson);

    fetch('http://localhost:3000/data', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: guardarJson
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => { throw new Error(err.error || 'Error desconocido'); });
        }
        return response.text();
    })
    .then(data => {
        console.log('Respuesta del servidor (guardar):', data);
        form.reset();
        document.getElementById('resultados').innerHTML = '<p style="color: green;">Paciente guardado exitosamente.</p>';
    })
    .catch(error => {
        console.error('Error en fetch (guardar):', error);
        const mensajeError = error.message;
        
        // Si el error es del ID (como "El ID ya existe"), mostrarlo inline
        if (mensajeError.includes('ID')) {
            mostrarError('id', 'Error al guardar: ' + mensajeError);
        } else {
            // Otros errores (raros) en resultados
            document.getElementById('resultados').innerHTML = `<p style="color: red;">Error al guardar: ${mensajeError}</p>`;
        }
    });
});

// Código para BUSCAR por ID (sin cambios)
const buscarBtn = document.getElementById('buscarBtn');
const resultadosDiv = document.getElementById('resultados');
const idBuscarInput = document.getElementById('idBuscar');

if (buscarBtn && resultadosDiv && idBuscarInput) {
    buscarBtn.addEventListener('click', (event) => {
        event.preventDefault();
        const idBuscado = idBuscarInput.value.trim();

        if (!idBuscado) {
            resultadosDiv.innerHTML = '<p style="color: red;">Por favor, ingresa un ID en el campo de búsqueda.</p>';
            return;
        }

        resultadosDiv.innerHTML = '<p>Buscando...</p>';

        fetch(`http://localhost:3000/buscar/${idBuscado}`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`Error ${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.error) {
                resultadosDiv.innerHTML = `<p style="color: red;">${data.error}</p>`;
            } else {
                resultadosDiv.innerHTML = `
                    <h3>Paciente encontrado:</h3>
                    <p><strong>ID:</strong> ${data.id}</p>
                    <p><strong>Nombre:</strong> ${data.nombre}</p>
                    <p><strong>Muestra:</strong> ${data.muestra}</p>
                    <p><strong>Fecha:</strong> ${data.fecha}</p>
                `;
            }
        })
        .catch(error => {
            resultadosDiv.innerHTML = `<p style="color: red;">Error al buscar: ${error.message}</p>`;
        });
    });
}

// Código para BUSCAR por NOMBRE (nuevo)
const buscarNombreBtn = document.getElementById('buscarNombreBtn');
const nombreBuscarInput = document.getElementById('nombreBuscar');

if (buscarNombreBtn && resultadosDiv && nombreBuscarInput) {
    buscarNombreBtn.addEventListener('click', (event) => {
        event.preventDefault();
        const nombreBuscado = nombreBuscarInput.value.trim();

        if (!nombreBuscado) {
            resultadosDiv.innerHTML = '<p style="color: red;">Por favor, ingresa un nombre en el campo de búsqueda.</p>';
            return;
        }

        resultadosDiv.innerHTML = '<p>Buscando...</p>';

        fetch(`http://localhost:3000/buscar/nombre/${encodeURIComponent(nombreBuscado)}`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`Error ${response.status}: ${response.statusText}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.error) {
                resultadosDiv.innerHTML = `<p style="color: red;">${data.error}</p>`;
            } else {
                // Si es un array (múltiples resultados), mostrar lista
                if (Array.isArray(data)) {
                    let html = '<h3>Pacientes encontrados:</h3>';
                    data.forEach(paciente => {
                        html += `
                            <div style="border-bottom: 1px solid #ccc; margin-bottom: 10px; padding-bottom: 10px;">
                                <p><strong>ID:</strong> ${paciente.id}</p>
                                <p><strong>Nombre:</strong> ${paciente.nombre}</p>
                                <p><strong>Muestra:</strong> ${paciente.muestra}</p>
                                <p><strong>Fecha:</strong> ${paciente.fecha}</p>
                            </div>
                        `;
                    });
                    resultadosDiv.innerHTML = html;
                } else {
                    // Si es un solo objeto (aunque en backend devolvemos array, por si acaso)
                    resultadosDiv.innerHTML = `
                        <h3>Paciente encontrado:</h3>
                        <p><strong>ID:</strong> ${data.id}</p>
                        <p><strong>Nombre:</strong> ${data.nombre}</p>
                        <p><strong>Muestra:</strong> ${data.muestra}</p>
                        <p><strong>Fecha:</strong> ${data.fecha}</p>
                    `;
                }
            }
        })
        .catch(error => {
            resultadosDiv.innerHTML = `<p style="color: red;">Error al buscar: ${error.message}</p>`;
        });
    });
}