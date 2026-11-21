# Tucumax — Portal Web de Turismo y Reservas

Portal exclusivo para el **Turista / Cliente** de **Tucumax**, una plataforma integral de reservas de alojamientos, gastronomía, lugares de interés, circuitos turísticos y eventos en la provincia de Tucumán.

---

## 🎨 Sistema de Diseño (Inspirado en Airbnb)
Construido siguiendo los lineamientos visuales de [`DESIGN.md`](./DESIGN.md):

* **Paleta de Colores:**
  * **Rausch** (`#ff385c`) y **Rausch 600** (`#e00b41`): Acento coral característico para llamadas a la acción, logo y favoritos.
  * **Hof** (`#222222`): Texto principal, títulos y tipografía geométrica de alto contraste.
  * **Foggy** (`#6a6a6a`): Textos secundarios, descripciones y metadatos.
  * **Bebe** (`#ebebeb`): Divisores ultra-finos y bordes de tarjetas.
  * **Faint** (`#f7f7f7`): Lienzo de fondo suave.
  * **White** (`#ffffff`): Superficies elevadas de tarjetas y modales.
* **Componentes Firma:**
  * **Cápsula de Búsqueda Flotante:** Segmentos *Búsqueda / Fechas / Personas* con botón circular en Rausch y filtros rápidos por localidades de Tucumán.
  * **Tarjetas de Publicación (1:1):** Fotos full-bleed con radio de 12px, badge *"Favorito entre huéspedes"*, carrusel de imágenes y botón de corazón para favoritos.
  * **Barra de Navegación Fija (80px):** 5 pestañas de catálogo (*Alojamientos*, *Restaurantes*, *Lugares Turísticos*, *Circuitos*, *Eventos y Ferias*) + *Mis Reservas*.
  * **Tarjeta Lateral de Reserva (Sticky):** Cálculo automático de fechas/comensales/pasajeros, verificación de disponibilidad en tiempo real, desglose de tarifas y confirmación inmediata.

---

## ⚡ Conexión con el Backend

La aplicación consume la API REST de FastAPI (`backend/main.py`).

* **Variable de Entorno Centralizada:**
  * En `.env`:
    ```env
    VITE_API_URL=http://127.0.0.1:8001
    ```
  * En producción (Vercel), solo debés configurar la variable `VITE_API_URL` apuntando al dominio de tu backend desplegado (cualquier `/` final se limpia automáticamente).

---

## 🚀 Entidades del Modelo Relacional y Funcionalidades

1. **Alojamientos (`ALOJAMIENTO`):**
   * Grilla con fotos (`IMG_ALOJAMIENTO`), tipo de alojamiento (`TIPO_ALOJAMIENTO`), servicios incluidos (`SERVICIO`) y precio por noche.
   * Modal de detalle con selección espaciosa de habitaciones (`HABITACION`) y disponibilidad en tiempo real.

2. **Restaurantes (`RESTAURANTE`):**
   * Fotos (`IMG_RESTO`), tipo de cocina (`TIPO_COMIDA`), características y rango de precio (`CARACTERISTICA_RESTO`, ej. `$$`, `$$$`).
   * Reserva de mesa con comensales, fecha y turno horario (`RESERVA_RESTO`).

3. **Lugares Turísticos (`LUGAR_TURISTICO`):**
   * Fotos (`IMG_TURISTICO`), dirección, coordenadas y horarios.
   * Lista de actividades (`ACTIVIDAD`) indicando si requiere entrada y su valor.
   * Circuitos que recorren el atractivo.

4. **Circuitos (`CIRCUITO`):**
   * Excursiones guiadas con fecha de inicio, horario y precio base.
   * Itinerario paso a paso con los atractivos que recorre (`CIRCUITO_TIENE` + `LUGAR_TURISTICO`).
   * Reserva de cupos para pasajeros (`RESERVA_CIRCUITO`).

5. **Eventos y Ferias (`EVENTO`):**
   * Fechas, localidad (`LOCALIDAD`), sponsors oficiales (`SPONSOR`) y reserva de tickets (`RESERVA_EVENTO`).

6. **Sistema de Reseñas y Comentarios:**
   * Calificación con estrellas (1 a 5), comentarios y likes atómicos para `COMENTARIO_HOTEL`, `COMENTARIO_RESTO`, `COMENTARIO_TURISTICO` y `COMENTARIO_EVENTO`.

7. **Flujo de Usuario Turista (Autenticación Limpia):**
   * Modal de *"Ingresar / Registrarse"* por email (con sugerencias de cuentas demo existentes) o creación de cuenta nueva.
   * Sin listas de administración expuestas: sesión persistente en `localStorage`.

8. **Mis Reservas:**
   * Tarjetas con diseño enriquecido para Hoteles, Restaurantes, Circuitos y Eventos.
   * Visualización de precios congelados, fechas, desglose y cancelación con confirmación (`PATCH /reservas/{id}/cancelar`).

---

## 🛠️ Ejecución Local

### 1. Configurar e iniciar el Backend (FastAPI)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
Copy-Item .env.example .env   # Editá .env con tu DATABASE_URL de MySQL
.\venv\Scripts\python.exe -m uvicorn main:app --port 8001 --env-file .env
```

### 2. Configurar e iniciar el Frontend (Vite + React)
```powershell
Copy-Item .env.example .env   # Opcional en local (por defecto apunta a http://127.0.0.1:8001)
npm install
npm run dev
```
La aplicación estará disponible en `http://localhost:5173`.

### 3. Compilar para Producción (Vercel)
```powershell
npm run build
```
