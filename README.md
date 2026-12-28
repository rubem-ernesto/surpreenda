# SURPREENDA

API de marketplace de dropshipping para várias categorias, construída com NestJS, Prisma e PostgreSQL. Cada produto pertence a uma única loja. Uma loja pode ser cadastrada pelo administrador sem conta de proprietário ou criada voluntariamente por um cliente autenticado.

## Funcionamento

- O administrador cria lojas ativas em `POST /api/v1/admin/stores`. O campo opcional `ownerUserId` associa uma conta existente.
- Um cliente cria sua loja em `POST /api/v1/me/stores`. A loja nasce inativa e o administrador pode ativá-la com `PATCH /api/v1/admin/stores/:id`, enviando `{"isActive":true}`.
- O cadastro não cria contratos nem exige vínculo com uma conta para lojas administradas pela plataforma. O administrador pode associar ou remover o proprietário usando `ownerUserId` no PATCH da loja.
- O cadastro administrativo de produto em `POST /api/v1/admin/products` exige `storeId` e `categoryId`. O proprietário pode cadastrar produtos em `POST /api/v1/me/stores/:id/products`.
- Lojas inativas e seus produtos não aparecem no catálogo público. Produtos disponíveis e vendáveis podem ser comprados diretamente.
- Categorias são geridas em `/api/v1/admin/categories`. Consulte `GET /api/v1/products` com filtros `storeId`, `categoryId`, `search`, `minPrice`, `maxPrice` e `sortBy`.
- Use `GET /api/v1/stores` e `GET /api/v1/stores/:id` para consultar lojas públicas.

### Exemplo de cadastro administrativo

Crie uma loja com `POST /api/v1/admin/stores`.

```json
{"name":"Casa e Tecnologia","contact":"contacto@exemplo.ao"}
```

Use o ID retornado em `POST /api/v1/admin/products`.

```json
{
  "storeId":"UUID_DA_LOJA",
  "categoryId":"UUID_DA_CATEGORIA",
  "name":"Candeeiro de mesa",
  "description":"Candeeiro LED para mesa de trabalho",
  "priceAmount":150000,
  "priceCurrency":"AOA"
}
```

Valores monetários são inteiros em unidades menores da moeda. O exemplo representa 1.500,00 AOA.

## Compra e expedição

1. O cliente adiciona o produto com `POST /api/v1/cart/items/product`, enviando `productId` e `quantity`.
2. Cria um destinatário em `/api/v1/recipients` e faz o pedido em `POST /api/v1/orders` com `recipientId`.
3. O administrador confirma o pagamento pelo fluxo existente de pedidos.
4. Configure os dados de fornecimento de cada produto em `POST /api/v1/admin/stores/:id/products/:productId/offer`. Uma loja com proprietário também pode usar `PUT /api/v1/me/stores/:id/products/:productId/offer`.

```json
{
  "supplierSku":"LED-001",
  "costAmount":90000,
  "currency":"AOA",
  "handlingDays":2,
  "shippingMinDays":5,
  "shippingMaxDays":12
}
```

5. Com o pagamento confirmado e os dados de fornecimento configurados, use `POST /api/v1/admin/orders/:id/fulfillments/prepare`. A preparação cria registros por componente do pedido, com custo e SKU registrados naquele momento.
6. A operação registra a comunicação e a expedição em `PATCH /api/v1/admin/fulfillments/:id`. Proprietários podem consultar `GET /api/v1/me/stores/:id/fulfillments` e atualizar em `PATCH /api/v1/me/stores/:id/fulfillments/:fulfillmentId`.
7. O cliente consulta `GET /api/v1/orders/:id/tracking`. O prazo estimado de um produto está em `GET /api/v1/stores/:id/products/:productId/shipping`.

Estados de expedição seguem `PENDING`, `SUBMITTED`, `SHIPPED` e `DELIVERED`, com cancelamento permitido antes do envio. O PATCH aceita `supplierOrderRef`, `trackingCode` e `trackingUrl`. O administrador pode listar expedições em `GET /api/v1/admin/fulfillments`.

A preparação e a comunicação com a loja são manuais. A API ainda não envia pedidos automaticamente a fornecedores externos nem processa pagamentos por um gateway. Configure os dados de fornecimento antes de operar vendas.

## Uploads de mídia

O backend expõe um módulo agnóstico ao fornecedor para autorizar uploads, consultar uploads de um produto, consultar estado, receber webhooks assinados e remover ficheiros com validação de integridade. Veja os contratos completos (DTOs, respostas, códigos HTTP, erros, regras de autenticação/autorização e exemplos `curl`) em [docs/media-uploads-api.md](docs/media-uploads-api.md).

## Dados existentes

A migração associa produtos existentes a uma loja inicial chamada **Loja inicial**. O administrador pode transferir produtos sem histórico de pedidos em `PATCH /api/v1/admin/products/:productId/store` com `{"storeId":"UUID_DA_LOJA"}`. A transferência remove os dados de fornecimento anteriores. Produtos com histórico de pedidos mantêm a loja original.

Os endpoints antigos de presentes e cartas permanecem disponíveis para compatibilidade. A limitação diária de pedidos continua aplicada ao fluxo legado de presentes. Compras diretas de produtos não usam esse limite. A consulta antiga de disponibilidade de datas refere-se ao fluxo legado.

## Executar

Requer Node.js 20+, pnpm e PostgreSQL.

```bash
cp .env.example .env
pnpm install
pnpm prisma:generate
pnpm prisma:migrate:deploy
pnpm start:dev
```

Configure as variáveis de ambiente antes de iniciar. A API fica em `http://localhost:3000/api/v1`, a documentação interativa **Scalar** em `http://localhost:3000/api/docs` (com exemplos em várias linguagens) e o Swagger clássico em `http://localhost:3000/api/swagger` (schema em `/api/openapi.json`) fora de produção. Para criar o primeiro administrador, use `pnpm seed:admin` ou `POST /api/v1/admins/setup`.

```bash
pnpm build
pnpm test --runInBand
pnpm test:e2e
```

Os testes de ponta a ponta requerem um banco PostgreSQL com as migrações aplicadas.
