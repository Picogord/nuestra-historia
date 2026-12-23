# Despliegue de Nuestra Historia

## Base de datos
La migración `migrations/002-family-content.sql` crea las tablas familiares. En el proyecto ya desplegado, esta migración fue ejecutada y no debe repetirse.

## Galería de fotografías (Supabase Storage)
La galería guarda los archivos en un bucket privado de Supabase y las rutas/metadata en `family_photos`.

1. En Supabase abre **Storage** y crea un bucket llamado `family-photos`.
2. Déjalo como **Private** (no público).
3. En Render, abre el servicio API y añade estas variables de entorno:
   - `SUPABASE_URL`: URL del proyecto Supabase (Project Settings → API → Project URL).
   - `SUPABASE_SERVICE_ROLE_KEY`: clave `service_role` del mismo proyecto (Project Settings → API Keys). Es un secreto: nunca la publiques, no la pongas en el frontend y no la compartas en chats.
   - `SUPABASE_STORAGE_BUCKET`: `family-photos` (opcional; ese es el valor predeterminado).
4. Guarda los cambios y espera a que Render reinicie el servicio.

La clave `service_role` solo se usa en el servidor para subir, firmar y borrar archivos; nunca se envía al navegador. El bucket privado entrega enlaces firmados de una hora.

## Notas
- Los familiares pueden crear y editar sus propios aportes.
- Solo administración puede eliminar contenido.
- El árbol admite personas y vínculos de tipo padre/madre, hijo/hija, cónyuge y hermano/hermana.
- Las fotografías admitidas son JPG, PNG, WEBP y GIF, hasta 10 MB por archivo.
