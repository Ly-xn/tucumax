# TucuMax API (FastAPI + MySQL)

Backend REST de la plataforma de turismo TucuMax. Trabaja sobre la base MySQL
ya creada con `tucumax_create.sql` (no crea ni modifica tablas).

## Estructura

| Archivo | Contenido |
|---|---|
| `database.py` | Engine (PyMySQL, `pool_pre_ping=True`), sesión y lectura de `DATABASE_URL` |
| `models.py` | Modelos SQLAlchemy 1:1 con el esquema |
| `schemas.py` | Validación y respuestas con Pydantic v2 |
| `main.py` | App FastAPI, CORS y todas las rutas |

## Correr en local (Ubuntu)

```bash
sudo apt install python3-venv          # sólo la primera vez
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env                    # y editá DATABASE_URL
uvicorn main:app --reload
```

En Windows es igual, pero se activa con `.venv\Scripts\activate`.

Abrí http://localhost:8000/docs para probar todos los endpoints.

Requiere Python 3.10 o superior (Ubuntu 22.04 / 24.04 vienen bien).

## Deploy en la nube (Render + Aiven MySQL + Vercel)

- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"`
- **Variables de entorno en Render:**
  - `DATABASE_URL` (Service URI de Aiven) **o** `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (en Aiven suele ser `defaultdb`).
  - `DB_SSL=true` (y opcionalmente `DB_SSL_CA=/etc/secrets/ca.pem` si cargás el certificado de Aiven como Secret File).
  - `ALLOWED_ORIGINS=http://localhost:5173,https://tu-app.vercel.app`
- **Healthcheck:** `GET /health` (verifica también la conexión con la BD).

`--proxy-headers` evita redirecciones a `http://` detrás del HTTPS de Render,
que el navegador bloquearía desde el frontend en Vercel.

## Endpoints principales

| Recurso | Rutas |
|---|---|
| Autenticación | `POST /auth/login` (login con email y contraseña), `POST /auth/register` (alias de registro) |
| Catálogos | `/tipos-alojamiento`, `/servicios`, `/tipos-comida`, `/caracteristicas-resto`, `/localidades`, `/tipos-evento`, `/sponsors` |
| Alojamientos | `/alojamientos` (filtros `q`, `id_tipo_alojamiento`, `id_servicio`), `/{id}/habitaciones`, `/{id}/imagenes`, `/{id}/comentarios`, `/{id}/servicios` |
| Habitaciones | `/habitaciones`, `/{id}/servicios`, `/{id}/disponibilidad?fecha_inicio=&cantidad_dias=` |
| Clientes | `GET/POST /clientes`, `GET/PUT/PATCH/DELETE /clientes/{id}` (perfil: nombre, apellido, dni_pasaporte, nacionalidad), `/{id}/telefonos`, `/{id}/emails`, `/{id}/medios-pago`, `/{id}/reservas` |
| Restaurantes | `/restaurantes` (filtros `q`, `id_tipo_comida`, `id_caract`), `/{id}/tipos-comida`, `/{id}/caracteristicas`, `/{id}/imagenes`, `/{id}/comentarios` |
| Turismo | `/lugares-turisticos`, `/actividades`, `/circuitos`, `/circuitos/{id}/lugares` |
| Eventos | `/eventos` (filtros `q`, `id_localidad`, `id_tipo_evento`, `desde`, `hasta`), `/{id}/sponsors`, `/{id}/imagenes`, `/{id}/comentarios` |
| Imágenes | `/imagenes-alojamiento`, `/imagenes-restaurante`, `/imagenes-lugar`, `/imagenes-evento` |
| Comentarios | `/comentarios-alojamiento`, `/comentarios-restaurante`, `/comentarios-lugar`, `/comentarios-evento` (+ `POST /{id}/like`) |
| Reservas | `GET/POST /reservas`, `GET /reservas/{id}`, `PATCH /reservas/{id}/cancelar` |
| Consultas SQL | `/consultas/agenda-eventos`, `/consultas/restaurantes-comentados`, `/consultas/eventos-patrocinadores`, `/consultas/circuito-lugares/{id_circuito}`, `/consultas/importe-reservas-habitacion` |

Convenciones:

- `GET` lista (paginada con `skip` y `limit`), `POST` crea, `PATCH` actualiza
  sólo los campos enviados y `DELETE` elimina.
- Alojamientos, habitaciones, clientes y circuitos usan **baja lógica**
  (`activo = false`). Los listados los ocultan salvo `?incluir_inactivos=true`.
- Los `DECIMAL` (precios, coordenadas) se devuelven como números JSON.
- Errores: 404 si no existe, 422 por datos inválidos o una FK inexistente,
  409 si se intenta borrar algo que otros registros usan, o si no hay stock.

### Ejemplo: crear una reserva

```json
POST /reservas
{
  "id_cliente": 1,
  "habitaciones": [{ "id_habitacion": 2, "fecha_inicio": "2026-11-10", "cantidad_dias": 3 }],
  "restaurantes": [{ "id_resto": 1, "cant_personas": 2, "fecha_reserva": "2026-11-11", "hora_reserva": "21:00" }],
  "circuitos":    [{ "id_circuito": 1, "fecha_recorrido": "2026-11-12", "cant_personas": 2 }],
  "eventos":      [{ "id_evento": 3, "cant_entradas": 2 }]
}
```

Se guarda en una sola transacción. El precio de cada habitación se congela en
`precio_congelado` y se controla el stock noche por noche: las reservas
canceladas no ocupan lugar.

## Notas de portabilidad

- **Mayúsculas en nombres de tabla:** MySQL en Windows guarda las tablas en
  minúsculas y en Linux distingue mayúsculas. Al arrancar, la API detecta el
  nombre real de cada tabla, así que funciona tanto con `TIPO_ALOJAMIENTO`
  como con `tipo_alojamiento` (por ejemplo, con un dump hecho en Windows).
- `cryptography` es necesaria para que PyMySQL se autentique contra MySQL 8
  (`caching_sha2_password`).
