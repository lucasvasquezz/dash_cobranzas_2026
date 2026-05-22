# dash_cobranzas

Dashboard de Cobranzas Canon Chile · Houm Operaciones.

Vista agregada para supervisores del equipo Canon Chile. Lee directamente la planilla "Cobranza Canon Regional" de Google Sheets vía Service Account, aplica reglas de negocio del semáforo de gestión, y renderiza KPIs, distribución por ejecutivo, distribución por tipificación, top comunas y tabla de casos críticos.

## Stack

- **Next.js 16.1.6** (App Router) + React 19.2.3
- **TypeScript** estricto
- **Tailwind CSS v4** + **shadcn/ui**
- **Recharts** para gráficos
- **googleapis** para lectura de Google Sheets
- **@auth0/nextjs-auth0** para autenticación (`auth.houm.com`, solo `@houm.com`)
- **Vercel** deploy con revalidación diaria (`revalidate = 86400`)

Proyecto gemelo: [dash_salidas](https://github.com/lucasvasquezz/dash_salidas) — mismo stack, mismo branding, dominio diferente.

## Setup local

### Requisitos
- Node.js 20+
- Cuenta `@houm.com` autorizada en Auth0
- Acceso al `.env.local` con las credenciales de Service Account y Auth0

### Pasos
```bash
git clone git@github.com:lucasvasquezz/dash_cobranzas.git
cd dash_cobranzas
npm install
cp .env.example .env.local
# Completar GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY y
# GOOGLE_SHEET_ID_COBRANZAS (las variables AUTH0_* todavía no se usan)
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000).

> **Auth0 pendiente.** En esta fase el dashboard se sirve sin login. El bloque
> Auth0 (`@auth0/nextjs-auth0`, `middleware.ts`, redirecciones a
> `auth.houm.com`) se enchufa en la siguiente iteración, una vez registrada la
> aplicación `dash_cobranzas` en Auth0.

## Estructura

```
.
├── .cursor/rules/cobranzas.mdc    Reglas de proyecto para Cursor
├── SKILL.md                       Diccionario del dominio Cobranzas
├── app/
│   ├── layout.tsx                 Layout raíz (Header + Geist)
│   ├── page.tsx                   Pestaña Cobranzas (default)
│   ├── siniestros/page.tsx        Placeholder Fase 2
│   └── globals.css                Tailwind v4 + vars naranja Houm
├── components/
│   ├── Header.tsx                 Naranja Houm con tabs
│   ├── KpiCard.tsx                Tarjetas KPI del header
│   ├── SemaphoreBar.tsx           Barra apilada del semáforo
│   ├── TipificacionDistribution.tsx
│   ├── EtapaCobroDistribution.tsx
│   ├── ExecutiveLoadChart.tsx     Recharts barras apiladas
│   ├── TopComunasChart.tsx        Top 15 comunas
│   ├── CasosCriticosTable.tsx     Tabla con filtros + paginación
│   └── DataIssuesBanner.tsx       Casos sucios (colapsable)
└── lib/
    ├── sheets.ts                  Cliente Google Sheets + parser
    ├── types.ts                   Tipos TypeScript del dominio
    ├── business-rules.ts          Semáforo, agregaciones, casos críticos
    ├── format.ts                  CLP, fechas, hora Santiago
    └── utils.ts                   `cn` de shadcn
```

## Reglas de negocio (resumen)

**Semáforo de gestión** (basado en columna `BB · Fecha de última gestión`):

| Color | Días sin gestión |
|---|---|
| 🟢 Verde | ≤ 7 días |
| 🟡 Amarillo | 8 – 30 días |
| 🔴 Rojo | > 30 días |
| ⚫ Sin contactar | sin fecha de gestión |

**Filtros base:**
- País = Chile
- Estado = Moroso (los "Al día" solo aparecen en el KPI total del header)
- Morosos sin ejecutivo se agrupan como "Sin asignar"

Para detalle completo del dominio ver [`SKILL.md`](./SKILL.md).

## Fuente de datos

- **Sheet ID:** `1tDYKsWGMj40cXlLlHZJI0lgTYqP1GzRTT_2wZL9O9bU`
- **Hoja:** `CL` (única fuente del dashboard)
- **Rango leído:** `CL!A1:BQ` (descarta 3 filas de headers)
- **Service Account:** `salidas-reader@houm-salidas.iam.gserviceaccount.com`
- **Refresco:** diario (24 hs) vía Next.js `revalidate`

## Roadmap

- **Fase 1 (actual)** — Pestaña Cobranzas con datos de Google Sheets
- **Fase 2** — Pestaña Siniestros (conectada a planilla específica + Metabase)
- **Fase 3** — Snapshots históricos diarios (Metabase como fuente de verdad)
- **Fase 4** — Vista por ejecutivo individual (operacional, no solo supervisor)

## Deploy

Vercel auto-deploy desde `main`. Variables de entorno configuradas en el dashboard de Vercel.

URL producción: `https://dash-cobranzas.vercel.app` (TBD).

## Mantenimiento

**Si cambia la estructura de la planilla `CL`:**
1. Actualizar el diccionario en `SKILL.md`
2. Actualizar `lib/types.ts` y `lib/sheets.ts` con las nuevas columnas
3. Probar localmente antes de mergear

**Si se agrega un ejecutivo:**
No requiere cambios de código. El parser descubre los ejecutivos dinámicamente de la columna `G`.

**Si cambian las reglas del semáforo:**
Editar `lib/business-rules.ts` (función `semaphoreBucket`) y actualizar la tabla en este README y en `SKILL.md`.

## Autoría

Lucas Vasquez · BI / Operations Analyst · Houm
