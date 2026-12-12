# Frame Fable Optical Shop

necesito iniciar con el proyecto

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://frame-fable-optical-shop.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4cf5f2de-b5b7-4ccb-baf2-47c35602265e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Catálogo local con XAMPP

La aplicación puede guardar modelos propios en una base de datos MariaDB/MySQL local:

1. Inicia **Apache** y **MySQL** desde el panel de XAMPP.
2. Abre `http://localhost/phpmyadmin`, selecciona **Importar** y carga `api/schema.sql`.
3. Si tu usuario de MySQL no es `root` sin contraseña, actualiza `DB_USER` y `DB_PASS` en `api/config.php`.
4. En la carpeta del proyecto ejecuta `npm run dev` y abre `http://127.0.0.1:8080/admin`.
5. Crea la primera cuenta administradora con una contraseña de al menos 12 caracteres. Después inicia sesión para agregar, editar o eliminar modelos.

Cada modelo necesita una foto para el catálogo y una imagen frontal PNG/WebP transparente para el probador virtual. Las imágenes se guardan en `api/uploads/`. Los seis modelos de muestra actuales permanecen en la página, aparte de los modelos guardados en la base local.

Esta configuración es para desarrollo local; no expongas el usuario `root` ni el panel de configuración inicial a Internet.
