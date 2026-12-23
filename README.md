# Nuestra Historia

Aplicación privada para conservar la memoria familiar. Incluye acceso por usuario y contraseña, administración de cuentas y módulos colaborativos de árbol familiar, historias, fechas y fotografías.

## Módulos
- **Árbol familiar:** registro de personas y vínculos (padre/madre, hijo/hija, cónyuge y hermanos).
- **Historias:** recuerdos con texto y fecha opcional.
- **Fechas:** cumpleaños, aniversarios, conmemoraciones y otros acontecimientos.
- **Fotos:** galería privada con carga de imágenes JPG, PNG, WEBP y GIF (máximo 10 MB).

Los familiares pueden crear aportes y editar los propios. Solo administración puede eliminar contenido y gestionar cuentas.

## Despliegue
El proyecto está preparado para el flujo existente de Render y Supabase. Conserva la autenticación y las tablas de cuentas/sesiones. La migración de contenido está en `deployment/migrations/002-family-content.sql`; en el entorno familiar original ya se ejecutó, así que no se debe repetir.

Consulta `deployment/README.md` para habilitar Supabase Storage y la galería privada. Las variables de entorno sensibles deben configurarse en el panel de Render, nunca dentro del código ni en GitHub.
