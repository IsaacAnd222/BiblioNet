# BiblioNet

Biblioteca digital para redes locales que permite
administrar, consultar y compartir documentos PDF
desde computadoras y dispositivos móviles sin
necesidad de conexión a Internet durante su uso.

## Características

- Catálogo dinámico de libros.
- Buscador por título y autor.
- Filtros por categoría.
- Lectura y descarga de documentos PDF.
- Registro de libros desde la interfaz web.
- Generación automática de portadas.
- Operaciones CRUD.
- Almacenamiento persistente mediante SQLite.
- Acceso administrativo protegido mediante clave.
- Interfaz adaptable a dispositivos móviles.
- Funcionamiento mediante redes locales y Wi-Fi Hotspot.

## Tecnologías utilizadas

- HTML5
- CSS3
- JavaScript
- Python
- Flask
- Werkzeug
- SQLite
- Poppler
- Git y GitHub

## Arquitectura

JavaScript se comunica con una API REST desarrollada
en Flask. SQLite almacena la información de los libros,
mientras que los documentos PDF y sus portadas se
conservan en el sistema de archivos.

## Instalación en CachyOS / Arch Linux

```bash
sudo pacman -S --needed python python-flask poppler
```

## Instalación mediante un entorno virtual

Es necesario instalar también Poppler en el sistema
operativo, incluyendo la herramienta pdftoppm.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

## Configurar la administración

Generar una clave de administrador:

```bash
python -c "from secrets import token_urlsafe; from werkzeug.security import generate_password_hash; from pathlib import Path; clave = token_urlsafe(18); Path('.admin_hash').write_text(generate_password_hash(clave)); print('Tu clave de administrador:', clave)"
```

Guardar la clave generada en un lugar seguro.

## Ejecución

```bash
python app.py
```

Abrir en el navegador:

http://localhost:8000

Para comenzar a utilizar la biblioteca, ingresar
como administrador y registrar un documento PDF.

La base de datos y las carpetas de almacenamiento
se generan automáticamente según sea necesario.

## API REST

| Método | Ruta             | Descripción      |
|--------|------------------|------------------|
| GET    | /api/libros      | Consultar libros |
| POST   | /api/libros      | Registrar libro  |
| PATCH  | /api/libros/{id} | Actualizar libro |
| DELETE | /api/libros/{id} | Eliminar libro   |
| POST   | /api/admin       | Validar acceso administrativo |

Las operaciones administrativas requieren la clave
mediante el encabezado X-Admin-Key.

## Seguridad y alcance

BiblioNet está diseñado como un proyecto educativo
para redes locales privadas.

Utiliza HTTP y el servidor de desarrollo de Flask.
No está preparado para exponerse directamente a Internet.

Los documentos personales, portadas, credenciales y
bases de datos no se incluyen en el repositorio.

## Entorno de desarrollo

- CachyOS
- Visual Studio Code
- NetworkManager
- SQLite
- Git

## Autor

Isaac Andrade Quiroz

Estudiante de Ingeniería en Sistemas Digitales.

GitHub: https://github.com/IsaacAnd222