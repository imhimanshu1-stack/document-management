# TaxControl ECSA - Resumen Técnico y Guía de Migración

## Resumen Ejecutivo

**TaxControl ECSA** es una plataforma de software diseñada para modernizar y centralizar la gestión de cumplimiento tributario y regulatorio. El sistema automatiza tareas críticas, reduce el riesgo de incumplimiento por vencimiento de plazos y proporciona una visibilidad completa sobre todos los documentos y obligaciones pendientes.

### Características Principales:

1.  **Carga y Procesamiento Inteligente de Documentos**: Permite a los usuarios subir documentos (PDF, Word, Excel). La plataforma utiliza Inteligencia Artificial (IA) para analizar automáticamente cada archivo, extrayendo metadatos clave como la autoridad emisora, fechas relevantes, y el tipo de documento, rellenando el formulario de registro de manera instantánea.

2.  **Cálculo Automatizado de Vencimientos**: El sistema calcula las fechas de vencimiento basándose en la información extraída y los plazos configurados por el usuario, considerando tanto días hábiles como calendario.

3.  **Traducción y Resumen con IA**: Para facilitar la colaboración en un entorno bilingüe, la IA genera un resumen ejecutivo en español del contenido del documento y, de forma automática, lo traduce al chino simplificado.

4.  **Alertas y Notificaciones Proactivas**: Envía notificaciones por correo electrónico y alertas en la aplicación en plazos configurables (ej. 7, 3 y 1 día antes del vencimiento), asegurando que los responsables estén siempre informados y puedan actuar a tiempo.

5.  **Repositorio Centralizado y Seguro**: Todos los documentos se almacenan en un único lugar, con capacidades avanzadas de búsqueda y filtrado por empresa, estado, autoridad o rango de fechas.

6.  **Gestión de Roles de Usuario**: El sistema cuenta con un control de acceso basado en roles (Administrador, Operario, Lector), garantizando que cada usuario solo pueda ver y realizar las acciones permitidas para su función.

7.  **Generación de Reportes**: Permite exportar vistas filtradas del estado de los documentos a formato Excel, facilitando la creación de informes de cumplimiento para la gerencia.

### Beneficios Clave:

*   **Reducción de Riesgos**: Minimiza la posibilidad de multas y sanciones por plazos vencidos.
*   **Eficiencia Operativa**: Automatiza la entrada de datos y el seguimiento manual, liberando tiempo valioso del personal.
*   **Control y Visibilidad**: Ofrece una visión unificada y en tiempo real del estado de todas las obligaciones.
*   **Colaboración Mejorada**: Facilita la comunicación entre equipos y áreas, especialmente en un contexto multilingüe.

---

## ¿Cómo se construyó la aplicación? (Resumen Técnico)

La aplicación se desarrolló utilizando un conjunto de tecnologías modernas y robustas, seleccionadas para garantizar la eficiencia, la escalabilidad y una excelente experiencia de usuario.

1.  **Framework Principal - Next.js (con React)**:
    *   **Corazón de la Aplicación**: Utilizamos la versión más reciente de Next.js con el **App Router**, que optimiza la carga de páginas y permite una estructura de proyecto más intuitiva y mantenible.
    *   **Rendimiento Optimizado**: Se prioriza el uso de **Componentes de Servidor (Server Components)**. Esto reduce significativamente la cantidad de JavaScript que se envía al navegador del cliente, lo que se traduce en tiempos de carga más rápidos y una mejor experiencia de usuario.

2.  **Interfaz de Usuario y Estilos**:
    *   **Biblioteca de Componentes**: **ShadCN UI** es la base de nuestra interfaz. Ofrece una colección de componentes de alta calidad, accesibles y fácilmente personalizables (botones, tablas, formularios, diálogos, etc.), lo que nos permite construir una interfaz de usuario consistente y profesional.
    *   **Framework de Estilos**: **Tailwind CSS** se utiliza para todos los estilos. Su enfoque de "utilidades primero" nos permite diseñar interfaces complejas y adaptables a cualquier tamaño de pantalla (responsive) de manera muy rápida y directa en el código HTML/JSX.

3.  **Inteligencia Artificial - Genkit (de Google)**:
    *   Toda la funcionalidad de IA, como la extracción automática de metadatos de los documentos subidos, la generación de resúmenes y el envío de correos electrónicos, se gestiona a través de **Genkit**.
    *   Genkit actúa como un orquestador que nos permite definir "flujos" (`flows`) de trabajo. Estos flujos llaman de manera estructurada a modelos de lenguaje avanzados como **Gemini**, asegurando que la salida de la IA sea predecible y se ajuste a lo que la aplicación necesita (por ejemplo, devolver la información en un formato JSON específico).

4.  **Gestión de Datos (Estado Actual para Desarrollo)**:
    *   **Importante**: En su estado actual, para acelerar el desarrollo y las pruebas, la aplicación almacena los datos (usuarios, documentos, actividades) **en la memoria del servidor**. Esto significa que la información se pierde si la aplicación se reinicia.
    *   Este es el punto clave a modificar para pasar a un entorno de producción real, donde los datos deben ser persistentes.

---

## ¿Qué se necesita para migrar a una Intranet?

Para desplegar esta aplicación en un servidor interno de tu empresa, tu equipo de TI deberá preparar y configurar lo siguiente. Esta información también se encuentra de forma más detallada en el archivo `DEPLOYMENT.md`.

1.  **Servidor con Soporte para Docker**:
    *   **Requisito Principal**: Se necesita un servidor (preferiblemente basado en Linux) que tenga **Docker** instalado y en funcionamiento. La aplicación está empaquetada en un contenedor de Docker, lo que garantiza que se ejecute de la misma manera en cualquier entorno y simplifica enormemente el proceso de despliegue.

2.  **Gestión de "Secrets" y Variables de Entorno**:
    *   El servidor debe tener un método seguro para gestionar y proporcionar a la aplicación las claves (secrets) que necesita para funcionar. Estas no deben estar escritas directamente en el código.
    *   **Clave de IA**: `GEMINI_API_KEY` (para la funcionalidad de análisis de documentos).
    *   **Credenciales de Correo (SMTP)**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, y `SMTP_PASS` para que el sistema pueda enviar notificaciones por correo electrónico.
    *   **Clave de Seguridad para Tareas Programadas**: `CRON_SECRET` para proteger el endpoint que activa el envío de correos.

3.  **Conexión a una Base de Datos Persistente (Acción Crítica)**:
    *   Este es el cambio más importante que se debe realizar en el código para un entorno de producción.
    *   **Tarea**: La aplicación debe ser modificada para conectarse a una base de datos centralizada y persistente que ya exista en la infraestructura de tu empresa.
    *   **Ejemplos de Bases de Datos**: PostgreSQL, MySQL, SQL Server, o incluso una instancia de Firestore si se prefiere.
    *   **Archivos a Modificar**: Principalmente, se deberán adaptar los archivos en `src/lib/data.ts` y los contextos de React (`src/contexts/document-context.tsx`, `src/contexts/auth-context.tsx`) para que, en lugar de usar las listas de datos locales, realicen operaciones de lectura y escritura (CRUD) en la base de datos de la empresa.

4.  **Configuración de Red y DNS Interno**:
    *   El equipo de TI deberá asignar una dirección IP estática y un puerto al contenedor de la aplicación.
    *   Se debe configurar el sistema de DNS interno de la empresa para que una URL amigable (por ejemplo, `http://taxcontrol.empresa.local`) apunte a la IP y puerto del servidor donde se ejecuta la aplicación, permitiendo un acceso fácil a los empleados.

5.  **Tarea Programada (Cron Job)**:
    *   Para que las notificaciones de vencimiento funcionen, se debe configurar una tarea programada (`cron` en Linux o un programador de tareas en Windows) en un servidor.
    *   Esta tarea deberá llamar periódicamente (ej. una vez al día) al endpoint de notificaciones de la aplicación. El comando exacto y la URL a la que debe apuntar se detallan en `DEPLOYMENT.md`.

En resumen, la aplicación está tecnológicamente preparada para su despliegue. El trabajo principal de migración se centra en la **integración con la base de datos corporativa** para asegurar la persistencia y seguridad de los datos.
