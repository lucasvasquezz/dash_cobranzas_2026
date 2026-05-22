# SKILL · Dashboard Cobranzas Canon Chile · Houm

Documentación extendida del dominio. Para reglas de código consultar `.cursor/rules/cobranzas.mdc`.

---

## 1. Contexto de negocio

Houm es una empresa de property management que opera en Chile, Colombia y México. El equipo de **Cobranzas Canon Chile** se encarga de gestionar la recuperación del canon (arriendo mensual) cuando un arrendatario no paga.

Este dashboard sirve a los **supervisores y líderes** del equipo (no a los ejecutivos individuales). Provee una vista agregada del estado del portafolio chileno de cobranzas, identifica casos críticos y mide la carga/desempeño por ejecutivo.

## 2. Flujo del proceso de cobranza

```
Contrato activo (LEASED)
    │
    ▼
Pago mensual del canon
    │
    ├── ✅ Pagado a tiempo → Estado: "Al día"
    │
    └── ❌ No pagado → Estado: "Moroso"
            │
            ▼
        Asignación a ejecutivo de cobranza
            │
            ▼
        Gestión multicanal:
          - Llamada + WhatsApp + Correo (estándar)
          - Cobro presencial (visita a la propiedad)
          - PreAviso DICOM
          - Reporte DICOM
            │
            ▼
        Resultado (TIPIFICACIÓN):
          - Compromiso/Acuerdo de pago
          - Cliente intención de pago
          - Contacto sin acuerdo
          - Sin contacto
          - Renuente
          - Incumple acuerdo
          - Caso especial
            │
            ▼
        Escalamiento (si aplica):
          - En proceso de salida (deriva a Salidas)
          - Posible abandono
          - Restitución
          - SINIESTRO NUEVO / SINIESTRO ACTIVO (deriva a Siniestros)
            │
            ▼
        Resolución:
          - Pagado → vuelve a "Al día"
          - SUS INACTIVA → suscripción cerrada
          - Confirmación en tesorería → en validación final
```

## 3. Reglas del semáforo (días sin gestión)

El indicador principal de la salud operacional del equipo es **cuán reciente fue el último contacto con cada arrendatario moroso**.

| Color | Días sin gestión | Significado operacional |
|---|---|---|
| 🟢 **Verde** | ≤ 7 días | Gestión reciente — caso bajo control |
| 🟡 **Amarillo** | 8 – 30 días | Requiere seguimiento — empieza a enfriarse |
| 🔴 **Rojo** | > 30 días | Retrasado — necesita intervención urgente |
| ⚫ **Sin contactar** | `Fecha última gestión` vacía | Caso nunca gestionado desde que se marcó moroso |

**Fórmula:** `días_sin_gestión = hoy() - col BB (Fecha de última gestión)`

Zona horaria de referencia: `America/Santiago`.

## 4. Estructura de la planilla fuente

### 4.1. Identificación del archivo

- **Nombre:** "Cobranza Canon · Regional"
- **Sheet ID:** `1tDYKsWGMj40cXlLlHZJI0lgTYqP1GzRTT_2wZL9O9bU`
- **Hoja principal:** `CL` (única fuente del dashboard en Fase 1)
- **Otras hojas presentes (NO leer):** `data`, `data_collection`, `insert_cl`, `importPropertyClass`, `export`, `Copy of BASE GENERAL`, `Copy of BASE GENERAL 1`, `XX`, `Sheet14`, `validacion_datos`, `Pivot Table 1`

### 4.2. Layout de la hoja CL

| Fila | Rol | Notas |
|---|---|---|
| 1 | Grupo | Etiqueta de bloque (`subscription`, `Ejecutivo Asignado`, `Contract`, `Salida`, `Arrendatario`, `Detalle Morosidad`) |
| 2 | Nombre amigable | Lo que los ejecutivos leen en la planilla |
| 3 | Campo técnico | Coincide con el nombre del campo en el DWH (Redshift) |
| 4+ | Datos | 6,976 contratos chilenos (Mayo 2026) |

### 4.3. Diccionario de columnas críticas

Solo se documentan las que se usan en el dashboard. Para el listado completo ver `cobranzas.mdc`.

#### Identificación
- **A · `contract_id`** — llave primaria, entero (ej. `27443`)
- **E · `legacy_id`** — llave de cruce con DWH/Redshift (ej. `25609`)
- **G · `Ejecutivo Asignado`** — string, nullable. 8 valores válidos + null = "Sin asignar"
- **H · `Estado`** — `Al día` | `Moroso`
- **I · `pais`** — siempre `Chile` en este dashboard

#### Plan y propiedad
- **J · `Tipo Ejecutivo Propiedad`** — `KAM`, `VIP`, etc. (landlord_class)
- **N · `plan PP`** — plan del propietario (`Básico con seguro Premium`, etc.)
- **P · `valor canon`** — monto mensual en CLP

#### Contacto y ubicación
- **U/V/W** — nombre, teléfono, email del arrendatario
- **X · `macrozone_name`** — comuna (Santiago Centro, Estación Central, etc.)
- **Y · `full_address`** — dirección completa

#### Morosidad
- **AC · `monto_deuda`** — total adeudado en CLP (KPI principal)
- **AG · `atrasos`** — número de cuotas vencidas (1-11)
- **AH · `moroso desde`** — fecha desde la cual debe
- **AM · `retraso último pago`** — días desde el último vencimiento
- **AO · `comportamiento de pago`** — `> 45`, etc.

#### Gestión del ejecutivo
- **AX · `TIPIFICACIÓN`** — estado manual asignado por el ejecutivo (19 valores)
- **AY · `Etapa de cobro`** — acción de gestión (8 valores)
- **BA · `Fecha del Acuerdo / Compromiso`** — fecha (si hay compromiso)
- **BB · `Fecha de última gestión`** — **CLAVE para el semáforo**
- **BC · `OBSERVACIONES`** — texto libre
- **BE · `DICOM`** — booleano (reportado a DICOM)
- **BJ-BO** — 3 visitas presenciales (fecha + observación cada una)
- **BQ · `Link de Kustomer gestion Canon`** — URL al ticket en Kustomer

#### Cruce con Siniestros
- **AT · `compañia de seguros`** — Avla, etc.
- **AU · `meses garantizados`** — cuántos meses cubre el seguro
- **AV · `siniestro en sistema`** — `ACTIVE` / `FINISHED` / `CANCELED` / `REJECTED`
- **AW · `etapa siniestro sistema`** — etapa del proceso de siniestro

## 5. Catálogos oficiales

### 5.1. TIPIFICACIÓN (col AX)

| Valor | Conteo | Significado |
|---|---|---|
| Al día | 998 | El caso volvió a estar al día |
| Sin gestión | 424 | Caso nunca gestionado |
| Sin contacto | 191 | Intentó gestión pero no respondió |
| Compromiso de pago | 121 | Cliente se comprometió a una fecha |
| En proceso de salida | 92 | Está saliendo del contrato |
| Posible abandono | 70 | Indicios de que abandonó la propiedad |
| SINIESTRO ACTIVO | 59 | Hay siniestro activo asociado |
| Acuerdo de pago | 56 | Acuerdo formal con plan de pago |
| SINIESTRO NUEVO | 43 | Recién derivado a siniestros |
| Contacto sin acuerdo | 38 | Habló pero no se comprometió |
| Incumple acuerdo de pago | 32 | Tenía acuerdo y no cumplió |
| Cliente intencion de pago | 29 | Manifestó intención pero sin compromiso firme |
| Renuente | 27 | Se niega a pagar |
| Caso especial | 26 | Requiere atención manual |
| SUS INACTIVA | 4 | Suscripción inactiva |
| Viene de siniestro | 3 | Regresó de siniestros |
| Confirmación en tesorería | 3 | Pagó, esperando confirmación |
| (vacío) | 4,759 | Sin tipificar (mayoría son "Al día") |
| `al` | 1 | **Dato sucio — corregir a "Al día"** |

### 5.2. Etapa de cobro (col AY)

| Valor | Conteo | Significado |
|---|---|---|
| Llamada+WhatsApp+Correo | 1,355 | Gestión multicanal estándar |
| Restitución | 83 | Gestión por restitución de propiedad |
| Cobro presencial | 76 | Visita física a la propiedad |
| Reporte DICOM | 39 | Reporte efectivo a DICOM |
| En proceso de salida | 33 | Derivado al equipo de salidas |
| PreAviso DICOM | 33 | Notificación previa al DICOM |
| Viene de siniestro | 2 | Derivado de siniestros |
| (vacío) | 5,354 | Sin etapa registrada |
| `35733` | 1 | **Dato sucio — serial de fecha mal interpretado** |

### 5.3. Etapas del flujo de siniestro (col AW)

Cuando el caso escala a siniestros, recorre estas etapas:

1. **COBRANZA_PRE_JUDICIAL** (172 casos en data, 97 en CL) — gestión prejudicial
2. **AUDIENCIA_DE_CONCILIACION** (9, 1) — instancia de conciliación
3. **SALIDA_ACORDADA** (127, 83) — se acordó la salida del arrendatario
4. **COBRANZA_JUDICIAL** (68, 16) — escaló a tribunales
5. **DESOCUPADO** (8, 5) — propiedad desocupada
6. **POST_SALIDA** (14, 0) — gestión post-egreso
7. **NORMALIZADO** (39, 13) — situación normalizada (pago/acuerdo)

## 6. Casos sucios conocidos

Detectados durante el análisis inicial. Mostrar en banner discreto:

| Tipo | Conteo | Detalle |
|---|---|---|
| `TIPIFICACIÓN = "al"` | 1 | Probable typo de "Al día" |
| `Etapa de cobro = 35733` | 1 | Serial de fecha interpretado como número |
| Fechas con año fuera de rango | 2 | Celdas N515 y BJ516 con valor ~año 20300 |
| `contract_id` duplicado | 0 conocidos | Validar al cargar |

Heurística general:
- Año < 1990 o > 2030 → dato inválido
- TIPIFICACIÓN no está en el catálogo de 19 valores → dato sucio
- Etapa de cobro es numérica → dato sucio
- monto_deuda < 0 → dato inválido

## 7. Casos especiales del modelado

### 7.1. "Al día" con deuda > 0

Hay contratos marcados como "Al día" pero con `monto_deuda > 0`. Esto pasa cuando:
- Pagaron justo antes del corte del DWH
- El sistema todavía no actualizó el estado
- Caso de "Confirmación en tesorería"

**Regla:** filtrar tablas y gráficos detalle por `H = 'Moroso'`. No inferir morosidad por `monto_deuda > 0`.

### 7.2. Casos sin ejecutivo asignado

115 morosos sin `Ejecutivo Asignado`. Causas posibles:
- Caso recién marcado moroso, aún sin asignar
- Caso de un ejecutivo que dejó la empresa
- Casos KAM/especiales que requieren asignación manual

**Tratamiento:** mostrar como grupo "Sin asignar" en gráficos y tablas. KPI separado para visibilizar el backlog.

### 7.3. Casos en transición a Siniestros

Casos con `TIPIFICACIÓN` = `SINIESTRO NUEVO` o `SINIESTRO ACTIVO`:
- Siguen apareciendo en cobranzas (no se eliminan)
- Tienen poblada la columna `AW · etapa siniestro sistema`
- El ejecutivo de cobranza puede tener gestión adicional o estar pasivo

**Tratamiento:** mostrar como subgrupo dentro de morosos. En Fase 2 (pestaña Siniestros) será el cruce principal.

## 8. Variables de entorno requeridas

```bash
# Google Sheets API
GOOGLE_SERVICE_ACCOUNT_EMAIL=salidas-reader@houm-salidas.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BA...\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_ID_COBRANZAS=1tDYKsWGMj40cXlLlHZJI0lgTYqP1GzRTT_2wZL9O9bU

# Auth0 — replicar valores de dash_salidas
AUTH0_SECRET=...                            # Genera con: openssl rand -hex 32
AUTH0_BASE_URL=http://localhost:3000        # En prod: https://dash-cobranzas.vercel.app
AUTH0_ISSUER_BASE_URL=https://auth.houm.com
AUTH0_CLIENT_ID=...
AUTH0_CLIENT_SECRET=...
```

**Importante sobre `GOOGLE_PRIVATE_KEY`:**
- En `.env.local`: con saltos de línea reales o con `\n` literal — Next.js parsea ambos.
- En Vercel: pegar con `\n` literales (Vercel no acepta multilínea).
- En código, normalizar: `process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')`

## 9. Glosario

- **Canon** — pago mensual del arriendo
- **DICOM** — registro de morosidad comercial chileno (penaliza al deudor)
- **KAM** — Key Account Manager, gestor de propietarios premium
- **AA** — Arrendatario
- **AP** — Arrendador / Propietario
- **DWH** — Data Warehouse (Redshift en Houm)
- **Siniestro** — uso del seguro/garantía de arriendo por incumplimiento
- **Garantía** — depósito o mes pagado por adelantado que cubre incumplimientos
- **Tipificación** — clasificación manual del estado del caso por el ejecutivo
- **Restitución** — proceso de recuperar la propiedad del arrendatario
- **legacy_id** — ID heredado del sistema antiguo, usado como llave en Redshift
- **macrozone** — comuna en Chile, zona geográfica
