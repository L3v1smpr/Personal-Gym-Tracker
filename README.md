# FuerzaLog — Tracker de Entrenamiento Personal (PWA Full-Stack)

Aplicación Web Progresiva (PWA) multiusuario y escalable construida con **Next.js 16 (App Router)**, **TypeScript estricto**, **Tailwind CSS**, **Radix UI**, **Recharts**, **`@react-pdf/renderer`**, **Supabase (PostgreSQL + Auth + RLS)** y **animaciones 3D de MoveKit**.

Toda la interfaz, validaciones, catálogo base y reportes PDF están en **español**, conservando `canonical_name_en` y `aliases_en` en cada ejercicio para búsqueda bilingüe y mapeo exacto contra librerías externas de animaciones 3D.

---

## Arquitectura

- **Frontend:** Next.js 16 App Router (`src/app`), React 19, Tailwind CSS v4, primitivos accesibles Radix UI (`src/components/ui`), tipografía `Inter` con `tabular-nums`, modo oscuro por defecto y modo claro.
- **Backend y Datos:** Supabase PostgreSQL con 9 tablas protegidas por **Row Level Security (`auth.uid() = user_id`)**, trigger de perfil automático, bitácora de consentimientos `privacy_consent_logs` (Ley N° 21.719 de Chile), RPC `delete_my_account` y RPC `get_last_exercise_sets` para sobrecarga progresiva.
- **Privacidad (Ley N° 21.719 Chile):** Política pública en `/privacidad`, consentimientos separados sin casillas premarcadas en `/registro` y ejercicio directo de derechos **ARCOP + Bloqueo** en `/perfil` (`/api/privacy/export`, `/api/privacy/consent`, `/api/privacy/account`).
- **Sesión y Rutas:** `src/proxy.ts` (convención oficial de Next.js 16) refresca cookies de Supabase SSR y protege las rutas privadas sin bloquear `/`, `/login`, `/registro` ni `/privacidad`.
- **MoveKit 3D desacoplado:** Patrón Adapter (`ExerciseMediaProvider` -> `MoveKitProvider` en `src/services/media/`) consumido exclusivamente desde el servidor y Route Handlers (`/api/exercises/[id]/media` y `/api/exercises/media/batch`), con caché opcional en `exercise_media_cache` y fallback anatómico SVG interactivo (`AnatomicalFallback`).
- **PWA Offline:** `public/manifest.json`, íconos PNG (`192`, `512`, `maskable-512`, `apple-touch-icon`), Service Worker (`public/sw.js`) con caché `cache-first` para `/movekit/*` y cola de sincronización offline en IndexedDB + `localStorage` (`src/lib/offline/session-store.ts`).
- **Reportes PDF:** Endpoint autenticado `POST /api/reports/data` + renderizado vectorial cliente con `@react-pdf/renderer` (`WorkoutReportDocument`) en formato A4 editorial.

---

## Estructura Principal

```text
├── movekit/                  # Manifiesto privado del importador (catalog.json, status.json)
├── public/
│   ├── icons/                # Íconos PWA PNG
│   ├── movekit/              # Clips 3D MP4 y pósters WebP importados
│   ├── manifest.json         # Manifiesto PWA en español
│   └── sw.js                 # Service Worker resiliente para gimnasio
├── supabase/migrations/
│   ├── 20261226000001_initial_schema.sql
│   ├── 20261226000002_seed_exercises.sql    # 58 ejercicios curados ES/EN
│   └── 20261226000003_ley_21719_privacy.sql # Consentimientos y supresión (Ley 21.719)
├── src/
│   ├── app/                  # Rutas App Router (/hoy, /rutinas, /ejercicios, /entrenar, /progreso, /exportar, /perfil, /privacidad)
│   ├── components/           # UI Radix, ejercicios, rutinas, tracker activo, TV player, analítica, PDF, PWA
│   ├── lib/                  # Env, Supabase SSR/Browser/Admin, privacidad, offline store, métricas Epley/RIR, PDF
│   ├── services/             # MoveKit Adapter + servicios de ejercicios, rutinas, sesiones y analítica
│   ├── types/                # Tipos estrictos Database y dominio
│   └── proxy.ts              # Proxy de sesión de Next.js 16
└── tests/                    # Pruebas unitarias (métricas, MoveKit, PDF, privacidad)
```

---

## 1. Configurar Supabase (Base de Datos + Auth + RLS)

1. Crea un proyecto nuevo en [supabase.com](https://supabase.com).
2. Ve a **SQL Editor** y ejecuta en orden:
   - `supabase/migrations/20261226000001_initial_schema.sql`
   - `supabase/migrations/20261226000002_seed_exercises.sql` (inserta **58 ejercicios globales**, idempotente).
   - `supabase/migrations/20261226000003_ley_21719_privacy.sql` (añade control de consentimientos auditables y RPC `delete_my_account` conforme a la Ley N° 21.719 de Chile, idempotente).
3. En **Authentication → Providers**, verifica que **Email** esté activo. Si deseas habilitar Google OAuth, actívalo e indica la URL de callback de Supabase en Google Cloud Console.
4. En **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` (o tu dominio de producción en Vercel).
   - **Redirect URLs:** añade `http://localhost:3000/auth/callback` y `https://TU-DOMINIO.vercel.app/auth/callback`.

---

## 2. Variables de Entorno

Copia `.env.example` a `.env.local`:

```bash
cp .env.example .env.local
```

Completa las variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anon-o-publishable
SUPABASE_SERVICE_ROLE_KEY=            # Opcional (solo servidor, para caché global de medios)
NEXT_PUBLIC_APP_URL=http://localhost:3000

MOVEKIT_API_KEY=                      # Solo local/CI al sincronizar packs licenciados
MOVEKIT_API_BASE_URL=https://api.movekit.com/v1
MOVEKIT_CDN_BASE_URL=                 # Opcional si sirves clips desde R2/S3/Supabase Storage
```

---

## 3. MoveKit 3D (Muestra incluida y cómo añadir tu pack)

Este repositorio ya incluye los **12 ejercicios de muestra gratuitos de MoveKit** (24 archivos, ~19 MB en `public/movekit/`) registrados en `movekit/catalog.json` (fuera de `public/` y nunca importado en el cliente).

**Estado del último import (`movekit/status.json`):**
- `mode`: `sample`
- `exerciseCount`: `12` (`fromSample: 12`, `fromAccount: 0`)
- `downloaded`: `24` archivos (12 MP4 + 12 WebP)
- `missing`: `[]` (sin archivos faltantes)
- `unused`: no reportado por el importador en esta corrida

**Cómo sincronizar todos los ejercicios de un pack comprado:**
1. Compra un pack en [movekit.com/packs](https://movekit.com/packs) y obtén tu clave en [movekit.com/account/purchases](https://movekit.com/account/purchases).
2. Guarda la clave como `MOVEKIT_API_KEY` en `.env.local` (archivo ignorado por Git).
3. Ejecuta:
   ```bash
   npm run movekit:sync
   ```
4. **Si tu pack es grande para Git/Vercel:** sube el contenido de `public/movekit/` a Cloudflare R2, S3 o Supabase Storage y define `MOVEKIT_CDN_BASE_URL=https://tu-cdn/movekit` en Vercel. No necesitarás cambiar ningún componente de UI.

> **Importante:** La app en producción nunca llama a la API de MoveKit ni sirve previews con marca de agua (`previews.movekit.com`).

---

## 4. Desarrollo Local y Pruebas

```bash
npm install
npm run dev          # http://localhost:3000
npm run lint         # ESLint
npx tsc --noEmit     # TypeScript estricto
npm run test:unit    # Pruebas unitarias (métricas, MoveKit y PDF)
npm run build        # Build de producción
```

---

## 5. Despliegue en Vercel

1. Sube el repositorio a GitHub.
2. Importa el proyecto en [vercel.com](https://vercel.com) (framework preset: **Next.js**).
3. Agrega las variables de entorno de `.env.example` en **Settings → Environment Variables** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`, y opcionalmente `SUPABASE_SERVICE_ROLE_KEY` y `MOVEKIT_CDN_BASE_URL`).
4. Despliega. `next.config.ts` ya incluye `outputFileTracingIncludes` para empaquetar `movekit/**/*` únicamente en las rutas API de medios del servidor.
5. Actualiza las **Redirect URLs** en Supabase Auth con tu dominio real de Vercel (`https://tu-app.vercel.app/auth/callback`).

---

## Funcionalidades Destacadas

- **Registro activo optimizado para gimnasio:** Inicio en ≤ 2 toques, marca anterior (`Anterior: 70 kg × 8 @ RIR 2`), botones táctiles `±2.5`, `±1 rep`, selector rápido de RIR (`0 / 0.5 / 1 / 1.5 / 2 / 3 / 4+`), soporte para calistenia libre/lastrada/asistida, isométricos y cardio/deporte.
- **Temporizador de descanso automático:** Controles `-15s / +15s / Pausar / Saltar`, aviso sonoro (Web Audio) y vibración.
- **Modo Pantalla Grande (TV / Laptop / Tablet):** Foco visual 55–60% en la animación 3D MoveKit, tipografía gigante `tabular-nums`, Wake Lock, pantalla completa y atajos (`Espacio`, `←/→`, `↑/↓`, `+/-`, `S`, `F`, `Esc`).
- **Analítica:** KPIs, racha semanal, progresión 1RM (Epley), volumen semanal por grupo muscular y detección de fatiga acumulada (RIR vs. sensaciones).
- **Reportes PDF por rango de fechas:** Resumen ejecutivo, hitos/PRs y bitácora detallada sesión por sesión en PDF vectorial 100% en español.
