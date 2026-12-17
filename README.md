# Miriart Studio

Web React/Vite en Azure Static Web Apps. El portfolio combina las obras del repositorio con las que se publican desde `/admin`. La función de contacto sigue usando Azure Table Storage y Azure Communication Services.

## Desarrollo y despliegue

```sh
npm ci
npm ci --prefix api
npm run dev
npm run lint
npm run build
node --test api/test/portfolio.test.js
```

Vite sirve las páginas y las fotos estáticas. Para probar el panel de extremo a extremo, ejecuta las Functions con Azure Static Web Apps CLI o usa un entorno de previsualización. Para las pruebas de integración inicia un **Azurite Blob local nuevo** en el puerto 10000 y ejecuta `TEST_AZURITE=1 node --test api/test/portfolio.test.js`. Las pruebas con Azurite escriben solo en el emulador.

El workflow existente publica `dist` y la carpeta `api`. Para preparar un entorno de prueba, configura estas opciones en el backend de Azure:

| Variable | Uso |
|---|---|
| `ADMIN_PASSWORD` | Contraseña fuerte del panel. Una rotación invalida las sesiones existentes. |
| `AZURE_STORAGE_CONNECTION_STRING` | Conexión de servidor para el almacenamiento de contacto y Blob Storage del portfolio. |

Usa una cuenta de almacenamiento de prueba en el entorno de previsualización. La API crea el contenedor privado `miriart-portfolio` al publicar si aún no existe. Sharp usa los binarios nativos aportados por sus dependencias opcionales. En el primer despliegue verifica que el entorno Linux instala esas dependencias, que la API puede abrir Sharp y que una foto se puede publicar y sustituir desde el panel.

## Publicación y almacenamiento

Antes, cada foto del panel sobrescribía un blob plano y el navegador descargaba la imagen original a través de Functions con `no-store`. El panel sigue usando el acceso con contraseña en el servidor y una sesión firmada de una hora, enviada en `X-Portfolio-Session` desde la memoria de la página. Las escrituras requieren una sesión válida. Los valores de Azure quedan en el servidor.

El panel acepta JPG, PNG y WebP de hasta 20 MB, 48 megapíxeles y 12 000 píxeles por lado. Sharp valida y decodifica el archivo, corrige la orientación y genera WebP sin metadatos de entrada. Las variantes se ajustan dentro de cajas de 400, 800 y 1600 px, mantienen la proporción y evitan ampliar el original. Se procesan consecutivamente y se limita a una decodificación activa por instancia de la función. El original de una subida nueva se descarta después de procesarlo.

```text
miriart-portfolio/
  15                                  blob antiguo compatible
  current-{id}                        catálogo y versión activa en metadatos
  artworks/{id}/{version}/
    thumbnail.webp
    medium.webp
    large.webp
    ready                             metadatos de las variantes completas
```

La función escribe las variantes y el blob `ready` antes de actualizar `current-{id}`. Si falla un paso, el catálogo conserva la versión anterior. La actualización del puntero usa una condición de ETag para detectar escrituras que se solapan. Los blobs de una operación interrumpida quedan en el contenedor y las imágenes sin marca `ready` quedan fuera de la API pública.

Las obras estáticas usan variantes preprocesadas sin cambiar los originales. Para regenerarlas, ejecuta `node scripts/portfolio-images.mjs` después de instalar las dependencias de la API. Revisa y versiona las variantes y el archivo `src/data/portfolio-images.json`.

## Distribución y caché

- **Imágenes públicas.** El proxy sigue sirviendo el contenedor privado. Las variantes incluyen ID, versión, tamaño y ETag en su URL. Solo una respuesta con el ETag solicitado recibe `public, max-age=31536000, immutable`. Las URLs antiguas compatibles revalidan cuando falta la versión o difiere del blob actual. Las peticiones condicionales pueden recibir 304.
- **Catálogo.** Una petición lista solo los blobs del nivel raíz y combina los punteros con los blobs antiguos. El catálogo lleva ETag y `no-cache` para revalidar y recoger nuevas publicaciones. Peticiones simultáneas del frontend comparten la misma lectura. El navegador elige tamaños mediante `srcset` y `sizes`.
- **Operaciones administrativas.** El acceso, las escrituras y los errores de la API llevan `no-store`. Una sustitución cambia la URL activa y la anterior sigue resolviendo a la misma versión en los blobs nuevos.

Para el volumen actual se mantiene el proxy con caché del navegador. La primera visita sigue ejecutando Functions y leyendo Blob Storage. Con acceso directo mediante SAS se eliminaría ese salto, pero exigiría gestionar la emisión y caducidad de URLs públicas de lectura, además de su efecto sobre la caché. Azure Front Door puede compartir caché entre visitantes y reducir más las ejecuciones, con coste fijo y variable. Conviene reconsiderarlo si las métricas de transferencia o invocaciones lo justifican.

Una publicación añade tres blobs, una marca de versión y una actualización del puntero. Los fallos de caché consumen lecturas y transferencia. Las versiones históricas incrementan el almacenamiento. El contenedor debe permanecer privado. Si se separa el almacenamiento en el futuro, limita las credenciales del portfolio a sus operaciones de blobs y conserva las de contacto aparte.

## Compatibilidad y recuperación

Las fotos originales y los blobs planos siguen disponibles. No hay migración obligatoria. Para optimizar una foto antigua del panel basta con sustituirla desde `/admin`. El catálogo empezará a apuntar a su versión optimizada y conservará el blob anterior.

Para volver a una versión optimizada anterior, identifica su blob `ready` y restaura sus metadatos completos en `current-{id}` mediante una actualización condicionada al ETag actual. Verifica antes que las tres variantes de esa versión existen. Guarda el puntero actual antes de modificarlo y comprueba después el ETag del catálogo desde una sesión nueva. Si se revierte el código completo a una versión previa a esta arquitectura, las nuevas publicaciones solo se verán al volver a desplegar una API compatible con los punteros.

Las versiones anteriores y las subidas incompletas se conservan. Antes de activar reglas de ciclo de vida, define el período de recuperación e identifica los punteros activos y los blobs planos de respaldo. Una regla basada solo en la antigüedad puede eliminar una versión que aún está publicada.

La acción **Retirar del portfolio** marca la obra como oculta en `current-{id}` y conserva sus archivos. Las URLs de imagen previamente compartidas pueden seguir abiertas. Para recuperar una obra, guarda primero una copia de los metadatos y quita `hidden` del puntero si este conserva una versión. Si el puntero solo tiene la marca `hidden`, retira el puntero para que vuelva a aparecer la obra original o el blob plano.

## Google Analytics 4

La etiqueta `G-1FZWVCH353` se carga únicamente en los dominios públicos
`miriartstudio.com` y `www.miriartstudio.com` tras autorizar las cookies de
medición. El código desactiva la medición del panel de administración.

En los detalles del flujo web de GA4, desactiva **Medición mejorada** antes del
despliegue. React envía las vistas de página de forma manual, por lo que la
medición automática del historial generaría duplicados. Esta configuración
también evita eventos automáticos de interacción con el formulario y los enlaces.
El único evento personalizado es `generate_lead`, emitido al confirmar la API
que se ha recibido una consulta.

Tras desplegar, prueba desde el dominio público en una ventana privada.
Comprueba que al rechazar las cookies no hay solicitudes a Google Tag Manager,
que al aceptarlas aparece la visita en el informe En tiempo real de GA4 y que
«Configurar cookies» permite retirar la autorización. En Analytics puedes
marcar `generate_lead` como evento clave.
