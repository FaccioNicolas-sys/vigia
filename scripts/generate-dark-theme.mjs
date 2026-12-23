// Genera src/theme-dark.css: overrides de modo oscuro para las utilidades Tailwind usadas en src/.
// Uso: node scripts/generate-dark-theme.mjs   (o: npm run theme:css)
// Tailwind v4 (class-based): el modo oscuro se activa con la clase `.dark` en <html>.
// Todo va dentro de @media screen para que la impresión (PDF) sea SIEMPRE clara.
import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve(process.cwd(), 'src');
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(e.name)) files.push(p);
  }
})(srcDir);

const re =
  /(?<![\w-])((?:hover:|disabled:|group-hover:|focus:)?)(bg|text|border|divide|ring)-(white|slate|red|amber|sky|emerald|indigo|teal|blue)(?:-(\d{2,3}))?(?:\/(\d{1,3}))?(?![\w-])/g;

const tokens = new Set();
for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  for (const m of txt.matchAll(re)) tokens.add(m[0]);
}

const TONES = {
  red: { rgb: '248 113 113', text: '#fca5a5' },
  amber: { rgb: '251 191 36', text: '#fcd34d' },
  sky: { rgb: '56 189 248', text: '#7dd3fc' },
  emerald: { rgb: '52 211 153', text: '#6ee7b7' },
  indigo: { rgb: '129 140 248', text: '#a5b4fc' },
  teal: { rgb: '45 212 191', text: '#5eead4' },
};

const mix = (c, alpha) =>
  alpha === undefined ? c : `color-mix(in srgb, ${c} ${alpha}%, transparent)`;

function declFor(prefix, hue, shade, alpha, variant) {
  const s = shade ? Number(shade) : undefined;
  const a = alpha === undefined ? undefined : Number(alpha);
  const hover = variant === 'hover:' || variant === 'group-hover:';

  if (hue === 'white') {
    if (prefix === 'ring') return ['--tw-ring-color', 'var(--bg-surface)'];
    if (prefix === 'bg' && (a === undefined || a >= 80)) return ['background-color', mix('var(--bg-surface)', a)];
    return null;
  }

  if (hue === 'slate') {
    if (prefix === 'bg') {
      if (s === 50) return ['background-color', mix('var(--bg-surface-muted)', a)];
      if (s === 100) return ['background-color', mix('var(--bg-surface-strong)', a)];
      if (s === 200) return ['background-color', mix('var(--border-subtle)', a)];
      if (s === 300) return ['background-color', mix('var(--border-strong)', a)];
      return null;
    }
    if (prefix === 'text') {
      if (s === 900 || s === 800) return ['color', 'var(--text-primary)'];
      if (s === 700) return ['color', 'var(--text-body)'];
      if (s === 600) return ['color', 'var(--text-secondary)'];
      if (s === 500) return ['color', 'var(--text-muted)'];
      if (s === 400) return ['color', 'var(--text-faint)'];
      return null;
    }
    if (prefix === 'border') {
      if (s === 50 || s === 100) return ['border-color', 'var(--border-faint)'];
      if (s === 200) return ['border-color', 'var(--border-subtle)'];
      if (s === 300) return ['border-color', 'var(--border-strong)'];
      if (s === 900) return ['border-color', 'var(--accent)'];
      return null;
    }
    if (prefix === 'ring' && s === 900) {
      return ['--tw-ring-color', 'var(--text-primary)'];
    }
    if (prefix === 'divide') {
      if (s === 100) return ['border-color', 'var(--border-faint)'];
      if (s === 200) return ['border-color', 'var(--border-subtle)'];
    }
    return null;
  }

  if (hue === 'blue') {
    if (prefix === 'bg') {
      if (s === 50) return ['background-color', mix(hover ? 'var(--accent-soft-strong)' : 'var(--accent-soft)', a)];
      if (s === 100) return ['background-color', mix('var(--accent-soft-strong)', a)];
      if (s === 200) return ['background-color', mix('var(--accent-border)', a)];
      if (s === 600) return ['background-color', mix(hover ? 'var(--accent-hover)' : 'var(--accent)', a)];
      if (s === 700) return ['background-color', mix('var(--accent-hover)', a)];
      return null;
    }
    if (prefix === 'text') {
      if (s >= 500) return ['color', 'var(--accent-text)'];
      return null;
    }
    if (prefix === 'border') {
      if (s >= 100 && s <= 300) return ['border-color', 'var(--accent-border)'];
      if (s === 500 || s === 600) return ['border-color', 'var(--accent)'];
      return null;
    }
    if (prefix === 'ring') {
      if (s === 500 || s === 600) return ['--tw-ring-color', mix('var(--accent)', a)];
      return null;
    }
    return null;
  }

  const tone = TONES[hue];
  if (!tone) return null;
  if (prefix === 'bg') {
    const base = { 50: 0.12, 100: 0.2, 200: 0.28 }[s];
    if (base === undefined) return null;
    const k = hover ? base + 0.06 : base;
    const al = +(k * (a === undefined ? 1 : a / 100)).toFixed(3);
    return ['background-color', `rgb(${tone.rgb} / ${al})`];
  }
  if (prefix === 'border') {
    if (s >= 100 && s <= 300) return ['border-color', `rgb(${tone.rgb} / 0.35)`];
    return null;
  }
  if (prefix === 'text') {
    if (s >= 500) return ['color', tone.text];
    return null;
  }
  return null;
}

const esc = (t) => t.replace(/([:/])/g, '\\$1');
const rules = new Set();

for (const tok of tokens) {
  const m = tok.match(
    /^((?:hover:|disabled:|group-hover:|focus:)?)(bg|text|border|divide|ring)-(white|slate|red|amber|sky|emerald|indigo|teal|blue)(?:-(\d{2,3}))?(?:\/(\d{1,3}))?$/,
  );
  if (!m) continue;
  const [, variant, prefix, hue, shade, alpha] = m;
  const d = declFor(prefix, hue, shade, alpha, variant);
  if (!d) continue;
  const cls = `.${esc(tok)}`;
  let selector;
  if (prefix === 'divide') selector = `.dark ${cls} > :not(:last-child)`;
  else if (variant === 'hover:') selector = `.dark ${cls}:hover`;
  else if (variant === 'disabled:') selector = `.dark ${cls}:disabled`;
  else if (variant === 'focus:') selector = `.dark ${cls}:focus`;
  else if (variant === 'group-hover:') selector = `.dark .group:hover ${cls}`;
  else selector = `.dark ${cls}`;
  rules.add(`${selector} { ${d[0]}: ${d[1]}; }`);
}

const staticRules = `
/* Fondos de app con valor arbitrario */
.dark .bg-\\[\\#F8FAFC\\] { background-color: var(--bg-app); }
.dark .border-l-slate-900 { border-left-color: var(--text-primary); }

/* "Tinta" oscura (bg-slate-900): botones/tabs primarios -> acento; paneles -> neutro elevado */
.dark button.bg-slate-900,
.dark a.bg-slate-900 { background-color: var(--accent); color: var(--accent-contrast); border-color: var(--accent); }
.dark button.bg-slate-900:hover,
.dark a.bg-slate-900:hover { background-color: var(--accent-hover); }
.dark a.bg-slate-900 .text-blue-400 { color: var(--accent-contrast); }
.dark div.bg-slate-900,
.dark span.bg-slate-900 { background-color: var(--bg-inverse); }
.dark .text-slate-900.bg-slate-900 { color: inherit; }

/* Select options, placeholders y checkboxes en modo oscuro */
.dark select option { background-color: var(--bg-surface); color: var(--text-primary); }
.dark input::placeholder,
.dark textarea::placeholder { color: var(--text-faint); opacity: 1; }
`;

const out = `/* ARCHIVO GENERADO por scripts/generate-dark-theme.mjs — no editar a mano.
   Overrides de modo oscuro (clase .dark en <html>) para utilidades Tailwind v4.
   Envuelto en @media screen: la impresión/PDF siempre sale clara. */
@media screen {
${staticRules}
${[...rules].sort().join('\n')}
}
`;

fs.writeFileSync(path.resolve(srcDir, 'theme-dark.css'), out);
console.log(`theme-dark.css generado: ${rules.size} reglas a partir de ${tokens.size} utilidades.`);
