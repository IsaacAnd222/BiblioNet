// =================================
// 1. CATÁLOGO DE LIBROS
// =================================

let libros = [];

let claveAdmin = "";

// =================================
// 2. ELEMENTOS DEL HTML
// =================================

const catalogo = document.getElementById("catalogo");

const buscador = document.getElementById("buscador");

const selectorCategoria =
    document.getElementById("categoria");


// =================================
// 3. GENERAR CATEGORÍAS
// =================================

function generarCategorias() {

    const seleccionAnterior =
        selectorCategoria.value;

    const categorias = [
        ...new Set(
            libros.map(libro => libro.categoria)
        )
    ];

    categorias.sort((a, b) =>
        a.localeCompare(b, "es")
    );

    selectorCategoria.replaceChildren(

        new Option("Todas las categorías", "todas")

    );

    categorias.forEach(categoria => {

        selectorCategoria.add(
            new Option(categoria, categoria)
        );

    });

    if (categorias.includes(seleccionAnterior)) {

        selectorCategoria.value = seleccionAnterior;

    }

}

// =================================
// 4. CREAR ELEMENTOS
// =================================

function crearElemento(etiqueta, clase, texto) {

    const elemento = document.createElement(etiqueta);

    elemento.className = clase;
    elemento.textContent = texto;

    return elemento;

}


// =================================
// 5. MOSTRAR LOS LIBROS
// =================================

function mostrarLibros(lista) {

    catalogo.replaceChildren();

    if (lista.length === 0) {

        const mensaje = crearElemento(
            "p",
            "sin-resultados",
            "No se encontraron libros."
        );

        catalogo.appendChild(mensaje);

        return;
    }

    lista.forEach(libro => {

        const ruta =
            "recursos/" + encodeURIComponent(libro.archivo);

        const tarjeta =
            document.createElement("article");

        tarjeta.className = "libro";

        // Portada del libro

        const portada = document.createElement("img");

        portada.className = "portada";

        portada.src = "portadas/" + encodeURIComponent(
            libro.archivo.replace(/\.pdf$/i, ".jpg")
        );

        portada.alt = "Portada de " + libro.titulo;

        portada.loading = "lazy";


        // Portada provisional si no existe la imagen

        portada.addEventListener("error", () => {

            const provisional = crearElemento(
                "div", "portada", "📖"
            );

            portada.replaceWith(provisional);

        });



        // Información del libro

        const titulo = crearElemento(
            "h2", "", libro.titulo
        );

        const autor = crearElemento(
            "p", "autor", libro.autor
        );

        const categoria = crearElemento(
            "span", "categoria", libro.categoria
        );


        // Botones

        const acciones = document.createElement("div");

        acciones.className = "acciones";


        const leer = crearElemento(
            "a", "leer", "Leer"
        );

        leer.href = ruta;
        leer.target = "_blank";
        leer.rel = "noopener";


        const descargar = crearElemento(
            "a", "descargar", "Descargar"
        );

        descargar.href = ruta;
        descargar.download = libro.archivo;


        // Construir la tarjeta

        acciones.append(leer, descargar);


        // Botones de administración

        const administracion =
            document.createElement("div");

        administracion.className = "acciones-admin";


        const editar = crearElemento(
            "button",
            "editar",
            "Editar"
        );

        editar.type = "button";

        editar.addEventListener("click", () => {

            abrirFormulario(libro);

        });

        // Botón eliminar

        const eliminar = crearElemento(
            "button",
            "eliminar",
            "Eliminar"
        );

        eliminar.type = "button";

        eliminar.addEventListener("click", () => {

            eliminarLibro(libro, eliminar);

        });

        administracion.append(editar, eliminar);



        // Construir tarjeta
        tarjeta.append(
            portada,
            categoria,
            titulo,
            autor,
            acciones
        );

        if (claveAdmin) {

            tarjeta.appendChild(administracion);

        }

        catalogo.appendChild(tarjeta);

    });

}


// =================================
// 6. NORMALIZAR TEXTO
// =================================

function normalizar(texto) {

    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

}


// =================================
// 7. BUSCADOR Y FILTROS
// =================================

function filtrarLibros() {

    const busqueda = normalizar(buscador.value);

    const categoriaSeleccionada =
        selectorCategoria.value;

    const resultados = libros.filter(libro => {

        const contenido = normalizar(
            libro.titulo + " " + libro.autor
        );

        const coincideBusqueda =
            contenido.includes(busqueda);

        const coincideCategoria =
            categoriaSeleccionada === "todas" ||
            libro.categoria === categoriaSeleccionada;

        return coincideBusqueda && coincideCategoria;

    });

    mostrarLibros(resultados);

}


// =================================
// 8. EVENTOS
// =================================

buscador.addEventListener("input", filtrarLibros);

selectorCategoria.addEventListener(
    "change",
    filtrarLibros
);


// =================================
// 9. CARGAR LIBROS DESDE LA API
// =================================

async function cargarLibros() {

    try {

        const respuesta = await fetch(
            "/api/libros",
            {
                cache: "no-store"
            }
        );

        if (!respuesta.ok) {

            throw new Error(
                "No se pudo consultar la biblioteca."
            );

        }

        const datos = await respuesta.json();

        libros = datos;

        generarCategorias();

        filtrarLibros();

    } catch (error) {

        console.error(
            "Error al cargar los libros:",
            error
        );

        catalogo.replaceChildren(

            crearElemento(
                "p",
                "sin-resultados",
                "No se pudo conectar con la biblioteca."
            )

        );

    }

}

// =================================
// 10. FORMULARIO DE REGISTRO Y EDICIÓN
// =================================

const ventanaLibro =
    document.getElementById("ventanaLibro");

const btnAgregarLibro =
    document.getElementById("btnAgregarLibro");

const btnCancelar =
    document.getElementById("btnCancelar");

const formLibro =
    document.getElementById("formLibro");

const btnGuardarLibro =
    document.getElementById("btnGuardarLibro");

const mensajeLibro =
    document.getElementById("mensajeLibro");

const archivoPDF =
    document.getElementById("archivoPDF");

const etiquetaPDF =
    document.querySelector('label[for="archivoPDF"]');

const avisoPortada =
    document.querySelector(".aviso-portada");

const tituloVentana =
    ventanaLibro.querySelector("h2");


let libroEnEdicion = null;


// Abrir formulario

function abrirFormulario(libro = null) {

    libroEnEdicion = libro;

    formLibro.reset();

    mensajeLibro.textContent = "";

    const editando = libro !== null;

    // Mostrar u ocultar selección del PDF

    archivoPDF.hidden = editando;
    archivoPDF.disabled = editando;
    archivoPDF.required = !editando;

    etiquetaPDF.hidden = editando;

    avisoPortada.textContent = editando
        ? "El PDF y su portada se conservarán."
        : "La portada se generará automáticamente a partir del PDF.";


    if (editando) {

        tituloVentana.textContent =
            "Editar libro";

        btnGuardarLibro.textContent =
            "Guardar cambios";

        formLibro.elements.titulo.value =
            libro.titulo;

        formLibro.elements.autor.value =
            libro.autor;

        formLibro.elements.categoria.value =
            libro.categoria;

    } else {

        tituloVentana.textContent =
            "Añadir nuevo libro";

        btnGuardarLibro.textContent =
            "Guardar libro";

    }

    ventanaLibro.showModal();

}


// Abrir formulario de registro

btnAgregarLibro.addEventListener("click", () => {

    abrirFormulario();

});


// Cerrar formulario

btnCancelar.addEventListener("click", () => {

    ventanaLibro.close();

});


// Guardar o actualizar libro

formLibro.addEventListener("submit", async evento => {

    evento.preventDefault();

    const editando = libroEnEdicion !== null;

    const datos = new FormData(formLibro);

    const ruta = editando
        ? `/api/libros/${libroEnEdicion.id}`
        : "/api/libros";

    const metodo = editando
        ? "PATCH"
        : "POST";

    btnGuardarLibro.disabled = true;
    btnCancelar.disabled = true;

    btnGuardarLibro.textContent = "Guardando...";

    mensajeLibro.textContent = editando
        ? "Actualizando información..."
        : "Procesando archivo y generando portada...";

    try {

        const respuesta = await fetch(ruta, {

            method: metodo,
            body: datos,

            headers: {
                "X-Admin-Key": claveAdmin
            }

        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(
                resultado.error ||
                "No se pudo guardar el libro."
            );

        }

        formLibro.reset();

        mensajeLibro.textContent = "";

        ventanaLibro.close();

        buscador.value = "";

        selectorCategoria.value = "todas";

        await cargarLibros();

    } catch (error) {

        mensajeLibro.textContent = error.message;

    } finally {

        btnGuardarLibro.disabled = false;
        btnCancelar.disabled = false;

        btnGuardarLibro.textContent = editando
            ? "Guardar cambios"
            : "Guardar libro";

    }

});


// Evitar cerrar mientras se guarda

ventanaLibro.addEventListener("cancel", evento => {

    if (btnGuardarLibro.disabled) {

        evento.preventDefault();

    }

});

// =================================
// 11. ELIMINAR LIBROS
// =================================

async function eliminarLibro(libro, boton) {

    const confirmar = window.confirm(

        `¿Deseas eliminar "${libro.titulo}"?\n\n` +
        "Esta acción no se puede deshacer."

    );

    if (!confirmar) {

        return;

    }

    boton.disabled = true;

    boton.textContent = "Eliminando...";

    try {

        const respuesta = await fetch(
            `/api/libros/${libro.id}`,

        {
            method: "DELETE",

            headers: {
                "X-Admin-Key": claveAdmin
            }
        }

            
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(
                resultado.error ||
                "No se pudo eliminar el libro."
            );

        }

        await cargarLibros();

        if (resultado.advertencia) {

            alert(resultado.advertencia);

        }

    } catch (error) {

        alert(error.message);

    } finally {

        boton.disabled = false;

        boton.textContent = "Eliminar";

    }

}

// =================================
// 12. ACCESO DE ADMINISTRADOR
// =================================

const btnAdmin =
    document.getElementById("btnAdmin");

const ventanaAdmin =
    document.getElementById("ventanaAdmin");

const formAdmin =
    document.getElementById("formAdmin");

const claveAdminInput =
    document.getElementById("claveAdminInput");

const mensajeAdmin =
    document.getElementById("mensajeAdmin");

const btnCerrarAdmin =
    document.getElementById("btnCerrarAdmin");

const btnIngresarAdmin =
    document.getElementById("btnIngresarAdmin");


// Entrar o salir de administración

btnAdmin.addEventListener("click", () => {

    if (claveAdmin) {

        claveAdmin = "";

        btnAgregarLibro.hidden = true;

        btnAdmin.textContent = "Administrar";

        filtrarLibros();

        return;

    }

    formAdmin.reset();

    mensajeAdmin.textContent = "";

    ventanaAdmin.showModal();

});


// Cancelar acceso

btnCerrarAdmin.addEventListener("click", () => {

    ventanaAdmin.close();

});


// Validar clave

formAdmin.addEventListener("submit", async evento => {

    evento.preventDefault();

    const clave = claveAdminInput.value;

    btnIngresarAdmin.disabled = true;

    mensajeAdmin.textContent = "";

    try {

        const respuesta = await fetch(
            "/api/admin",
            {
                method: "POST",

                headers: {
                    "X-Admin-Key": clave
                }
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(
                resultado.error ||
                "Acceso no autorizado."
            );

        }

        claveAdmin = clave;

        btnAgregarLibro.hidden = false;

        btnAdmin.textContent =
            "Salir de administración";

        formAdmin.reset();

        ventanaAdmin.close();

        filtrarLibros();

    } catch (error) {

        mensajeAdmin.textContent = error.message;

    } finally {

        btnIngresarAdmin.disabled = false;

    }

});

// Iniciar biblioteca

cargarLibros();