import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ActorTypes } from '../../../identity/infrastructure/decorators/auth.decorators';
import { ActorGuard } from '../../../identity/infrastructure/guards/actor.guard';
import { AuthGuard } from '../../../identity/infrastructure/guards/auth.guard';
import { ArchiveProductUseCase } from '../../application/use-cases/archive-product.use-case';
import { ArchiveReadyGiftUseCase } from '../../application/use-cases/archive-ready-gift.use-case';
import { CreateCategoryUseCase } from '../../application/use-cases/create-category.use-case';
import { CreateLetterTemplateUseCase } from '../../application/use-cases/create-letter-template.use-case';
import { CreateProductUseCase } from '../../application/use-cases/create-product.use-case';
import { CreateReadyGiftUseCase } from '../../application/use-cases/create-ready-gift.use-case';
import { DeactivateLetterTemplateUseCase } from '../../application/use-cases/deactivate-letter-template.use-case';
import { GetCategoryUseCase } from '../../application/use-cases/get-category.use-case';
import { GetLetterTemplateUseCase } from '../../application/use-cases/get-letter-template.use-case';
import { GetProductUseCase } from '../../application/use-cases/get-product.use-case';
import { GetReadyGiftUseCase } from '../../application/use-cases/get-ready-gift.use-case';
import { ListCategoriesUseCase } from '../../application/use-cases/list-categories.use-case';
import { ListLetterTemplatesUseCase } from '../../application/use-cases/list-letter-templates.use-case';
import { ListProductsUseCase } from '../../application/use-cases/list-products.use-case';
import { ListReadyGiftsUseCase } from '../../application/use-cases/list-ready-gifts.use-case';
import { UpdateCategoryUseCase } from '../../application/use-cases/update-category.use-case';
import { UpdateLetterTemplateUseCase } from '../../application/use-cases/update-letter-template.use-case';
import { UpdateProductUseCase } from '../../application/use-cases/update-product.use-case';
import { UpdateReadyGiftUseCase } from '../../application/use-cases/update-ready-gift.use-case';
import { CreateCloudinaryUploadSignatureUseCase } from '../../application/use-cases/create-cloudinary-upload-signature.use-case';
import {
  AdminCategoryQueryDto,
  AdminLetterTemplateQueryDto,
  AdminProductQueryDto,
  AdminReadyGiftQueryDto,
  CreateCategoryDto,
  CreateLetterTemplateDto,
  CreateProductDto,
  CreateReadyGiftDto,
  UpdateCategoryDto,
  UpdateLetterTemplateDto,
  UpdateProductDto,
  UpdateReadyGiftDto,
} from '../dto/catalog.dto';
import { CloudinaryUploadSignatureDto } from '../dto/cloudinary-upload.dto';

@ApiTags('Administração · Catálogo')
@ApiBearerAuth()
@UseGuards(AuthGuard, ActorGuard)
@ActorTypes('ADMIN')
@Controller('admin')
export class AdminCatalogController {
  constructor(
    private readonly createCategoryUseCase: CreateCategoryUseCase,
    private readonly listCategoriesUseCase: ListCategoriesUseCase,
    private readonly getCategoryUseCase: GetCategoryUseCase,
    private readonly updateCategoryUseCase: UpdateCategoryUseCase,
    private readonly createProductUseCase: CreateProductUseCase,
    private readonly listProductsUseCase: ListProductsUseCase,
    private readonly getProductUseCase: GetProductUseCase,
    private readonly updateProductUseCase: UpdateProductUseCase,
    private readonly archiveProductUseCase: ArchiveProductUseCase,
    private readonly createReadyGiftUseCase: CreateReadyGiftUseCase,
    private readonly listReadyGiftsUseCase: ListReadyGiftsUseCase,
    private readonly getReadyGiftUseCase: GetReadyGiftUseCase,
    private readonly updateReadyGiftUseCase: UpdateReadyGiftUseCase,
    private readonly archiveReadyGiftUseCase: ArchiveReadyGiftUseCase,
    private readonly createLetterTemplateUseCase: CreateLetterTemplateUseCase,
    private readonly listLetterTemplatesUseCase: ListLetterTemplatesUseCase,
    private readonly getLetterTemplateUseCase: GetLetterTemplateUseCase,
    private readonly updateLetterTemplateUseCase: UpdateLetterTemplateUseCase,
    private readonly deactivateLetterTemplateUseCase: DeactivateLetterTemplateUseCase,
    private readonly createCloudinaryUploadSignatureUseCase: CreateCloudinaryUploadSignatureUseCase,
  ) {}

  @Post('media/cloudinary-signature')
  @ApiOperation({ summary: 'Create a short-lived signed Cloudinary upload payload (Admin only)' })
  public createCloudinaryUploadSignature(@Body() dto: CloudinaryUploadSignatureDto) {
    return this.createCloudinaryUploadSignatureUseCase.execute(dto.folder);
  }

  @Post('categories')
  @ApiOperation({ summary: 'Create a catalog category (Admin only)' })
  public createCategory(@Body() dto: CreateCategoryDto) {
    return this.createCategoryUseCase.execute({
      name: dto.name,
      parentId: dto.parentId,
      description: dto.description,
    });
  }

  @Get('categories')
  @ApiOperation({ summary: 'List all catalog categories with filters (Admin only)' })
  public listCategories(@Query() query: AdminCategoryQueryDto) {
    return this.listCategoriesUseCase.execute(query.page, query.limit, {
      isActive: query.isActive,
      search: query.search,
    });
  }

  @Get('categories/:id')
  @ApiOperation({ summary: 'Get category details by ID (Admin only)' })
  public getCategory(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.getCategoryUseCase.execute(id);
  }

  @Patch('categories/:id')
  @ApiOperation({ summary: 'Update a catalog category (Admin only)' })
  public updateCategory(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.updateCategoryUseCase.execute({
      id,
      name: dto.name,
      parentId: dto.parentId,
      description: dto.description,
      isActive: dto.isActive,
    });
  }

  @Post('products')
  @ApiOperation({ summary: 'Create a catalog product (Admin only)' })
  public createProduct(@Body() dto: CreateProductDto) {
    return this.createProductUseCase.execute({
      storeId: dto.storeId,
      categoryId: dto.categoryId,
      name: dto.name,
      description: dto.description,
      priceAmount: dto.priceAmount,
      priceCurrency: dto.priceCurrency,
      status: dto.status,
      isIndividuallySellable: dto.isIndividuallySellable,
      images: dto.images,
    });
  }

  @Get('products')
  @ApiOperation({ summary: 'List all catalog products with filters (Admin only)' })
  public listProducts(@Query() query: AdminProductQueryDto) {
    return this.listProductsUseCase.execute(query.page, query.limit, {
      storeId: query.storeId,
      categoryId: query.categoryId,
      status: query.status,
      isIndividuallySellable: query.isIndividuallySellable,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      search: query.search,
      sortBy: query.sortBy,
    });
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Get product details by ID (Admin only)' })
  public getProduct(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.getProductUseCase.execute(id);
  }

  @Patch('products/:id')
  @ApiOperation({ summary: 'Update a catalog product (Admin only)' })
  public updateProduct(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.updateProductUseCase.execute({
      id,
      categoryId: dto.categoryId,
      name: dto.name,
      description: dto.description,
      priceAmount: dto.priceAmount,
      priceCurrency: dto.priceCurrency,
      status: dto.status,
      isIndividuallySellable: dto.isIndividuallySellable,
      images: dto.images,
    });
  }

  @Delete('products/:id')
  @ApiOperation({ summary: 'Archive a catalog product (Admin only)' })
  public archiveProduct(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.archiveProductUseCase.execute(id);
  }

  @Post('ready-gifts')
  @ApiOperation({ summary: 'Create a ReadyGift composition (Admin only)' })
  public createReadyGift(@Body() dto: CreateReadyGiftDto) {
    return this.createReadyGiftUseCase.execute({
      name: dto.name,
      description: dto.description,
      priceAmount: dto.priceAmount,
      priceCurrency: dto.priceCurrency,
      coverImagePublicId: dto.coverImagePublicId,
      coverImageUrl: dto.coverImageUrl,
      status: dto.status,
      items: dto.items,
    });
  }

  @Get('ready-gifts')
  @ApiOperation({ summary: 'List all ReadyGifts including drafts with filters (Admin only)' })
  public listAllReadyGifts(@Query() query: AdminReadyGiftQueryDto) {
    return this.listReadyGiftsUseCase.execute(query.page, query.limit, {
      status: query.status,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      search: query.search,
      productId: query.productId,
      sortBy: query.sortBy,
    });
  }

  @Get('ready-gifts/:id')
  @ApiOperation({ summary: 'Get ReadyGift details by ID (Admin only)' })
  public getReadyGift(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.getReadyGiftUseCase.execute(id);
  }

  @Patch('ready-gifts/:id')
  @ApiOperation({ summary: 'Update a ReadyGift composition (Admin only)' })
  public updateReadyGift(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateReadyGiftDto,
  ) {
    return this.updateReadyGiftUseCase.execute({
      id,
      name: dto.name,
      description: dto.description,
      priceAmount: dto.priceAmount,
      priceCurrency: dto.priceCurrency,
      coverImagePublicId: dto.coverImagePublicId,
      coverImageUrl: dto.coverImageUrl,
      status: dto.status,
      items: dto.items,
    });
  }

  @Delete('ready-gifts/:id')
  @ApiOperation({ summary: 'Archive a ReadyGift composition (Admin only)' })
  public archiveReadyGift(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.archiveReadyGiftUseCase.execute(id);
  }

  @Post('letter-templates')
  @ApiOperation({ summary: 'Create a predefined letter template (Admin only)' })
  public createLetterTemplate(@Body() dto: CreateLetterTemplateDto) {
    return this.createLetterTemplateUseCase.execute({
      title: dto.title,
      occasion: dto.occasion,
      body: dto.body,
      isActive: dto.isActive,
    });
  }

  @Get('letter-templates')
  @ApiOperation({ summary: 'List all letter templates with filters (Admin only)' })
  public listLetterTemplates(@Query() query: AdminLetterTemplateQueryDto) {
    return this.listLetterTemplatesUseCase.execute(query.page, query.limit, {
      isActive: query.isActive,
      occasion: query.occasion,
      search: query.search,
    });
  }

  @Get('letter-templates/:id')
  @ApiOperation({ summary: 'Get letter template details by ID (Admin only)' })
  public getLetterTemplate(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.getLetterTemplateUseCase.execute(id);
  }

  @Patch('letter-templates/:id')
  @ApiOperation({ summary: 'Update a letter template (Admin only)' })
  public updateLetterTemplate(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateLetterTemplateDto,
  ) {
    return this.updateLetterTemplateUseCase.execute({
      id,
      title: dto.title,
      occasion: dto.occasion,
      body: dto.body,
      isActive: dto.isActive,
    });
  }

  @Delete('letter-templates/:id')
  @ApiOperation({ summary: 'Deactivate a letter template (Admin only)' })
  public deactivateLetterTemplate(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.deactivateLetterTemplateUseCase.execute(id);
  }
}
