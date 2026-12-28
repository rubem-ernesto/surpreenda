# Contratos HTTP — Módulo de Uploads de Mídia

Este documento define os contratos HTTP estáveis do módulo backend de uploads (`src/modules/media`).
O contrato é **agnóstico ao fornecedor de armazenamento**: o frontend nunca precisa conhecer detalhes internos como credenciais, chaves de objeto, bucket ou formato nativo de webhook do fornecedor.

- **Base URL:** `/api/v1`
- **OpenAPI / Scalar:** `/api/docs` (tag **Uploads de mídia**)
- **Swagger UI:** `/api/swagger`
- **Schema OpenAPI JSON:** `/api/openapi.json`

---

## 1. Fluxo completo

```mermaid
sequenceDiagram
  participant FE as Frontend / Cliente HTTP
  participant API as SURPREENDA API
  participant ST as Fornecedor de Armazenamento

  FE->>API: POST /api/v1/uploads/authorize (Bearer JWT)
  API-->>FE: 201 { id, status: "PENDING", upload: { method, url, fileFieldName, fields } }
  FE->>ST: POST/PUT upload.url (FormData com upload.fields + file em upload.fileFieldName)
  ST-->>API: POST /api/v1/uploads/webhooks/provider (assinado)
  API-->>ST: 200 { received: true, processed: true, uploadId, status: "READY" }
  FE->>API: GET /api/v1/uploads/:id (polling até READY/FAILED)
  API-->>FE: 200 { id, status: "READY", asset: { url, width, height, format } }
  FE->>API: GET /api/v1/products/:productId/uploads
  API-->>FE: 200 { items: [...], total, page, limit, totalPages }
```

Quando um upload com `purpose = "PRODUCT_IMAGE"` transita para `READY`, a API sincroniza automaticamente a imagem na tabela `product_images`, ficando imediatamente visível em `GET /api/v1/products/:id`.

---

## 2. Regras globais

### Autenticação e papéis

| Ator | Autenticação | Permissões |
|---|---|---|
| `ADMIN` | `Authorization: Bearer <accessToken>` | Pode autorizar `PRODUCT_IMAGE` e `READY_GIFT_COVER`, consultar e remover qualquer upload. |
| `USER` (proprietário da loja) | `Authorization: Bearer <accessToken>` | Pode autorizar `PRODUCT_IMAGE`, consultar e remover apenas uploads de produtos pertencentes a uma loja cujo `ownerUserId` seja o seu `sub`. |
| `USER` (outro utilizador) | `Authorization: Bearer <accessToken>` | Sem permissão (`403 MEDIA_FORBIDDEN`). |
| Fornecedor de armazenamento | Assinatura criptográfica (`x-cld-signature` + `x-cld-timestamp`) | Apenas no endpoint de webhook (`POST /api/v1/uploads/webhooks/provider`). |

> A autorização de proprietário é sempre verificada contra a loja **atual** do produto, garantindo segurança mesmo após transferência administrativa de produto (`PATCH /api/v1/admin/products/:productId/store`).

### Formato padrão de erros

Todas as respostas de erro seguem o envelope do `GlobalExceptionFilter`:

```json
{
  "statusCode": 403,
  "error": "MEDIA_FORBIDDEN",
  "message": "You do not have permission to manage media for this product.",
  "path": "/api/v1/uploads/authorize",
  "timestamp": "2026-12-27T20:10:00.000Z"
}
```

### Enums e limites padrão

- **`MediaUploadPurpose`**: `PRODUCT_IMAGE` | `READY_GIFT_COVER`
- **`MediaUploadStatus`**: `PENDING` | `READY` | `FAILED` | `DELETED`
- **`contentType` permitidos**: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif`
- **Extensões permitidas em `fileName`**: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif` (devem corresponder ao `contentType`; `.svg` é propositadamente bloqueado por segurança contra XSS)
- **Formatos aceites na confirmação do webhook**: `jpg`, `jpeg`, `png`, `webp`, `gif`, `avif` (obrigatório; `resource_type`, quando enviado, deve ser `image`)
- **Tamanho máximo padrão (`MEDIA_UPLOAD_MAX_BYTES`)**: `10485760` bytes (10 MB)
- **TTL padrão da autorização (`MEDIA_UPLOAD_TTL_SECONDS`)**: `900` segundos (15 min)
- **Janela anti-replay do webhook (`MEDIA_WEBHOOK_TOLERANCE_SECONDS`)**: `300` segundos (5 min)

---

## 3. Endpoints

### 3.1 Solicitar autorização de upload

**`POST /api/v1/uploads/authorize`**

- **Autenticação:** `Bearer` JWT obrigatório.
- **Autorização:** `ADMIN` (qualquer finalidade) ou `USER` (apenas `PRODUCT_IMAGE` em produto da própria loja).

#### DTO de entrada (`AuthorizeMediaUploadDto`)

| Campo | Tipo | Obrigatório | Regras |
|---|---|---|---|
| `purpose` | `'PRODUCT_IMAGE' \| 'READY_GIFT_COVER'` | Sim | `USER` só pode usar `PRODUCT_IMAGE`. |
| `productId` | `string (uuid)` | Condicional | Obrigatório para `PRODUCT_IMAGE`; proibido para `READY_GIFT_COVER`. |
| `fileName` | `string` | Sim | 1..255 caracteres. Sanitizado pelo servidor. |
| `contentType` | `string` | Sim | Um dos MIME types de imagem permitidos. |
| `sizeBytes` | `integer` | Sim | `>= 1` e `<= MEDIA_UPLOAD_MAX_BYTES`. |
| `altText` | `string` | Não | Máx. 200 caracteres. |
| `sortOrder` | `integer` | Não | `>= 0` (padrão `0`). |

Exemplo de requisição:

```json
{
  "purpose": "PRODUCT_IMAGE",
  "productId": "7d1a5f42-3a6e-4c4b-9e6a-0f1b2c3d4e5f",
  "fileName": "candeeiro-frontal.jpg",
  "contentType": "image/jpeg",
  "sizeBytes": 245760,
  "altText": "Candeeiro LED de mesa ligado",
  "sortOrder": 0
}
```

#### Resposta (`201 Created`) — `AuthorizeMediaUploadResponseDto`

```json
{
  "id": "b1f2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "productId": "7d1a5f42-3a6e-4c4b-9e6a-0f1b2c3d4e5f",
  "storeId": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "purpose": "PRODUCT_IMAGE",
  "status": "PENDING",
  "fileName": "candeeiro-frontal.jpg",
  "contentType": "image/jpeg",
  "sizeBytes": 245760,
  "actualSizeBytes": null,
  "altText": "Candeeiro LED de mesa ligado",
  "sortOrder": 0,
  "asset": null,
  "failureReason": null,
  "expiresAt": "2026-12-27T20:25:00.000Z",
  "isExpired": false,
  "completedAt": null,
  "deletedAt": null,
  "createdAt": "2026-12-27T20:10:00.000Z",
  "updatedAt": "2026-12-27T20:10:00.000Z",
  "upload": {
    "method": "POST",
    "url": "https://storage-provider.example/upload",
    "fileFieldName": "file",
    "fields": {
      "api_key": "...",
      "folder": "...",
      "overwrite": "false",
      "public_id": "...",
      "timestamp": "...",
      "signature": "..."
    }
  }
}
```

> **Nota para o frontend:** trate `upload.fields` como um mapa opaco chave-valor. Envie o ficheiro para `upload.url` usando `upload.method`, anexando todos os pares de `upload.fields` e o binário no campo `upload.fileFieldName`.

#### Códigos HTTP e possíveis erros

| HTTP | Código `error` | Quando ocorre |
|---|---|---|
| `201` | — | Autorização criada e persistida como `PENDING`. |
| `400` | `Bad Request` / `MEDIA_PRODUCT_REQUIRED` / `MEDIA_PRODUCT_NOT_ALLOWED` / `MEDIA_FILE_TOO_LARGE` / `INVALID_MEDIA_CONTENT_TYPE` / `INVALID_MEDIA_FILE_EXTENSION` / `MEDIA_EXTENSION_CONTENT_TYPE_MISMATCH` / `INVALID_MEDIA_FILE_NAME` | Validação de DTO ou regra de domínio falhou. |
| `401` | `UNAUTHORIZED` | Token ausente, inválido ou sessão revogada/expirada. |
| `403` | `MEDIA_FORBIDDEN` | `USER` tentou `READY_GIFT_COVER` ou produto de outra loja. |
| `404` | `ENTITY_NOT_FOUND` | `productId` não existe. |
| `503` | `MEDIA_STORAGE_NOT_CONFIGURED` | Credenciais do fornecedor de armazenamento ausentes no servidor. |

---

### 3.2 Consultar uploads associados a um produto

**`GET /api/v1/products/:productId/uploads`**

- **Autenticação:** `Bearer` JWT obrigatório.
- **Autorização:** `ADMIN` ou `USER` proprietário da loja do produto.

#### Parâmetros

- **Path:** `productId` (`uuid`, obrigatório)
- **Query (`ProductMediaUploadsQueryDto`):**

| Parâmetro | Tipo | Obrigatório | Padrão | Descrição |
|---|---|---|---|---|
| `page` | `integer` | Não | `1` | Página (`>= 1`). |
| `limit` | `integer` | Não | `20` | Itens por página (`1..100`). |
| `status` | `MediaUploadStatus` | Não | — | Filtra por `PENDING`, `READY`, `FAILED` ou `DELETED`. |
| `includeDeleted` | `boolean` | Não | `false` | Inclui registos `DELETED` (ativado automaticamente se `status=DELETED`). |

#### Resposta (`200 OK`) — `PaginatedMediaUploadsResponseDto`

```json
{
  "items": [
    {
      "id": "b1f2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      "productId": "7d1a5f42-3a6e-4c4b-9e6a-0f1b2c3d4e5f",
      "storeId": "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      "purpose": "PRODUCT_IMAGE",
      "status": "READY",
      "fileName": "candeeiro-frontal.jpg",
      "contentType": "image/jpeg",
      "sizeBytes": 245760,
      "actualSizeBytes": 241012,
      "altText": "Candeeiro LED de mesa ligado",
      "sortOrder": 0,
      "asset": {
        "url": "https://cdn.example/candeeiro-frontal.jpg",
        "width": 1200,
        "height": 800,
        "format": "jpg"
      },
      "failureReason": null,
      "expiresAt": "2026-12-27T20:25:00.000Z",
      "isExpired": false,
      "completedAt": "2026-12-27T20:11:12.000Z",
      "deletedAt": null,
      "createdAt": "2026-12-27T20:10:00.000Z",
      "updatedAt": "2026-12-27T20:11:12.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20,
  "totalPages": 1
}
```

#### Códigos HTTP e possíveis erros

| HTTP | Código `error` | Quando ocorre |
|---|---|---|
| `200` | — | Lista paginada devolvida com sucesso. |
| `400` | `Bad Request` | `productId` não é UUID válido ou query param inválido. |
| `401` | `UNAUTHORIZED` | Token ausente, inválido ou sessão revogada. |
| `403` | `MEDIA_FORBIDDEN` | `USER` não é proprietário da loja do produto. |
| `404` | `ENTITY_NOT_FOUND` | Produto não encontrado. |

---

### 3.3 Consultar estado de um upload

**`GET /api/v1/uploads/:id`**

- **Autenticação:** `Bearer` JWT obrigatório.
- **Autorização:** `ADMIN` ou `USER` proprietário da loja do produto associado ao upload.

#### Parâmetros

- **Path:** `id` (`uuid`, obrigatório)

#### Resposta (`200 OK`) — `MediaUploadResponseDto`

Mesma estrutura de cada item retornado em `GET /api/v1/products/:productId/uploads`.
O campo `isExpired` é calculado dinamicamente (`status === 'PENDING' && expiresAt <= now`).

#### Códigos HTTP e possíveis erros

| HTTP | Código `error` | Quando ocorre |
|---|---|---|
| `200` | — | Estado atual do upload devolvido. |
| `400` | `Bad Request` | `id` não é UUID válido. |
| `401` | `UNAUTHORIZED` | Token ausente, inválido ou sessão revogada. |
| `403` | `MEDIA_FORBIDDEN` | `USER` sem permissão para este upload. |
| `404` | `ENTITY_NOT_FOUND` | Upload não encontrado. |

---

### 3.4 Receber notificações do fornecedor (Webhook)

**`POST /api/v1/uploads/webhooks/provider`**

- **Autenticação:** Assinatura criptográfica do fornecedor (sem Bearer JWT).
- **Rate limit:** `120` requisições / `60` segundos por IP.

#### Headers obrigatórios (adapter Cloudinary atual)

| Header | Obrigatório | Descrição |
|---|---|---|
| `Content-Type` | Sim | `application/json` |
| `X-Cld-Timestamp` | Sim | Unix timestamp em segundos. Validado contra `MEDIA_WEBHOOK_TOLERANCE_SECONDS`. |
| `X-Cld-Signature` | Sim | Hexadecimal lowercase de `SHA-1(rawBody + timestamp + apiSecret)` (40 chars) ou `SHA-256` (64 chars). |

> O servidor usa `rawBody: true` no NestJS e compara assinaturas com `crypto.timingSafeEqual`.

#### Eventos suportados (normalizados internamente)

1. **Upload concluído (`notification_type: "upload"`):** valida URL HTTPS, tamanho máximo e formato permitido. Se válido, transita para `READY` e sincroniza `ProductImage` (quando `productId` está presente). Se inválido, transita para `FAILED` e tenta remover o ficheiro rejeitado no fornecedor.
2. **Falha de upload (`notification_type: "upload_failed"` ou presença de `error`):** transita `PENDING` → `FAILED` com `failureReason`.
3. **Remoção externa (`notification_type: "delete"`):** para cada `public_id` em `resources`, transita para `DELETED` e remove o vínculo em `product_images`.
4. **Eventos repetidos ou fora de ordem:** processados de forma **idempotente** (`processed: false`, HTTP `200`) para evitar loops de retry.

Exemplo de payload de conclusão (simulação):

```json
{
  "notification_type": "upload",
  "public_id": "<storage_key_do_upload>",
  "secure_url": "https://res.cloudinary.com/demo/image/upload/v1/item.jpg",
  "bytes": 241000,
  "width": 1200,
  "height": 800,
  "format": "jpg"
}
```

#### Resposta (`200 OK`) — `ProcessMediaWebhookResponseDto`

```json
{
  "received": true,
  "processed": true,
  "uploadId": "b1f2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "status": "READY"
}
```

Quando o evento é duplicado, desconhecido ou não aplicável ao estado atual:

```json
{
  "received": true,
  "processed": false,
  "uploadId": "b1f2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "status": "READY",
  "reason": "EVENT_IGNORED_FOR_CURRENT_STATUS"
}
```

#### Códigos HTTP e possíveis erros

| HTTP | Código `error` | Quando ocorre |
|---|---|---|
| `200` | — | Notificação autenticada e tratada (ou ignorada de forma idempotente). |
| `400` | `INVALID_WEBHOOK_PAYLOAD` | Corpo JSON inválido ou não-objeto. |
| `401` | `MISSING_WEBHOOK_SIGNATURE` / `INVALID_WEBHOOK_TIMESTAMP` / `STALE_WEBHOOK_TIMESTAMP` / `INVALID_WEBHOOK_SIGNATURE` | Falha na verificação criptográfica ou anti-replay. |
| `429` | `TOO_MANY_REQUESTS` | Rate limit excedido. |
| `503` | `MEDIA_STORAGE_NOT_CONFIGURED` | Segredo do fornecedor não configurado. |

---

### 3.5 Remover ficheiro

**`DELETE /api/v1/uploads/:id`**

- **Autenticação:** `Bearer` JWT obrigatório.
- **Autorização:** `ADMIN` ou `USER` proprietário da loja do produto associado ao upload.

#### Regras de integridade das relações

1. Não permite remover um upload já marcado como `DELETED` (`409 MEDIA_ALREADY_DELETED`).
2. Bloqueia remoção caso o ficheiro esteja referenciado como `coverImagePublicId` ou `coverImageUrl` por qualquer `ReadyGift` não arquivado (`status != ARCHIVED`) (`409 MEDIA_IN_USE_BY_READY_GIFT`).
3. Remove o ativo no fornecedor de armazenamento. Se o fornecedor falhar por erro transitório, o estado na base de dados **não** é alterado (`502 MEDIA_STORAGE_DELETE_FAILED`), permitindo retry seguro.
4. Dentro de transação, marca `MediaUpload` como `DELETED` (preenchendo `deletedAt`) e remove o registo correspondente em `product_images` (se existir).

#### Resposta (`200 OK`) — `DeleteMediaUploadResponseDto`

```json
{
  "id": "b1f2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "status": "DELETED",
  "deletedAt": "2026-12-27T20:15:00.000Z"
}
```

#### Códigos HTTP e possíveis erros

| HTTP | Código `error` | Quando ocorre |
|---|---|---|
| `200` | — | Ficheiro removido no fornecedor, vínculo removido e registo marcado como `DELETED`. |
| `400` | `Bad Request` | `id` não é UUID válido. |
| `401` | `UNAUTHORIZED` | Token ausente, inválido ou sessão revogada. |
| `403` | `MEDIA_FORBIDDEN` | `USER` sem permissão para remover este upload. |
| `404` | `ENTITY_NOT_FOUND` | Upload não encontrado. |
| `409` | `MEDIA_ALREADY_DELETED` | Upload já foi removido anteriormente. |
| `409` | `MEDIA_IN_USE_BY_READY_GIFT` | Upload está em uso como capa de um `ReadyGift` não arquivado. |
| `502` | `MEDIA_STORAGE_DELETE_FAILED` | Erro ao comunicar com o fornecedor de armazenamento. |
| `503` | `MEDIA_STORAGE_NOT_CONFIGURED` | Credenciais do fornecedor não configuradas. |

---

## 4. Testar o fluxo completo sem frontend (HTTP / CLI)

### 4.1 Testes automatizados

```bash
# Testes unitários (domínio, casos de uso, adapter Cloudinary)
pnpm test --runInBand

# Testes ponta a ponta (API HTTP + PostgreSQL + webhooks assinados)
pnpm test:e2e
```

### 4.2 Simulação manual com `curl`

```bash
API="http://localhost:3000/api/v1"
TOKEN="SEU_ACCESS_TOKEN"
PRODUCT_ID="UUID_DO_PRODUTO"

# 1. Solicitar autorização de upload
AUTH=$(curl -sS -X POST "$API/uploads/authorize" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"purpose\": \"PRODUCT_IMAGE\",
    \"productId\": \"$PRODUCT_ID\",
    \"fileName\": \"foto.jpg\",
    \"contentType\": \"image/jpeg\",
    \"sizeBytes\": 245760,
    \"altText\": \"Foto principal\"
  }")
echo "$AUTH"

UPLOAD_ID=$(echo "$AUTH" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(d.id)")

# 2. Consultar uploads do produto
curl -sS "$API/products/$PRODUCT_ID/uploads" \
  -H "Authorization: Bearer $TOKEN"

# 3. Consultar estado do upload
curl -sS "$API/uploads/$UPLOAD_ID" \
  -H "Authorization: Bearer $TOKEN"

# 4. Simular webhook assinado do fornecedor
STORAGE_KEY="surpreenda/products/$PRODUCT_ID/$UPLOAD_ID"
TS=$(date +%s)
BODY="{\"notification_type\":\"upload\",\"public_id\":\"$STORAGE_KEY\",\"secure_url\":\"https://res.cloudinary.com/demo/image/upload/v1/$UPLOAD_ID.jpg\",\"bytes\":241000,\"width\":1200,\"height\":800,\"format\":\"jpg\"}"
SIG=$(node -e "const c=require('crypto');console.log(c.createHash('sha1').update(process.argv[1]+process.argv[2]+process.argv[3]).digest('hex'))" "$BODY" "$TS" "$CLOUDINARY_API_SECRET")

curl -sS -X POST "$API/uploads/webhooks/provider" \
  -H "Content-Type: application/json" \
  -H "X-Cld-Timestamp: $TS" \
  -H "X-Cld-Signature: $SIG" \
  --data-raw "$BODY"

# 5. Remover ficheiro
curl -sS -X DELETE "$API/uploads/$UPLOAD_ID" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 5. Variáveis de ambiente

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `CLOUDINARY_CLOUD_NAME` | Para uploads reais | — | Nome da cloud Cloudinary. |
| `CLOUDINARY_API_KEY` | Para uploads reais | — | API Key Cloudinary. |
| `CLOUDINARY_API_SECRET` | Para uploads/webhooks reais | — | API Secret usada para assinar uploads e validar webhooks. |
| `MEDIA_WEBHOOK_URL` | Não | — | URL pública HTTPS enviada ao fornecedor como destino de webhook. |
| `MEDIA_UPLOAD_MAX_BYTES` | Não | `10485760` | Limite máximo de tamanho por ficheiro (bytes). |
| `MEDIA_UPLOAD_TTL_SECONDS` | Não | `900` | Validade lógica da autorização de upload (segundos). |
| `MEDIA_WEBHOOK_TOLERANCE_SECONDS` | Não | `300` | Janela máxima de diferença de timestamp aceita no webhook (segundos). |

---

## 6. Guia de configuração no Cloudinary

1. **Credenciais (`Settings` → `API Keys`):**
   - Copiar **Cloud Name** → `CLOUDINARY_CLOUD_NAME`.
   - Copiar **API Key** → `CLOUDINARY_API_KEY`.
   - Revelar e copiar **API Secret** → `CLOUDINARY_API_SECRET` (nunca expor no frontend).
2. **Uploads assinados:**
   - Este backend usa **signed uploads** (não precisa criar *unsigned upload preset*).
   - O parâmetro `allowed_formats` (`jpg,jpeg,png,webp,gif,avif`) e `overwrite=false` já são enviados e assinados automaticamente pelo servidor.
3. **Webhooks (`Settings` → `Webhook Notifications`):**
   - Em produção, definir uma URL pública HTTPS: `https://<seu-dominio>/api/v1/uploads/webhooks/provider` (na dashboard **e/ou** em `MEDIA_WEBHOOK_URL`).
   - Confirmar qual **API Key** está selecionada para assinar notificações — o segredo correspondente (`signature_key`) deve ser o mesmo de `CLOUDINARY_API_SECRET`.
   - Em desenvolvimento local, use um túnel HTTPS (ex.: Cloudflare Tunnel / ngrok) para apontar para `http://localhost:3000/api/v1/uploads/webhooks/provider`, ou simule o webhook localmente via `curl`/e2e.
   - Retries do Cloudinary: se não receber `200 OK`, reenvia até 3 vezes (~3, 6 e 9 min). O backend já trata retries de forma idempotente.
4. **Segurança recomendada (`Settings` → `Security`):**
   - Manter **Strict Transformations** ou restrições adicionais conforme necessidade.
   - Opcionalmente restringir o endpoint de webhook aos IPs conhecidos do Cloudinary no proxy/firewall.
   - Manter `resource_type` restrito a imagens e não habilitar entrega de tipos `raw` para uploads do catálogo.
