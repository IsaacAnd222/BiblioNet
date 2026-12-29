import subprocess


# =================================
# GENERAR PORTADA DEL PDF
# =================================

def generar_portada(ruta_pdf, ruta_portada):

    subprocess.run(
        [
            "pdftoppm",
            "-f", "1",
            "-l", "1",
            "-scale-to", "480",
            "-jpeg",
            "-singlefile",
            str(ruta_pdf),
            str(ruta_portada.with_suffix(""))
        ],
        check=True,
        capture_output=True,
        timeout=45
    )

    if not ruta_portada.is_file():

        raise ValueError(
            "No se pudo generar la portada."
        )