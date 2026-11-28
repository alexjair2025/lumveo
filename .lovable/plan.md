# Modelo fija y catálogo con desplazamiento

## Cambio solicitado
- Mantener inmóvil la zona de la modelo mientras se recorre el catálogo de lentes.
- Permitir el desplazamiento únicamente dentro del catálogo, sin mover toda la página.
- Conservar la selección de monturas, cámara, carga de fotos, captura y ajustes.

## Presentación
- **Computadora:** conservar las dos columnas; catálogo desplazable a la izquierda y probador fijo a la derecha.
- Ajustar el tamaño de la foto al espacio disponible para mantener visibles los botones y la montura seleccionada, también al abrir los ajustes.
- **Celular:** mostrar un probador compacto fijo arriba y el catálogo desplazable debajo, evitando columnas demasiado estrechas.
- Mantener el encabezado y acomodar el pie de página sin provocar desplazamiento general.

## Detalles técnicos
- Delimitar la pantalla con la altura disponible y aplicar el desplazamiento al contenedor del catálogo.
- Separar las clases del contenedor del probador y su contenido: actualmente ambos utilizan `tryon-panel`.
- Adaptar las acciones que hoy desplazan la página hacia el probador para que no muevan la vista fija.
- Limitar los cambios a la presentación; no modificar la detección facial ni el catálogo de muestra.

## Comprobación
- Desplazar el catálogo hasta las últimas monturas y confirmar que la modelo permanece en la misma posición.
- Seleccionar otra montura y comprobar que aparece en el probador sin mover la pantalla.
- Revisar computadora y celular, incluyendo pantallas bajas y ajustes abiertos, para confirmar que los controles no quedan ocultos ni se superponen.
