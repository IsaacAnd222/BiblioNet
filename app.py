import re

from werkzeug.security import check_password_hash

from flask import (
    Flask,
    send_from_directory,
    jsonify,
    request
)

from pathlib import Path
from uuid import uuid4
from werkzeug.utils import secure_filename

import subprocess

from base_datos import (
    inicializar_bd,
    obtener_libros,
    registrar_libro,
    actualizar_libro,
    eliminar_libro
)

from generar_portadas import generar_portada

# =================================
# 1. CONFIGURACIÓN DEL SERVIDOR
# =================================

BASE_DIR = Path(__file__).resolve().parent

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 100 * 1024 * 1024
inicializar_bd()

# =================================
# PROTECCIÓN DE LA ADMINISTRACIÓN
# =================================

RUTA_CLAVE = BASE_DIR / ".admin_hash"


@app.before_request
def proteger_administracion():

    if not request.path.startswith("/api/"):

        return

    if request.method not in (
        "POST", "PUT", "PATCH", "DELETE"
    ):

        return

    clave = request.headers.get("X-Admin-Key", "")

    try:

        hash_guardado = RUTA_CLAVE.read_text().strip()

    except OSError:

        return jsonify({
            "error": "Administración no configurada."
        }), 503

    if (
        not clave
        or len(clave) > 128
        or not check_password_hash(hash_guardado, clave)
    ):

        return jsonify({
            "error": "Clave de administrador incorrecta."
        }), 401


@app.post("/api/admin")
def verificar_admin():

    return jsonify({
        "mensaje": "Acceso autorizado."
    })

# =================================
# 2. PÁGINA PRINCIPAL
# =================================

@app.get("/")
def inicio():

    return send_from_directory(
        BASE_DIR,
        "index.html"
    )


# =================================
# 3. ARCHIVOS DE LA BIBLIOTECA
# =================================

@app.get("/<carpeta>/<path:archivo>")
def archivos(carpeta, archivo):

    carpetas_permitidas = (
        "css",
        "js",
        "recursos",
        "portadas"
    )

    if carpeta not in carpetas_permitidas:
        return "Acceso no permitido", 404

    return send_from_directory(
        BASE_DIR / carpeta,
        archivo
    )

# =================================
# API DE LIBROS
# =================================

@app.get("/api/libros")
def listar_libros():

    return jsonify(obtener_libros())

# =================================
# API PARA REGISTRAR LIBROS
# =================================

@app.post("/api/libros")
def agregar_libro():

    titulo = request.form.get("titulo", "").strip()
    autor = request.form.get("autor", "").strip()
    categoria = request.form.get("categoria", "").strip()

    archivo = request.files.get("archivo")

    # Validar información

    if not titulo or not autor or not categoria:

        return jsonify({
            "error": "Completa todos los campos."
        }), 400

    if (
        len(titulo) > 200
        or len(autor) > 150
        or len(categoria) > 80
    ):

        return jsonify({
            "error": "Algún campo es demasiado largo."
        }), 400

    # Validar archivo

    if not archivo or not archivo.filename:

        return jsonify({
            "error": "Selecciona un archivo PDF."
        }), 400

    if not archivo.filename.lower().endswith(".pdf"):

        return jsonify({
            "error": "Solo se permiten archivos PDF."
        }), 400

    # Preparar nombre único

    nombre_base = secure_filename(
        Path(archivo.filename).stem
    )[:100] or "libro"

    nombre = f"{nombre_base}_{uuid4().hex}.pdf"

    ruta_pdf = BASE_DIR / "recursos" / nombre

    ruta_portada = (
        BASE_DIR / "portadas" /
        Path(nombre).with_suffix(".jpg")
    )

    pdf_creado = False
    registrado = False

    try:

        # Preparar carpetas

        ruta_pdf.parent.mkdir(
            exist_ok=True
        )

        ruta_portada.parent.mkdir(
            exist_ok=True
        )

        # Guardar PDF sin sobrescribir archivos

        with ruta_pdf.open("xb") as destino:

            pdf_creado = True
            archivo.save(destino)

        # Comprobar encabezado del PDF

        with ruta_pdf.open("rb") as documento:

            if documento.read(5) != b"%PDF-":

                raise ValueError(
                    "El archivo no es un PDF válido."
                )

        # Generar portada

        generar_portada(
            ruta_pdf,
            ruta_portada
        )

        # Registrar en SQLite

        id_libro = registrar_libro(
            titulo,
            autor,
            categoria,
            nombre
        )

        registrado = True

        return jsonify({

            "mensaje": "Libro registrado correctamente.",
            "id": id_libro

        }), 201

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 400

    except (
        subprocess.CalledProcessError,
        subprocess.TimeoutExpired
    ):

        return jsonify({
            "error": "No se pudo procesar el PDF."
        }), 422

    except Exception:

        app.logger.exception(
            "Error al registrar libro"
        )

        return jsonify({
            "error": "No se pudo guardar el libro."
        }), 500

    finally:

        # Limpiar archivos si el registro falla

        if not registrado and pdf_creado:

            ruta_pdf.unlink(missing_ok=True)
            ruta_portada.unlink(missing_ok=True)


@app.errorhandler(413)
def archivo_demasiado_grande(error):

    return jsonify({
        "error": "La solicitud supera el límite de 100 MB."
    }), 413

# =================================
# API PARA EDITAR LIBROS
# =================================

@app.patch("/api/libros/<int:id_libro>")
def editar_libro(id_libro):

    titulo = request.form.get("titulo", "").strip()
    autor = request.form.get("autor", "").strip()
    categoria = request.form.get("categoria", "").strip()

    if not titulo or not autor or not categoria:

        return jsonify({
            "error": "Completa todos los campos."
        }), 400

    if (
        len(titulo) > 200
        or len(autor) > 150
        or len(categoria) > 80
    ):

        return jsonify({
            "error": "Algún campo es demasiado largo."
        }), 400

    actualizado = actualizar_libro(
        id_libro,
        titulo,
        autor,
        categoria
    )

    if not actualizado:

        return jsonify({
            "error": "El libro no existe."
        }), 404

    return jsonify({
        "mensaje": "Libro actualizado correctamente."
    }), 200

# =================================
# API PARA ELIMINAR LIBROS
# =================================

@app.delete("/api/libros/<int:id_libro>")
def borrar_libro(id_libro):

    archivo = eliminar_libro(id_libro)

    if archivo is None:

        return jsonify({
            "error": "El libro no existe."
        }), 404

    # Comprobar que el archivo fue nombrado
    # por nuestro sistema de registro

    if not re.fullmatch(
        r"[A-Za-z0-9_.-]+_[0-9a-f]{32}\.pdf",
        archivo
    ):

        return jsonify({

            "mensaje": "Libro eliminado del catálogo.",
            "advertencia": "Los archivos originales se conservaron."

        }), 200

    # Localizar PDF y portada

    ruta_pdf = BASE_DIR / "recursos" / archivo

    ruta_portada = (
        BASE_DIR / "portadas" /
        Path(archivo).with_suffix(".jpg")
    )

    try:

        ruta_pdf.unlink(missing_ok=True)

        ruta_portada.unlink(missing_ok=True)

    except OSError:

        app.logger.exception(
            "Error al eliminar los archivos del libro"
        )

        return jsonify({

            "mensaje": "Libro eliminado del catálogo.",
            "advertencia": "No se pudieron eliminar todos los archivos asociados."

        }), 200

    return jsonify({

        "mensaje": "Libro eliminado correctamente."

    }), 200

# =================================
# 4. INICIAR SERVIDOR
# =================================

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=8000,
        debug=False
    )