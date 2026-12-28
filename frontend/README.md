# SURPREENDA — Frontends

Cada área do marketplace é uma aplicação **Next.js (App Router) + TypeScript + Tailwind CSS** independente, pensada para deploy em subdomínios separados:

| Aplicação | Pasta | Subdomínio (prod) | Porta local |
|---|---|---|---|
| **Loja / Clientes** | `frontend/storefront` | `www.xyz.ao` | `http://localhost:3001` |
| **Portal de Lojas (Vendedores)** | `frontend/stores` | `lojas.xyz.ao` | `http://localhost:3002` |
| **Painel Administrativo** | `frontend/admin` | `staff.xyz.ao` | `http://localhost:3003` |

## Executar com Docker Compose (recomendado)

Na raiz do repositório:

```bash
docker compose up --build -d
```

Serviços iniciados:
- **PostgreSQL**: `localhost:5432`
- **API NestJS**: `http://localhost:3000/api/v1` (docs: `http://localhost:3000/api/docs`)
- **Loja / Clientes (`storefront`)**: `http://localhost:3001`
- **Portal de Lojas (`stores`)**: `http://localhost:3002`

## Executar localmente (sem Docker)

Certifique-se de que a API backend está em execução (`http://localhost:3000/api/v1`) e que `CORS_ORIGINS` no `.env` inclui:

```env
CORS_ORIGINS=http://localhost:3001,http://localhost:3002,http://localhost:5173
```

### Loja / Clientes (`storefront`)

```bash
cd frontend/storefront
pnpm install
pnpm dev
```

### Portal de Lojas (`stores`)

```bash
cd frontend/stores
pnpm install
pnpm dev
```

## Variáveis de ambiente

- **`storefront/.env.local`**: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STORES_APP_URL`
- **`stores/.env.local`**: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STOREFRONT_URL`

## Direção visual

- Paleta **verde floresta/musgo & branco/off-white** com acentos escuros (`#111612`).
- Bordas **moderadamente arredondadas** (cards `18px`, molduras de foto `14px`, inputs `12px`, chips e dock móvel em pill).
- **Fotos com fundo original preservado**: todas as imagens usam molduras arredondadas com `object-cover` sem recorte de fundo.
