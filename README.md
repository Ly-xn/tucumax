# Tucumax — Plataforma Integral de Turismo y Reservas

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?style=for-the-badge&logo=sqlalchemy&logoColor=white)](https://www.sqlalchemy.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)
[![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://render.com/)

> **Portal web full-stack para turistas** que centraliza la planificación y reserva de alojamientos, gastronomía, lugares turísticos, circuitos guiados y eventos en la provincia de **Tucumán**, respaldado por una base de datos relacional normalizada en **3FN**.

### 🌐 Demo en Vivo

👉 **[Abrir Tucumax en producción](https://tucumax.vercel.app/)**

> [!NOTE]
> El backend de la demo corre en el **tier gratuito de Render**, por lo que la primera petición tras un período de inactividad puede demorar **~40 segundos** mientras el servidor se reactiva (*cold start*). Las solicitudes posteriores responden con normalidad.

---

## El Problema que Resuelve

Hoy en día, la información turística se encuentra dispersa entre cientos de sitios web, redes sociales y publicaciones desactualizadas. Un turista que quiere visitar la provincia de Tucumán termina invirtiendo horas saltando entre plataformas desconectadas para buscar dónde hospedarse, dónde comer, qué lugares recorrer y qué eventos se realizan, convirtiendo la planificación de su estadía en un proceso lento y frustrante.

**Tucumax** nace como un sistema integral de gestión turística que resuelve esta fragmentación en una única plataforma web. Por debajo, se apoya en una **base de datos relacional en Tercera Forma Normal (3FN)** diseñada específicamente alrededor de **4 pilares de negocio**:

1. **Alojamientos:** Hoteles, cabañas y hosterías con habitaciones, servicios y disponibilidad verificada noche por noche.
2. **Restaurantes:** Oferta gastronómica clasificada por tipo de cocina, características, rango de precios y reservas de mesas.
3. **Lugares Turísticos y Circuitos:** Atractivos geolocalizados, actividades aranceladas o gratuitas y excursiones guiadas con itinerario.
4. **Eventos y Ferias:** Agenda provincial filtrable por localidad y fechas, con patrocinadores oficiales y reserva de entradas.

---

## Capturas

| 1. Exploración del Catálogo | 2. Gestión de Reservas |
| :---: | :---: |
| ![Pantalla principal de Tucumax](docs/screenshots/home.png) | ![Vista Mis Reservas](docs/screenshots/reservas.png) |
| *Cápsula de búsqueda, filtros por categoría/localidad y tarjetas 1:1* | *Historial de reservas activas con tarifas congeladas y cancelación* |

### 3. Panel de Consultas SQL Analíticas

![Panel de Consultas SQL](docs/screenshots/consultas.png)

*Consultas SQL nativas parametrizadas ejecutadas en vivo contra la base relacional.*

---

## Arquitectura del Sistema

```mermaid
flowchart LR
    U["Turista / Navegador"] --> FE["Frontend SPA — React + Vite (Vercel)"]
    FE -->|"HTTPS / JSON (VITE_API_URL)"| BE["API REST — FastAPI + SQLAlchemy (Render)"]
    BE -->|"PyMySQL + TLS/SSL"| DB[("MySQL 8 — Modelo 3FN, 37 tablas (Aiven / Local)")]
```

| Capa | Tecnologías | Responsabilidad |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS 4, Lucide Icons | Interfaz orientada al turista, búsqueda y filtrado, flujo de reservas, reseñas y panel de consultas SQL. |
| **Backend** | FastAPI, SQLAlchemy 2.0, Pydantic v2, PyMySQL, Uvicorn | API REST, validaciones de negocio, reservas transaccionales ACID, control de stock concurrente y endpoints analíticos. |
| **Base de Datos** | MySQL 8 (esquema DDL en 3FN) | Persistencia relacional de 37 tablas con claves compuestas, integridad referencial y subconsultas agregadas. |
| **Infraestructura** | Vercel (Frontend), Render (Backend), Aiven MySQL (BD cloud) | Despliegue desacoplado con CORS configurable, `--proxy-headers` y cifrado TLS hacia MySQL. |

### Estructura del Repositorio

```text
.
├── src/                    # Aplicación React + TypeScript (componentes, contexto, tipos y cliente API)
├── backend/                # API REST en FastAPI (main.py, models.py, schemas.py, database.py, security.py)
│   ├── .env.example        # Plantilla de configuración de base de datos, SSL y CORS
│   └── README.md           # Documentación detallada de endpoints y despliegue del backend
├── docs/screenshots/       # Capturas de pantalla de la aplicación
├── DESIGN.md               # Especificación del sistema de diseño visual
└── .env.example            # Plantilla de configuración del frontend
```

Para la referencia detallada de rutas HTTP, paginación y códigos de error, consultá [`backend/README.md`](./backend/README.md).

---

## Modelo Relacional (3FN) y Funcionalidades

El backend mapea **1:1** las **37 tablas** del esquema relacional normalizado en **Tercera Forma Normal (3FN)** creado con `tucumax_create.sql` (la API no altera ni recrea tablas automáticamente). Incluye 6 tablas asociativas N:M puras (`ALOJAMIENTO_POSEE`, `HABITACION_INCLUYE`, `RESTO_TIENE`, `RESTO_INCLUYE`, `CIRCUITO_TIENE`, `EVENTO_TIENE`) y separación de atributos multivaluados.

1. **Alojamientos (`ALOJAMIENTO`):**
   * Grilla con galería de fotos (`IMG_ALOJAMIENTO`), tipo de alojamiento (`TIPO_ALOJAMIENTO`), servicios incluidos (`SERVICIO` vía `ALOJAMIENTO_POSEE`) y precio mínimo calculado dinámicamente.
   * Modal de detalle con selección de habitaciones (`HABITACION`, `HABITACION_INCLUYE`) y verificación de disponibilidad en tiempo real (`GET /habitaciones/{id}/disponibilidad`).

2. **Restaurantes (`RESTAURANTE`):**
   * Fotos (`IMG_RESTO`), tipos de cocina (`TIPO_COMIDA` vía `RESTO_TIENE`), características y rango de precio (`CARACTERISTICA_RESTO` vía `RESTO_INCLUYE`, ej. `$$`, `$$$`).
   * Reserva de mesa indicando comensales, fecha y turno horario (`RESERVA_RESTO`).

3. **Lugares Turísticos (`LUGAR_TURISTICO`):**
   * Fotos (`IMG_TURISTICO`), dirección, coordenadas geográficas (`DECIMAL` de latitud/longitud) y horarios de visita.
   * Listado de actividades (`ACTIVIDAD`) indicando si requieren entrada y su tarifa.
   * Vinculación bidireccional con los circuitos que recorren cada atractivo.

4. **Circuitos (`CIRCUITO`):**
   * Excursiones guiadas con fecha de inicio, horario y precio base.
   * Itinerario ordenado con los atractivos que recorre (`CIRCUITO_TIENE` + `LUGAR_TURISTICO`).
   * Reserva de cupos para pasajeros (`RESERVA_CIRCUITO`).

5. **Eventos y Ferias (`EVENTO`):**
   * Fechas, geolocalización, localidad (`LOCALIDAD`), tipo de evento (`TIPO_EVENTO`), sponsors oficiales (`SPONSOR` vía `EVENTO_TIENE`), galería (`IMG_EVENTO`) y reserva de tickets (`RESERVA_EVENTO`).

6. **Sistema de Reseñas y Comentarios:**
   * Calificación con estrellas (1 a 5), comentarios y *likes* atómicos en `COMENTARIO_HOTEL`, `COMENTARIO_RESTO`, `COMENTARIO_TURISTICO` y `COMENTARIO_EVENTO`.
   * Puntaje promedio y cantidad de reseñas calculados mediante subconsultas SQL correlacionadas (`column_property`).

7. **Flujo de Usuario Turista (`CLIENTE`):**
   * Atributos multivaluados normalizados en tablas dedicadas: `EMAIL`, `TELEFONOS` y `MEDIO_PAGO`.
   * Autenticación con email y contraseña (`POST /auth/login` y `POST /auth/register`), edición de perfil y sesión persistente en `localStorage`, sin exponer listados administrativos.

8. **Mis Reservas (`RESERVA`):**
   * Entidad cabecera con **clave primaria compuesta** `(id_reserva, id_cliente)` asociada a los ítems en `RESERVA_HABITACION`, `RESERVA_RESTO`, `RESERVA_CIRCUITO` y `RESERVA_EVENTO`.
   * Tarjetas con detalle de precios congelados, fechas, desglose por servicio y cancelación con confirmación (`PATCH /reservas/{id}/cancelar`).

9. **Panel de Consultas SQL Analíticas (`/consultas/*`):**
   * Interfaz integrada en la app para ejecutar 5 consultas SQL nativas parametrizadas: agenda de eventos por localidad y fechas, restaurantes con 2 o más comentarios ordenados por promedio, cantidad de patrocinadores por evento, atractivos incluidos en un circuito e importe total de reservas activas de habitaciones.

---

## Decisiones de Diseño

### Arquitectura y Base de Datos

* **Normalización en 3FN:** Eliminación de dependencias transitivas y grupos repetitivos mediante catálogos independientes, 6 tablas intermedias N:M y entidades separadas para contactos y medios de pago del cliente.
* **Reservas atómicas y control de concurrencia:** `POST /reservas` persiste todos los ítems en una única transacción ACID. Para habitaciones, bloquea las filas en orden ascendente de `id_habitacion` (`SELECT ... FOR UPDATE`) evitando sobreventa y *deadlocks* ante reservas simultáneas, validando disponibilidad noche por noche (las reservas canceladas liberan stock).
* **Integridad histórica de tarifas (`precio_congelado`):** Al confirmar una habitación, el precio vigente se congela en `RESERVA_HABITACION` para que futuros cambios de tarifa no alteren el importe histórico de reservas previas.
* **Baja lógica:** `ALOJAMIENTO`, `HABITACION`, `CLIENTE` y `CIRCUITO` utilizan `activo = false`, y `RESERVA` utiliza `cancelado = true`, preservando la integridad referencial y el historial operativo.
* **Portabilidad Windows ↔ Linux/Cloud:** MySQL en Windows suele almacenar tablas en minúsculas mientras que en Linux/Aiven distingue mayúsculas. Al iniciar, `database.py` inspecciona los nombres reales de tabla una sola vez (`table_name()`), normaliza URIs `mysql://` a `mysql+pymysql://`, gestiona TLS/SSL y habilita `pool_pre_ping=True` y `pool_recycle=280`.
* **Manejo de errores y seguridad:** Los códigos de error de MySQL (`1048`, `1062`, `1451`, `1452`) se traducen a respuestas HTTP semánticas (`409`, `422`, `503`). Las contraseñas se almacenan como hash SHA-256 (compatible con `SHA2()` de MySQL) y se comparan en tiempo constante con `hmac.compare_digest`.

### Sistema de Diseño UI/UX (Inspirado en Airbnb)

Construido siguiendo los lineamientos visuales documentados en [`DESIGN.md`](./DESIGN.md):

* **Paleta de Colores:**
  * **Rausch** (`#ff385c`) y **Rausch 600** (`#e00b41`): Acento coral característico para llamadas a la acción, logo y favoritos.
  * **Hof** (`#222222`): Texto principal, títulos y tipografía geométrica de alto contraste.
  * **Foggy** (`#6a6a6a`): Textos secundarios, descripciones y metadatos.
  * **Bebe** (`#ebebeb`): Divisores ultra-finos y bordes de tarjetas.
  * **Faint** (`#f7f7f7`): Lienzo de fondo suave.
  * **White** (`#ffffff`): Superficies elevadas de tarjetas y modales.
* **Componentes Firma:**
  * **Cápsula de Búsqueda Flotante:** Segmentos *Búsqueda / Fechas / Personas* con botón circular en Rausch y filtros rápidos por localidades de Tucumán.
  * **Tarjetas de Publicación (1:1):** Fotos *full-bleed* con radio de `12px`, badge *"Favorito entre huéspedes"*, carrusel de imágenes y botón de corazón para favoritos.
  * **Barra de Navegación Fija (80px):** 5 pestañas de catálogo (*Alojamientos*, *Restaurantes*, *Lugares Turísticos*, *Circuitos*, *Eventos y Ferias*) + *Mis Reservas* + *Panel de Consultas*.
  * **Tarjeta Lateral de Reserva (Sticky):** Cálculo automático de noches/comensales/pasajeros, verificación de disponibilidad en tiempo real, desglose de tarifas y confirmación inmediata.

---

## Variables de Entorno

El proyecto separa completamente la configuración sensible del código fuente mediante plantillas `.env.example` con valores locales ficticios.

### Frontend (`.env.example`)

```env
# URL base de la API en FastAPI (cualquier "/" final se limpia automáticamente)
VITE_API_URL=http://127.0.0.1:8001
```

En producción (**Vercel**), configurá `VITE_API_URL` apuntando al dominio público del backend en Render.

### Backend (`backend/.env.example`)

```env
# Opción A: URI completa de MySQL (local o servicio cloud)
DATABASE_URL=mysql+pymysql://root:tu_password@localhost:3306/TucuMax

# Opción B: Variables separadas (se usan si DATABASE_URL no está definida)
# DB_HOST=localhost
# DB_PORT=3306
# DB_USER=root
# DB_PASSWORD=tu_password
# DB_NAME=TucuMax

# Cifrado TLS hacia MySQL ("false" en local; "true" en Aiven / cloud)
DB_SSL=false
# DB_SSL_CA=/etc/secrets/ca.pem

# Orígenes permitidos para CORS (separados por coma, sin "/" final)
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

> [!IMPORTANT]
> **Buena práctica de seguridad:** Nunca versiones archivos `.env`, contraseñas ni certificados (`*.pem`, `*.key`) en Git. Todos estos archivos están excluidos en [`.gitignore`](./.gitignore); únicamente se versionan las plantillas `.env.example` con valores ficticios. En producción, cargá las credenciales reales desde los paneles de variables de entorno de **Vercel** y **Render**.

---

## Ejecución Local

### Requisitos previos

* **Python 3.10+**
* **Node.js 18+** y `npm`
* **MySQL 8** en ejecución con la base de datos `TucuMax` previamente creada mediante el script DDL del esquema (`tucumax_create.sql`).

### 1. Configurar e iniciar el Backend (FastAPI)

#### Windows (PowerShell)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
Copy-Item .env.example .env   # Editá .env con tu DATABASE_URL local de MySQL
.\venv\Scripts\python.exe -m uvicorn main:app --port 8001 --env-file .env
```

#### Linux / macOS (Bash)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # Editá .env con tu DATABASE_URL local de MySQL
uvicorn main:app --port 8001 --env-file .env
```

Una vez iniciado, la API responde en `http://127.0.0.1:8001`, con documentación interactiva Swagger en `http://127.0.0.1:8001/docs` y verificación de estado en `GET /health`.

### 2. Configurar e iniciar el Frontend (Vite + React)

Desde la raíz del repositorio:

#### Windows (PowerShell)

```powershell
Copy-Item .env.example .env   # Opcional en local (por defecto apunta a http://127.0.0.1:8001)
npm install
npm run dev
```

#### Linux / macOS (Bash)

```bash
cp .env.example .env          # Opcional en local (por defecto apunta a http://127.0.0.1:8001)
npm install
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

### 3. Compilar para Producción (Vercel)

```bash
npm run build
```
