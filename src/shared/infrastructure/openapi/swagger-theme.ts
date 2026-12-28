export const swaggerTheme = `
:root {
  --sp-ink: #17233b;
  --sp-muted: #53647c;
  --sp-accent: #6246d9;
  --sp-border: #dfe5ef;
  --sp-surface: #ffffff;
  --sp-bg: #f4f6fb;
}
html, body { margin: 0; background: var(--sp-bg); }
body, .swagger-ui, .swagger-ui input, .swagger-ui select, .swagger-ui textarea,
.swagger-ui button { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
.swagger-ui { color: var(--sp-ink); }
.swagger-ui .wrapper { max-width: 1320px; padding: 0 32px; }
.swagger-ui .topbar { background: #17213b; padding: 16px 0; border-bottom: 3px solid #8069ef; }
.swagger-ui .topbar .topbar-wrapper { max-width: 1256px; margin: auto; padding: 0 32px; }
.swagger-ui .topbar .download-url-wrapper { display: none; }
.swagger-ui .topbar a { display: flex; align-items: center; gap: 12px; text-decoration: none; }
.swagger-ui .topbar a svg { display: none; }
.swagger-ui .topbar a::before {
  content: "S"; display: grid; place-items: center; width: 38px; height: 38px;
  border-radius: 12px; background: linear-gradient(135deg, #a38cff, #6246d9);
  color: white; font-size: 23px; font-weight: 800;
}
.swagger-ui .topbar a span { font-size: 0; color: white; }
.swagger-ui .topbar a span::after {
  content: "SURPREENDA / Developer Portal"; font-size: 16px;
  font-weight: 700; letter-spacing: .025em;
}
.swagger-ui .information-container { background: linear-gradient(120deg, #e8e5ff, #f4f6fb 75%); border-bottom: 1px solid var(--sp-border); }
.swagger-ui .info { margin: 0; padding: 42px 0 28px; }
.swagger-ui .info::before {
  content: "DOCUMENTAÇÃO DA API"; color: #5035b7; font-weight: 800;
  font-size: 11px; letter-spacing: .18em; display: block; margin-bottom: 12px;
}
.swagger-ui .info .title { color: var(--sp-ink); font-size: clamp(32px, 4vw, 52px); font-weight: 800; letter-spacing: -.045em; }
.swagger-ui .info .title small { top: -5px; background: #ddd5ff; border-radius: 20px; padding: 3px 8px; }
.swagger-ui .info .title small pre { color: #48349c; font-size: 12px; }
.swagger-ui .info .title .version { background: #e0d9ff; }
.swagger-ui .info .title .version pre { color: #48349c; }
.swagger-ui .info .description, .swagger-ui .info p, .swagger-ui .info li,
.swagger-ui .info a, .swagger-ui .info .base-url { color: var(--sp-muted); }
.swagger-ui .info .description p { font-size: 15px; line-height: 1.65; max-width: 760px; }
.swagger-ui .scheme-container {
  background: var(--sp-surface); border-bottom: 1px solid var(--sp-border);
  box-shadow: none; margin: 0 0 22px; padding: 16px 0;
}
.swagger-ui .btn { border-radius: 9px; box-shadow: none; font-weight: 650; }
.swagger-ui .btn.authorize { color: var(--sp-accent); border-color: var(--sp-accent); }
.swagger-ui .btn.authorize svg { fill: var(--sp-accent); }
.swagger-ui .btn.execute { background: var(--sp-accent); border-color: var(--sp-accent); }
.swagger-ui input, .swagger-ui select, .swagger-ui textarea {
  border: 1px solid #cbd5e3; border-radius: 8px; background-color: white; color: var(--sp-ink);
}
.swagger-ui :focus-visible { outline: 3px solid #8069ef; outline-offset: 2px; }
.swagger-ui .opblock-tag {
  color: var(--sp-ink); font-size: 22px; font-weight: 750; letter-spacing: -.025em;
  border-bottom: 1px solid var(--sp-border); padding: 20px 12px;
}
.swagger-ui .opblock-tag:hover { background: #e9eaf7; }
.swagger-ui .opblock-tag small { color: var(--sp-muted); font-size: 13px; font-weight: 450; letter-spacing: 0; }
.swagger-ui .opblock {
  border-radius: 12px; box-shadow: 0 2px 5px rgba(23, 35, 59, .045);
  margin: 0 0 10px; overflow: hidden;
}
.swagger-ui .opblock .opblock-summary { padding: 9px 12px; border-bottom-color: var(--sp-border); }
.swagger-ui .opblock .opblock-summary-method {
  border-radius: 7px; min-width: 68px; padding: 7px 10px; font-size: 12px;
  letter-spacing: .05em; text-shadow: none; font-weight: 800;
}
.swagger-ui .opblock .opblock-summary-path {
  color: var(--sp-ink); font-family: "SFMono-Regular", Consolas, monospace;
  font-size: 14px; font-weight: 650; overflow-wrap: anywhere;
}
.swagger-ui .opblock .opblock-summary-description { color: var(--sp-muted); font-size: 13px; }
.swagger-ui .opblock.opblock-get { background: #edf6ff; border-color: #b6d6f7; }
.swagger-ui .opblock.opblock-get .opblock-summary-method { background: #1769aa; }
.swagger-ui .opblock.opblock-post { background: #e9f8f1; border-color: #a9dfc5; }
.swagger-ui .opblock.opblock-post .opblock-summary-method { background: #13774c; }
.swagger-ui .opblock.opblock-put { background: #fff5e8; border-color: #f0ce97; }
.swagger-ui .opblock.opblock-put .opblock-summary-method { background: #9b5700; }
.swagger-ui .opblock.opblock-patch { background: #f1edff; border-color: #cdc0f9; }
.swagger-ui .opblock.opblock-patch .opblock-summary-method { background: #6544c2; }
.swagger-ui .opblock.opblock-delete { background: #fff0f0; border-color: #f1baba; }
.swagger-ui .opblock.opblock-delete .opblock-summary-method { background: #b6313b; }
.swagger-ui .opblock .opblock-section-header {
  background: rgba(255,255,255,.8); box-shadow: none; border-bottom: 1px solid var(--sp-border);
}
.swagger-ui .opblock-body { background: rgba(255,255,255,.7); }
.swagger-ui .opblock-body pre, .swagger-ui .microlight {
  background: #18243a !important; color: #eef2ff !important; border-radius: 10px;
}
.swagger-ui .model-box, .swagger-ui section.models { border-radius: 12px; border-color: var(--sp-border); background: white; }
.swagger-ui section.models { margin: 28px 0 40px; }
.swagger-ui .model-title, .swagger-ui .model, .swagger-ui .parameter__name { color: var(--sp-ink); }
.swagger-ui .filter-container { margin: 12px 0 20px; }
.swagger-ui .filter-container .filter { width: 100%; max-width: 480px; padding: 11px 14px; }
@media (max-width: 700px) {
  .swagger-ui .wrapper, .swagger-ui .topbar .topbar-wrapper { padding-left: 14px; padding-right: 14px; }
  .swagger-ui .info { padding: 26px 0 18px; }
  .swagger-ui .opblock .opblock-summary { flex-wrap: wrap; gap: 5px; }
  .swagger-ui .opblock .opblock-summary-path { font-size: 12px; }
  .swagger-ui .opblock-tag { flex-wrap: wrap; font-size: 19px; }
}
@media (prefers-reduced-motion: reduce) {
  .swagger-ui *, .swagger-ui *::before, .swagger-ui *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
`;

export const swaggerIcon = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#6246d9"/><text x="20" y="29" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-weight="bold" font-size="27">S</text></svg>',
);
