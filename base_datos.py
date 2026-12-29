import sqlite3

from pathlib import Path
from contextlib import closing


# =================================
# 1. CONFIGURACIÓN
# =================================

BASE_DIR = Path(__file__).resolve().parent

RUTA_BD = BASE_DIR / "biblioteca.db"


def conectar():

    conexion = sqlite3.connect(RUTA_BD)

    conexion.row_factory = sqlite3.Row

    return conexion


# =================================
# 2. CREAR TABLA DE LIBROS
# =================================

def inicializar_bd():

    with closing(conectar()) as conexion:

        conexion.execute("""
            CREATE TABLE IF NOT EXISTS libros (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                titulo TEXT NOT NULL,

                autor TEXT NOT NULL,

                categoria TEXT NOT NULL,

                archivo TEXT NOT NULL UNIQUE,

                fecha_registro DATETIME
                    DEFAULT CURRENT_TIMESTAMP

            )
        """)

        conexion.commit()


# =================================
# 3. CONSULTAR LIBROS
# =================================

def obtener_libros():

    with closing(conectar()) as conexion:

        libros = conexion.execute("""
            SELECT *
            FROM libros
            ORDER BY id
        """).fetchall()

        return [dict(libro) for libro in libros]

# =================================
# REGISTRAR NUEVO LIBRO
# =================================

def registrar_libro(titulo, autor, categoria, archivo):

    with closing(conectar()) as conexion:

        cursor = conexion.execute("""
            INSERT INTO libros
                (titulo, autor, categoria, archivo)

            VALUES (?, ?, ?, ?)
        """, (
            titulo,
            autor,
            categoria,
            archivo
        ))

        conexion.commit()

        return cursor.lastrowid

# =================================
# ACTUALIZAR LIBRO
# =================================

def actualizar_libro(id_libro, titulo, autor, categoria):

    with closing(conectar()) as conexion:

        cursor = conexion.execute("""
            UPDATE libros

            SET titulo = ?,
                autor = ?,
                categoria = ?

            WHERE id = ?
        """, (
            titulo,
            autor,
            categoria,
            id_libro
        ))

        conexion.commit()

        return cursor.rowcount > 0

# =================================
# ELIMINAR LIBRO
# =================================

def eliminar_libro(id_libro):

    with closing(conectar()) as conexion:

        registros = conexion.execute("""
            DELETE FROM libros

            WHERE id = ?

            RETURNING archivo
        """, (
            id_libro,
        )).fetchall()

        conexion.commit()

        if not registros:

            return None

        return registros[0]["archivo"]