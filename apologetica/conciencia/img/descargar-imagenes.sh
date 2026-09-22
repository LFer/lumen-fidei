#!/usr/bin/env bash
# Descarga las obras (dominio público, Wikimedia Commons) para «El problema difícil».
# Ejecutar desde esta carpeta:  bash descargar-imagenes.sh
set -e

dl(){ echo "→ $1"; curl -fSL -o "$1" "https://commons.wikimedia.org/wiki/Special:FilePath/$2"; }

dl leccion-anatomia.jpg   "Rembrandt%20-%20The%20Anatomy%20Lesson%20of%20Dr%20Nicolaes%20Tulp.jpg?width=1400"
dl caminante-niebla.jpg   "Caspar%20David%20Friedrich%20-%20Wanderer%20above%20the%20sea%20of%20fog.jpg?width=1200"
dl astronomo.jpg          "Johannes%20Vermeer%20-%20The%20Astronomer%20-%20WGA24685.jpg?width=1200"
dl newton-blake.jpg       "Newton-WilliamBlake.jpg?width=1400"
dl magdalena-lampara.jpg  "Georges%20de%20La%20Tour%20-%20Magdalen%20with%20the%20Smoking%20Flame%20-%20Google%20Art%20Project.jpg?width=1200"

echo "Listo. Cinco obras descargadas."
