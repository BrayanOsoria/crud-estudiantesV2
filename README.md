# CRUD de Estudiantes + Pruebas Automatizadas con Selenium

Proyecto académico con Login + CRUD completo (Crear, Leer, Actualizar, Eliminar) de estudiantes con persistencia en `localStorage` y suite de pruebas automatizadas en **Node.js + Selenium WebDriver + Mocha + Chai + Mochawesome**.

## Credenciales de acceso (Login)
- **Usuario:** `admin`
- **Contraseña:** `Admin1234`

## Estructura del proyecto

```text
crud-estudiantes/
├── index.html
├── package.json
├── .gitignore
├── README.md
├── HISTORIAS_DE_USUARIO.md
├── css/
│   └── styles.css
├── js/
│   ├── auth.js         # login, validaciones de acceso y cierre de sesión
│   ├── storage.js      # localStorage y utilidades compartidas
│   ├── validation.js   # validaciones de campos del CRUD
│   ├── create.js       # lógica de CREAR
│   ├── read.js         # lógica de LEER / listar y buscar
│   ├── update.js       # lógica de ACTUALIZAR
│   └── delete.js       # lógica de ELIMINAR
├── tests/
│   ├── helpers/
│   │   ├── driver.js       # ChromeDriver visible + esperas explícitas + servidor fallback
│   │   └── screenshot.js   # capturas automáticas + adjunto en Mochawesome
│   ├── 01-login.test.js
│   ├── 02-create.test.js
│   ├── 03-read.test.js
│   ├── 04-update.test.js
│   └── 05-delete.test.js
├── screenshots/            # capturas PNG generadas automáticamente
└── mochawesome-report/     # reporte HTML (reporte-pruebas.html)
```

## Cómo ejecutar en Windows

1. Instalar dependencias (si aún no está `node_modules/`):
   ```powershell
   npm install
   ```
2. Levantar la aplicación web localmente (opcional en otra terminal):
   ```powershell
   npm start
   ```
3. Ejecutar las 15 pruebas automatizadas en Chrome y generar el reporte + capturas:
   ```powershell
   npm test
   ```
4. Abrir el reporte HTML generado:
   ```powershell
   start .\mochawesome-report\reporte-pruebas.html
   ```
