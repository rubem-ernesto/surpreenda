import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetCategoryUseCase } from '../../application/use-cases/get-category.use-case';
import { GetProductUseCase } from '../../application/use-cases/get-product.use-case';
import { GetReadyGiftUseCase } from '../../application/use-cases/get-ready-gift.use-case';
import { ListCategoriesUseCase } from '../../application/use-cases/list-categories.use-case';
import { ListLetterTemplatesUseCase } from '../../application/use-cases/list-letter-templates.use-case';
import { ListProductsUseCase } from '../../application/use-cases/list-products.use-case';
import { ListReadyGiftsUseCase } from '../../application/use-cases/list-ready-gifts.use-case';
import { ProductStatus } from '../../domain/entities/product.entity';
import { ReadyGiftStatus } from '../../domain/entities/ready-gift.entity';
import {
  StoreCategoryQueryDto,
  StoreLetterTemplateQueryDto,
  StoreProductQueryDto,
  StoreReadyGiftQueryDto,
} from '../dto/catalog.dto';

@ApiTags('Catálogo')
@Controller()
export class StoreCatalogController {
  constructor(
    private readonly listCategoriesUseCase: ListCategoriesUseCase,
    private readonly getCategoryUseCase: GetCategoryUseCase,
    private readonly listProductsUseCase: ListProductsUseCase,
    private readonly getProductUseCase: GetProductUseCase,
    private readonly listReadyGiftsUseCase: ListReadyGiftsUseCase,
    private readonly getReadyGiftUseCase: GetReadyGiftUseCase,
    private readonly listLetterTemplatesUseCase: ListLetterTemplatesUseCase,
  ) {}

  @Get('categories')
  @ApiOperation({ summary: 'List active catalog categories with filters' })
  public listCategories(@Query() query: StoreCategoryQueryDto) {
    return this.listCategoriesUseCase.execute(query.page, query.limit, {
      isActive: true,
      search: query.search,
    });
  }

  @Get('categories/:idOrSlug')
  @ApiOperation({ summary: 'Get active category details by ID or slug' })
  public getCategory(@Param('idOrSlug') idOrSlug: string) {
    return this.getCategoryUseCase.execute(idOrSlug, { activeOnly: true });
  }

  @Get('products')
  @ApiOperation({ summary: 'List available catalog products with filters' })
  public listProducts(@Query() query: StoreProductQueryDto) {
    return this.listProductsUseCase.execute(query.page, query.limit, {
      storeId: query.storeId,
      activeStoresOnly: true,
      categoryId: query.categoryId,
      exactCategory: query.exactCategory,
      status: ProductStatus.AVAILABLE,
      isIndividuallySellable: true,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      search: query.search,
      sortBy: query.sortBy,
    });
  }

  @Get('products/:id')
  @ApiOperation({ summary: 'Get product details by ID' })
  public getProduct(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.getProductUseCase.execute(id, { excludeArchived: true, availableForSale: true });
  }

  @Get('ready-gifts')
  @ApiOperation({ summary: 'List published ReadyGifts with filters' })
  public listReadyGifts(@Query() query: StoreReadyGiftQueryDto) {
    return this.listReadyGiftsUseCase.execute(query.page, query.limit, {
      status: ReadyGiftStatus.PUBLISHED,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      search: query.search,
      productId: query.productId,
      sortBy: query.sortBy,
    });
  }

  @Get('ready-gifts/:idOrSlug')
  @ApiOperation({ summary: 'Get published ReadyGift details by ID or slug' })
  public getReadyGift(@Param('idOrSlug') idOrSlug: string) {
    return this.getReadyGiftUseCase.execute(idOrSlug, { publishedOnly: true });
  }

  @Get('letter-templates')
  @ApiOperation({ summary: 'List active letter templates with filters' })
  public listLetterTemplates(@Query() query: StoreLetterTemplateQueryDto) {
    return this.listLetterTemplatesUseCase.execute(query.page, query.limit, {
      isActive: true,
      occasion: query.occasion,
      search: query.search,
    });
  }
}
