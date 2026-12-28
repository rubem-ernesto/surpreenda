import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  RawBodyRequest,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import {
  RateLimit,
  RateLimitGuard,
} from '../../../../shared/infrastructure/rate-limit/rate-limit.guard';
import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import {
  ActorTypes,
  CurrentActor,
} from '../../../identity/infrastructure/decorators/auth.decorators';
import { ActorGuard } from '../../../identity/infrastructure/guards/actor.guard';
import { AuthGuard } from '../../../identity/infrastructure/guards/auth.guard';
import { AuthorizeMediaUploadUseCase } from '../../application/use-cases/authorize-media-upload.use-case';
import { DeleteMediaUploadUseCase } from '../../application/use-cases/delete-media-upload.use-case';
import { GetMediaUploadUseCase } from '../../application/use-cases/get-media-upload.use-case';
import { ListProductMediaUploadsUseCase } from '../../application/use-cases/list-product-media-uploads.use-case';
import { ProcessMediaWebhookUseCase } from '../../application/use-cases/process-media-webhook.use-case';
import {
  AuthorizeMediaUploadDto,
  AuthorizeMediaUploadResponseDto,
  DeleteMediaUploadResponseDto,
  MediaUploadResponseDto,
  PaginatedMediaUploadsResponseDto,
  ProcessMediaWebhookResponseDto,
  ProductMediaUploadsQueryDto,
} from '../dto/media-upload.dto';

@ApiTags('Uploads de mídia')
@Controller('uploads')
export class MediaUploadsController {
  constructor(
    private readonly authorizeUploadUseCase: AuthorizeMediaUploadUseCase,
    private readonly getUploadUseCase: GetMediaUploadUseCase,
    private readonly processWebhookUseCase: ProcessMediaWebhookUseCase,
    private readonly deleteUploadUseCase: DeleteMediaUploadUseCase,
  ) {}

  @Post('authorize')
  @ApiBearerAuth()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN', 'USER')
  @ApiOperation({
    summary: 'Solicitar autorização de upload',
    description:
      'Gera instruções HTTP agnósticas de fornecedor para envio direto de uma imagem e regista o upload como PENDING. ADMIN pode usar PRODUCT_IMAGE ou READY_GIFT_COVER. USER pode usar apenas PRODUCT_IMAGE em produtos de lojas que lhe pertencem.',
  })
  @ApiResponse({ status: 201, type: AuthorizeMediaUploadResponseDto })
  @ApiResponse({ status: 400, description: 'DTO inválido, extensão não permitida, incompatibilidade extensão/MIME, tamanho acima do limite ou regra de productId violada.' })
  @ApiResponse({ status: 401, description: 'Token ausente, inválido ou sessão revogada.' })
  @ApiResponse({ status: 403, description: 'Sem permissão para fazer upload para o produto ou finalidade solicitada.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  @ApiResponse({ status: 503, description: 'Fornecedor de armazenamento não configurado.' })
  public authorize(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: AuthorizeMediaUploadDto,
  ) {
    return this.authorizeUploadUseCase.execute({
      actor,
      purpose: dto.purpose,
      productId: dto.productId,
      fileName: dto.fileName,
      contentType: dto.contentType,
      sizeBytes: dto.sizeBytes,
      altText: dto.altText,
      sortOrder: dto.sortOrder,
    });
  }

  @Post('webhooks/provider')
  @HttpCode(HttpStatus.OK)
  @UseGuards(RateLimitGuard)
  @RateLimit(120, 60)
  @ApiOperation({
    summary: 'Receber notificações do fornecedor de armazenamento (webhook)',
    description:
      'Endpoint público autenticado exclusivamente por assinatura criptográfica do fornecedor (headers x-cld-signature e x-cld-timestamp). Atualiza o estado do upload de forma idempotente e sincroniza ProductImage quando o upload é concluído.',
  })
  @ApiHeader({
    name: 'x-cld-signature',
    required: true,
    description: 'Assinatura hexadecimal SHA-1 (40 chars) ou SHA-256 (64 chars) de rawBody + timestamp + apiSecret.',
  })
  @ApiHeader({
    name: 'x-cld-timestamp',
    required: true,
    description: 'Unix timestamp em segundos validado contra janela de tolerância anti-replay.',
  })
  @ApiResponse({ status: 200, type: ProcessMediaWebhookResponseDto })
  @ApiResponse({ status: 400, description: 'Payload JSON inválido.' })
  @ApiResponse({ status: 401, description: 'Assinatura ausente, inválida ou timestamp expirado.' })
  @ApiResponse({ status: 429, description: 'Limite de requisições excedido.' })
  @ApiResponse({ status: 503, description: 'Fornecedor de armazenamento não configurado.' })
  public webhook(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: unknown,
  ) {
    const rawBody = Buffer.isBuffer(req.rawBody)
      ? req.rawBody.toString('utf8')
      : '';
    return this.processWebhookUseCase.execute({
      rawBody,
      headers: req.headers,
      payload: body,
    });
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN', 'USER')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({
    summary: 'Consultar estado de um upload',
    description:
      'Devolve o estado atual e metadados públicos do upload sem expor detalhes internos do fornecedor. ADMIN pode consultar qualquer upload; USER apenas uploads de produtos de lojas que lhe pertencem.',
  })
  @ApiResponse({ status: 200, type: MediaUploadResponseDto })
  @ApiResponse({ status: 400, description: 'ID inválido (UUID esperado).' })
  @ApiResponse({ status: 401, description: 'Token ausente, inválido ou sessão revogada.' })
  @ApiResponse({ status: 403, description: 'Sem permissão para aceder a este upload.' })
  @ApiResponse({ status: 404, description: 'Upload não encontrado.' })
  public getById(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.getUploadUseCase.execute(actor, id);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('ADMIN', 'USER')
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOperation({
    summary: 'Remover ficheiro de upload',
    description:
      'Remove o ativo no fornecedor de armazenamento, apaga o vínculo em ProductImage (se existir) e marca o upload como DELETED. Bloqueia remoção se o ficheiro estiver em uso como capa de um ReadyGift não arquivado.',
  })
  @ApiResponse({ status: 200, type: DeleteMediaUploadResponseDto })
  @ApiResponse({ status: 400, description: 'ID inválido (UUID esperado).' })
  @ApiResponse({ status: 401, description: 'Token ausente, inválido ou sessão revogada.' })
  @ApiResponse({ status: 403, description: 'Sem permissão para remover este upload.' })
  @ApiResponse({ status: 404, description: 'Upload não encontrado.' })
  @ApiResponse({ status: 409, description: 'Upload já removido (MEDIA_ALREADY_DELETED) ou em uso por ReadyGift ativo (MEDIA_IN_USE_BY_READY_GIFT).' })
  @ApiResponse({ status: 502, description: 'Falha ao remover ficheiro no fornecedor de armazenamento.' })
  @ApiResponse({ status: 503, description: 'Fornecedor de armazenamento não configurado.' })
  public delete(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.deleteUploadUseCase.execute(actor, id);
  }
}

@ApiTags('Uploads de mídia')
@ApiBearerAuth()
@UseGuards(AuthGuard, ActorGuard)
@ActorTypes('ADMIN', 'USER')
@Controller('products')
export class ProductMediaUploadsController {
  constructor(
    private readonly listProductUploadsUseCase: ListProductMediaUploadsUseCase,
  ) {}

  @Get(':productId/uploads')
  @ApiParam({ name: 'productId', format: 'uuid' })
  @ApiOperation({
    summary: 'Consultar uploads associados a um produto',
    description:
      'Lista de forma paginada os uploads associados ao produto. Por omissão exclui registos DELETED. ADMIN pode consultar qualquer produto; USER apenas produtos de lojas que lhe pertencem.',
  })
  @ApiResponse({ status: 200, type: PaginatedMediaUploadsResponseDto })
  @ApiResponse({ status: 400, description: 'productId ou filtros de consulta inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente, inválido ou sessão revogada.' })
  @ApiResponse({ status: 403, description: 'Sem permissão para consultar uploads deste produto.' })
  @ApiResponse({ status: 404, description: 'Produto não encontrado.' })
  public listByProduct(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('productId', new ParseUUIDPipe()) productId: string,
    @Query() query: ProductMediaUploadsQueryDto,
  ) {
    return this.listProductUploadsUseCase.execute({
      actor,
      productId,
      page: query.page,
      limit: query.limit,
      status: query.status,
      includeDeleted: query.includeDeleted,
    });
  }
}
