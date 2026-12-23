# Publicar Nuestra Historia fuera de Replit

Esta versión prepara una publicación de un solo servicio en Render y usa PostgreSQL de Supabase. La interfaz y la API se sirven desde el mismo dominio para conservar las cookies de sesión seguras.

## Servicios previstos

- Render Web Service (plan gratuito): aloja la aplicación y su API.
- Supabase Free: aloja PostgreSQL.

Los planes gratuitos tienen límites, pueden suspender servicios inactivos y sus condiciones pueden cambiar. No se debe guardar aquí información que sea la única copia de recuerdos importantes sin mantener respaldos.

## Configuración de Supabase

1. Crear un proyecto Supabase.
2. Abrir **SQL Editor**.
3. Ejecutar el contenido de `deployment/01-esquema-inicial.sql` una sola vez.
4. En **Connect**, copiar la cadena PostgreSQL de conexión adecuada para servidores externos. Si la conexión directa no funciona desde el alojamiento, usar **Session pooler** (no Transaction pooler) y mantener SSL habilitado (`sslmode=require`). Copiar la cadena completa desde el panel; no construirla a mano.
5. No compartir la cadena ni publicarla en el repositorio.

## Configuración de Render

El archivo `render.yaml` define el servicio, comandos de instalación/compilación, inicio y comprobación de salud. Al crear el servicio desde el repositorio, Render pedirá las variables privadas:

- `DATABASE_URL`: cadena PostgreSQL de Supabase.
- `SESSION_SECRET`: secreto aleatorio largo, distinto al token inicial.
- `ADMIN_SETUP_TOKEN`: secreto aleatorio largo para crear al primer administrador una sola vez.

El Blueprint genera valores aleatorios para los dos secretos de aplicación. El propietario debe conservar el valor de `ADMIN_SETUP_TOKEN` para introducirlo en `/configurar` durante el primer acceso. Nunca se incluye en el frontend.

## Primer inicio

1. Esperar a que Render indique que el servicio está disponible.
2. Abrir la URL pública de Render y entrar en **Preparar por primera vez**.
3. Introducir el valor de `ADMIN_SETUP_TOKEN`, elegir el usuario administrador y una contraseña fuerte.
4. Una vez creado el administrador, el token inicial deja de servir para crear otra cuenta administradora.
5. Desde Administración, crear las cuentas familiares individuales y entregar cada usuario y contraseña por un canal privado.

## Comandos

- Instalar: `pnpm install --frozen-lockfile`
- Verificar tipos: `pnpm run typecheck`
- Compilar frontend: `pnpm --filter @workspace/nuestra-historia build`
- Compilar API: `pnpm --filter @workspace/api-server build`
- Iniciar: `pnpm --filter @workspace/api-server start`

## Estado y límites conocidos

- El árbol genealógico, las historias, las fotografías y las fechas importantes siguen siendo módulos pendientes; esta preparación no los implementa.
- El proyecto aún requiere una instalación real de dependencias y una compilación de extremo a extremo. Este entorno de trabajo no pudo descargar paquetes del registro npm, así que no se debe considerar la compilación verificada.
- Antes de invitar a la familia, probar configuración inicial, inicio/cierre de sesión, creación/pausa/eliminación de cuentas y recuperación tras reiniciar el servicio.
