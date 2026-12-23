# Vigía — Control de Vencimientos y Cumplimiento (PWA B2B)

**Vigía** es una Progressive Web App (PWA) mobile-first e instalable en PC (Windows/Mac) y celulares, orientada a empresas y PyMEs para automatizar el control de vencimientos críticos, contratos con renovación automática, habilitaciones y documentación operativa de flota/personal.

---

## Arranque rápido

```bash
npm install
npm run dev
```

En Windows PowerShell, si la política de ejecución bloquea `npm.ps1`, usá `npm.cmd`:

```powershell
npm.cmd install
npm.cmd run dev
```

Scripts útiles:
- `npm run dev` — servidor de desarrollo Vite.
- `npm run typecheck` — validación TypeScript (`tsc --noEmit`).
- `npm run build` — compilación de producción en `dist/` (con `base: './'`).
- `npm run preview` — previsualización del build productivo (permite probar instalación PWA y Service Worker).
- `npm run icons` — regenera los íconos PNG válidos en `public/icons/`.

---

## Empresas demo incluidas (Multi-tenant)

Desde la pantalla de acceso podés ingresar en 1 clic con las tarjetas **"Probar Demo Modo Empresa"** o con credenciales:

| Empresa | Email corporativo | Contraseña | Datos precargados |
| --- | --- | --- | --- |
| **Logística Del Sur S.A.** | `admin@logisticadelsur.com.ar` | `vigia2026` | 14 vencimientos (flota, VTV, LiNTI, ART, SENASA, contratos) |
| **Constructora Norte S.R.L.** | `direccion@constructoranorte.com.ar` | `vigia2026` | 8 vencimientos (obras, grúas, seguros, contratistas) |

Dentro de la app, el header superior permite cambiar en vivo el **rol simulado** (`Administrador` / `Operativo` / `Auditoría - Solo lectura`) para validar cómo se habilitan u ocultan acciones según permisos.

---

## Arquitectura del proyecto

```text
├── public/
│   ├── manifest.webmanifest     # Metadatos PWA instalable
│   ├── sw.js                    # Service Worker liviano (shell cache)
│   └── icons/                   # icon.svg, icon-192.png, icon-512.png, maskable
├── scripts/
│   └── generate-icons.mjs       # Generador PNG válido con zlib (sin dependencias)
├── src/
│   ├── context/AppContext.tsx   # Estado global reactivo y toasts
│   ├── hooks/usePwaInstall.ts   # Manejo de beforeinstallprompt + detección Safari iOS
│   ├── services/
│   │   ├── dataService.ts       # Persistencia desacoplada por company_id (localStorage)
│   │   ├── seedData.ts          # Empresas demo y plantilla inicial sugerida
│   │   └── ocrService.ts        # Helper aislado para conectar OCR/IA a futuro
│   ├── utils/compliance.ts      # Fechas locales, semáforo, KPIs, wa.me y export CSV UTF-8
│   ├── components/              # AppShell, BrandMark, Toasts y modales CRUD/Alertas
│   └── pages/                   # Login, Dashboard, Items, Automations, Portal, Upload, Report, Settings
└── supabase/
    └── schema.sql               # Tablas multi-tenant, RLS, RPC públicas y Storage
```

---

## Instalación como PWA

- **Chrome / Edge / Brave (Windows, Mac y Android):** hacé clic en el botón **Instalar App** dentro de la interfaz o en el ícono de instalación de la barra de direcciones (requiere HTTPS o `localhost` sobre `npm run preview`).
- **Safari en iPhone / iPad:** tocá **Instalar App** para ver la guía rápida (*Compartir → Agregar a inicio*).

---

## Migración futura a Supabase (Auth + Postgres + Storage)

1. **Crear proyecto en Supabase** y ejecutar el contenido de [`supabase/schema.sql`](./supabase/schema.sql) en el **SQL Editor**.
   - Crea las 7 tablas multi-tenant con `company_id` y RLS estricto (`companies`, `profiles`, `items`, `documents_history`, `automation_rules`, `automation_logs`, `upload_requests`).
   - Agrega las RPC `SECURITY DEFINER` (`get_upload_request_by_token` y `submit_external_upload`) para que el **Portal de Carga Externa** siga funcionando sin login sin exponer datos a `anon`.
2. **Storage:** crear un bucket privado llamado `vigia-documents` y aplicar las políticas comentadas al final de `schema.sql` (rutas con prefijo `<company_id>/<item_id>/<archivo>`).
3. **Conectar el frontend:** instalar `@supabase/supabase-js`, crear `src/services/supabaseClient.ts` usando `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, y reemplazar la implementación interna de `src/services/dataService.ts` manteniendo las mismas firmas de métodos (sin necesidad de reescribir las pantallas).
4. **OCR real (opcional):** reemplazar el cuerpo simulado de `src/services/ocrService.ts` por una llamada a una Supabase Edge Function que invoque tu motor de OCR o modelo de visión sobre el archivo subido.

---

## Programar alertas automáticas diarias

Una vez conectado a Supabase Postgres:

1. Creá una **Edge Function** (ej. `run-daily-alerts`) que consulte `items` + `automation_rules` de cada empresa donde `notifications_enabled = true`, evalúe `due_date - current_date` y las ventanas `auto_renewal_notice_days`, inserte los registros en `automation_logs` y despache:
   - **Email:** Resend / Postmark / SES.
   - **WhatsApp Business API** o **Webhook** hacia la columna `companies.webhook_url` (compatible con **n8n** o **Make** usando el mismo JSON que genera el botón *"Probar disparo"* en la pantalla de Automatizaciones).
2. Programá la ejecución diaria con `pg_cron` + `pg_net`:

```sql
select cron.schedule(
  'vigia-daily-alerts',
  '0 11 * * *', -- 08:00 AM ART (UTC-3)
  $$
    select net.http_post(
      url := 'https://<TU_PROJECT_REF>.supabase.co/functions/v1/run-daily-alerts',
      headers := '{"Content-Type":"application/json","Authorization":"Bearer <SERVICE_ROLE_KEY>"}'::jsonb,
      body := '{}'::jsonb
    );
  $$
);
```
