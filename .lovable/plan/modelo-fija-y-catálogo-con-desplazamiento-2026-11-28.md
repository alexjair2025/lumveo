# Modelo fija y catálogo con desplazamiento

## Cambio solicitado
- Mantener inmóvil la zona de la modelo mientras se recorre el catálogo de lentes.
- Mantener fijos el buscador y todo lo que está encima: encabezado, título, categorías y filtros.
- Permitir el desplazamiento únicamente en la lista de lentes debajo del buscador, sin mover toda la página.
- Conservar la selección de monturas, cámara, carga de fotos, captura y ajustes.

## Presentación
- **Computadora:** conservar las dos columnas; zona superior del catálogo fija y lista de lentes desplazable a la izquierda, con el probador fijo a la derecha.
- Ajustar el tamaño de la foto al espacio disponible para mantener visibles los botones y la montura seleccionada, también al abrir los ajustes.
- **Celular:** mostrar un probador compacto y el buscador fijos, con la lista de lentes desplazable debajo, evitando columnas demasiado estrechas.
- Mantener el encabezado y acomodar el pie de página sin provocar desplazamiento general.

## Detalles técnicos
- Delimitar la pantalla con la altura disponible y separar la zona superior fija del catálogo de su lista desplazable; aplicar el desplazamiento únicamente a esta última.
- Separar las clases del contenedor del probador y su contenido: actualmente ambos utilizan `tryon-panel`.
- Adaptar las acciones que hoy desplazan la página hacia el probador para que no muevan la vista fija.
- Limitar los cambios a la presentación; no modificar la detección facial ni el catálogo de muestra.

## Comprobación
- Desplazar la lista hasta las últimas monturas y confirmar que la modelo, el buscador y todo lo que está encima permanecen en la misma posición.
- Seleccionar otra montura y comprobar que aparece en el probador sin mover la pantalla.
- Revisar computadora y celular, incluyendo pantallas bajas y ajustes abiertos, para confirmar que los controles no quedan ocultos ni se superponen.
