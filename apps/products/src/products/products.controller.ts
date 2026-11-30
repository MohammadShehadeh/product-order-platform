import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { z } from 'zod';
import { errorResponseSchema } from '../error-response.filter.js';
import {
  createProductSchema,
  type CreateProductDto,
} from './dto/create-product.dto.js';
import {
  listProductsQuerySchema,
  type ListProductsQuery,
} from './dto/list-products-query.dto.js';
import {
  productPageSchema,
  productResponseSchema,
  type ProductPage,
  type ProductResponse,
} from './dto/product-response.dto.js';
import {
  updateProductSchema,
  type UpdateProductDto,
} from './dto/update-product.dto.js';
import { ProductsService } from './products.service.js';

const productIdSchema = z.uuid();

@ApiTags('products')
@ApiBadRequestResponse({
  description: 'VALIDATION_FAILED: the request failed validation',
  standardSchema: errorResponseSchema,
})
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a product' })
  @ApiCreatedResponse({ standardSchema: productResponseSchema })
  create(
    @Body({ schema: createProductSchema }) dto: CreateProductDto,
  ): Promise<ProductResponse> {
    return this.productsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List a page of products, newest first' })
  @ApiOkResponse({ standardSchema: productPageSchema })
  findAll(
    @Query({ schema: listProductsQuerySchema }) query: ListProductsQuery,
  ): Promise<ProductPage> {
    return this.productsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a product' })
  @ApiOkResponse({ standardSchema: productResponseSchema })
  @ApiNotFoundResponse({
    description: 'PRODUCT_NOT_FOUND',
    standardSchema: errorResponseSchema,
  })
  findOne(
    @Param('id', { schema: productIdSchema }) id: string,
  ): Promise<ProductResponse> {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update some fields of a product' })
  @ApiOkResponse({ standardSchema: productResponseSchema })
  @ApiNotFoundResponse({
    description: 'PRODUCT_NOT_FOUND',
    standardSchema: errorResponseSchema,
  })
  update(
    @Param('id', { schema: productIdSchema }) id: string,
    @Body({ schema: updateProductSchema }) dto: UpdateProductDto,
  ): Promise<ProductResponse> {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a product',
    description:
      'Existing orders keep their line items and price snapshot; they show the product as unavailable.',
  })
  @ApiNoContentResponse({ description: 'The product was deleted' })
  @ApiNotFoundResponse({
    description: 'PRODUCT_NOT_FOUND',
    standardSchema: errorResponseSchema,
  })
  remove(@Param('id', { schema: productIdSchema }) id: string): Promise<void> {
    return this.productsService.remove(id);
  }
}
