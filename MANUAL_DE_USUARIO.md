# Manual de Usuario - TaxControl ECSA

**Versión:** 1.0

---

## 1. Introducción

Bienvenido a **TaxControl ECSA**, la plataforma diseñada para simplificar y centralizar la gestión de cumplimiento tributario y regulatorio de la empresa. Con este sistema, podrás tener un control total sobre la documentación, automatizar el seguimiento de plazos y minimizar el riesgo de incumplimiento.

Este manual te guiará paso a paso a través de todas las funcionalidades de la aplicación.

---

## 2. Acceso al Sistema y Roles de Usuario

### 2.1. Iniciar Sesión

Para acceder a la plataforma, necesitarás un correo electrónico y una contraseña proporcionados por el administrador del sistema.

- **Correo electrónico**: Ingresa tu dirección de correo electrónico de usuario.
- **Contraseña**: Ingresa tu contraseña.
- **¿Olvidaste tu contraseña?**: Si no recuerdas tu contraseña, haz clic en este enlace. Se abrirá una ventana donde podrás ingresar tu correo electrónico para recibir un enlace de restablecimiento.

![Pantalla de Login](https://i.imgur.com/login-screen.png)

### 2.2. Roles de Usuario

El sistema cuenta con tres roles con diferentes niveles de permiso:

-   **Administrador (`Admin`)**: Tiene acceso total. Puede ver y gestionar todos los documentos, administrar usuarios (invitar, editar, eliminar) y configurar los ajustes del sistema (como el correo SMTP).
-   **Operario (`Operator`)**: Puede subir, editar y gestionar todos los documentos y sus actividades. No puede acceder al panel de administración de usuarios.
-   **Lector (`Lector`)**: Solo tiene permisos de lectura. Puede ver todos los documentos y su información, pero no puede crear, editar ni eliminar nada.

---

## 3. Navegación Principal

Una vez dentro, la interfaz se divide en dos áreas principales: la barra lateral de navegación y el encabezado superior.

-   **Barra Lateral (Izquierda)**: Contiene los enlaces a las secciones principales: Dashboard, Alertas, Documentos, Subir Documento y Administración (solo para Admins).
-   **Encabezado (Superior)**: Muestra un botón para cambiar el idioma (Español/Chino) y el menú de usuario, desde donde puedes ver tu perfil, cambiar tu contraseña y cerrar sesión.

---

## 4. Pantalla Principal (Dashboard)

El Dashboard es la primera pantalla que verás al iniciar sesión. Te ofrece un resumen visual y rápido del estado general del cumplimiento.



### Funcionalidades del Dashboard:

1.  **Filtros Globales**: En la parte superior, puedes filtrar toda la información del dashboard por:
    -   **Empresa**: ECSA, EXSA, etc.
    -   **Estado**: Inicializado, En progreso, Completado, Vencido.
    -   **Autoridad**: SRI, Municipio, etc.
    -   **Rango de Fechas**: Para filtrar por fecha de subida del documento.
    -   **Fecha de Vencimiento**: Para encontrar documentos que vencen en un día específico.
    -   **Botón "Limpiar Filtros"**: Restablece todos los filtros a su estado original.
    -   **Botón "Reportes"**: Exporta la vista actual de los datos a un archivo Excel.

2.  **Indicadores Clave de Rendimiento (KPIs)**: Cuatro tarjetas que muestran cifras clave basadas en los filtros aplicados:
    -   **Documentos Totales**: El número total de documentos que coinciden con tu búsqueda.
    -   **En Progreso**: Documentos que tienen tareas iniciadas pero no completadas.
    -   **Plazos Próximos**: Documentos que vencerán en los próximos 7 días.
    -   **Plazos Vencidos**: Documentos cuya fecha de vencimiento ya ha pasado y no están completados.

3.  **Documentos por Estado**: Un resumen visual que muestra cuántos documentos hay en cada estado (Inicializado, En progreso, Completado, Vencido) y qué porcentaje representan del total filtrado.

4.  **Listados de Documentos**:
    -   **Plazos Próximos (7 días)**: Una lista detallada de los documentos que requieren atención inmediata.
    -   **Documentos Vencidos**: Una lista de los documentos que ya han superado su fecha de vencimiento y necesitan acción urgente.

---

## 5. Gestión de Documentos

Esta pantalla es el repositorio central de toda la documentación.



### Funcionalidades:

-   **Búsqueda y Filtros**: Puedes buscar documentos por nombre o usar los filtros de Empresa y Estado.
-   **Exportar**: Al igual que en el dashboard, puedes exportar la lista filtrada a Excel.
-   **Nuevo Documento**: Botón que te lleva a la pantalla de carga de archivos (no disponible para el rol Lector).
-   **Tabla de Documentos**: Muestra la lista de documentos con su información clave.
-   **Acciones por Documento**: En la última columna de cada fila, un menú (`...`) te permite:
    -   **Ver**: Navegar a la página de detalles del documento.
    -   **Editar**: Ir a un formulario para modificar la información del documento (no disponible para Lectores).
    -   **Eliminar**: Borrar el documento permanentemente (solo disponible para Admins y Operarios si el documento está en estado "Inicializado").

---

## 6. Carga Inteligente de Documentos

Esta es la funcionalidad para ingresar nuevos documentos al sistema.

### Pasos para Cargar un Documento:

1.  **Arrastra o Selecciona un Archivo**: Puedes arrastrar un archivo (PDF, Word, Excel) al área designada o hacer clic para seleccionarlo desde tu computadora.
2.  **Análisis con IA**: Una vez seleccionado, el sistema subirá el archivo y la Inteligencia Artificial lo analizará automáticamente para rellenar la mayor cantidad de campos posibles en el formulario. Verás un indicador de "Analizando documento...".
3.  **Completa y Verifica el Formulario**:
    -   La IA intentará rellenar campos como `Tipo de Autoridad`, `Nombre de la Autoridad`, `Compañía`, `Número de Trámite` y `Título del Documento`.
    -   También generará un **Resumen en español** y su **traducción automática al chino simplificado** en el campo "Descripción".
    -   **Debes completar los campos obligatorios `*`** que la IA no pudo determinar, especialmente la `Fecha de Notificación` y los `Días de Plazo`.
4.  **Cálculo de Vencimiento**: Ingresa los días de plazo y selecciona si son `Días hábiles` o `Días calendario` para que el sistema calcule la fecha de vencimiento final.
5.  **Subir y Procesar**: Una vez que todos los datos son correctos, haz clic en el botón "Subir y Procesar". El documento se guardará en el sistema y serás redirigido a la lista de documentos.

---

## 7. Detalles del Documento

Esta pantalla muestra toda la información y el historial de un documento específico. Es el centro de operaciones para el seguimiento.

### Secciones de la Página:

1.  **Encabezado del Documento**: Muestra el nombre, ID de trámite y las fechas clave. Incluye botones para:
    -   **Descargar**: Baja un archivo ZIP con el documento principal y todos los adjuntos de las contestaciones.
    -   **Eliminar**: Borra el documento (con las mismas restricciones de rol que en la lista).

2.  **Información General y Plazos**: Dos tarjetas con los metadatos extraídos del documento (empresa, autoridad, tipo de documento, etc.).

3.  **Resumen del Documento (IA)**:
    -   Muestra el resumen en español generado por la IA.
    -   Puedes hacer clic en **Editar** para corregir o complementar este resumen en cualquier momento.

4.  **Descripción Adicional (中文)**:
    -   Muestra la traducción al chino del resumen.
    -   También es **editable**, permitiendo refinar la traducción si es necesario.

5.  **Actividades a realizar**:
    -   Esta es la lista de tareas o pasos a seguir para cumplir con la obligación del documento.
    -   **Agregar Actividad**: Permite crear una nueva tarea con título, descripción, prioridad y fecha de vencimiento.
    -   **Marcar como Completada**: Usa la casilla de verificación (`checkbox`) para marcar una tarea como finalizada. El sistema registrará quién y cuándo la completó. El estado general del documento cambiará a "En progreso" o "Completado" según las actividades finalizadas.
    -   **Editar Actividad**: Permite modificar los detalles de una tarea existente.

6.  **Contestaciones**:
    -   Aquí se registra toda la comunicación o respuesta enviada a la autoridad.
    -   **Ingresar Contestación**: Abre un formulario para registrar una nueva contestación, donde puedes especificar la fecha, el medio (ventanilla física, virtual, email), la autoridad destinataria, notas y **adjuntar un documento de respaldo**.
    -   Cada contestación registrada muestra un historial claro de quién la ingresó y cuándo.
    -   Puedes **Editar** o **Eliminar** una contestación si es necesario.

---

## 8. Administración (Solo para Administradores)

Esta sección permite gestionar los usuarios y la configuración del sistema.

### 8.1. Configuración de Correo (SMTP)

-   Para que el sistema envíe notificaciones por correo (alertas, invitaciones, etc.), debes configurar un servidor SMTP.
-   **Importante**: Si usas una cuenta de **Gmail** con autenticación en dos pasos (2FA), **no puedes usar tu contraseña normal**. Debes generar una **"Contraseña de aplicación"** desde la configuración de seguridad de tu cuenta de Google y usarla en el campo de contraseña. Hay un enlace en la interfaz para guiarte.
-   **Probar Conexión**: Este botón envía un correo de prueba a la misma dirección de usuario SMTP para verificar que la configuración sea correcta.
-   **Guardar Configuración**: Guarda los datos para futuras referencias (en un entorno de intranet, estos valores deben ser configurados por el equipo de TI como variables de entorno en el servidor).

### 8.2. Gestión de Usuarios

-   **Invitar Usuario**: Permite enviar una invitación por correo a un nuevo miembro.
    -   Ingresa el correo electrónico del nuevo usuario.
    -   Asígnale un rol (Administrador, Operario o Lector).
    -   El sistema enviará un correo de bienvenida con una contraseña temporal.
-   **Lista de Usuarios**: Muestra todos los usuarios del sistema. Desde el menú de acciones (`...`) de cada usuario, puedes:
    -   **Editar**: Cambiar el nombre o el rol de un usuario.
    -   **Restablecer Contraseña**: Enviar un correo para que el usuario pueda restablecer su contraseña.
    -   **Eliminar**: Quitar permanentemente a un usuario del sistema (no puedes eliminarte a ti mismo).

---
*Fin del Manual de Usuario*
