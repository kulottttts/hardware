import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { conflict, notFound } from '../../common/utils/http-errors.util';
import { paginate, skipFor } from '../../common/utils/paginate.util';
import { OrderDetail } from '../order-details/order-detail.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './product.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(OrderDetail)
    private readonly orderDetails: Repository<OrderDetail>,
  ) {}

  async findAll(query: ProductQueryDto) {
    const { page, limit, category, search, minPrice, maxPrice, inStock } = query;

    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new BadRequestException({
        message: 'Invalid price range.',
        errors: ['minPrice cannot be greater than maxPrice.'],
      });
    }

    const qb = this.products.createQueryBuilder('product');
    if (category) {
      qb.andWhere('product.category = :category', { category });
    }
    if (search) {
      qb.andWhere(
        '(product.productName LIKE :search OR product.description LIKE :search)',
        { search: `%${search}%` },
      );
    }
    if (minPrice !== undefined) {
      qb.andWhere('product.price >= :minPrice', { minPrice });
    }
    if (maxPrice !== undefined) {
      qb.andWhere('product.price <= :maxPrice', { maxPrice });
    }
    if (inStock === true) {
      qb.andWhere('product.stockQuantity > 0');
    } else if (inStock === false) {
      qb.andWhere('product.stockQuantity = 0');
    }

    const [items, total] = await qb
      .orderBy('product.productId', 'ASC')
      .skip(skipFor(page, limit))
      .take(limit)
      .getManyAndCount();

    return paginate(items, total, page, limit);
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.products.findOne({ where: { productId: id } });
    if (!product) {
      throw notFound('Product', id);
    }
    return product;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    await this.assertUniqueName(dto.productName, dto.category);
    const product = this.products.create({
      ...dto,
      description: dto.description ?? null,
    });
    return this.products.save(product);
  }

  async replace(id: number, dto: CreateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    await this.assertUniqueName(dto.productName, dto.category, id);
    Object.assign(product, {
      productName: dto.productName,
      category: dto.category,
      description: dto.description ?? null,
      price: dto.price,
      stockQuantity: dto.stockQuantity,
    });
    return this.products.save(product);
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    const productName = dto.productName ?? product.productName;
    const category = dto.category ?? product.category;
    if (dto.productName !== undefined || dto.category !== undefined) {
      await this.assertUniqueName(productName, category, id);
    }
    Object.assign(product, dto);
    return this.products.save(product);
  }

  async remove(id: number): Promise<void> {
    const product = await this.findOne(id);
    const references = await this.orderDetails.count({ where: { productId: id } });
    if (references > 0) {
      throw conflict(
        'Product cannot be deleted.',
        `Product ${id} is referenced by ${references} order detail(s). Set its stock to 0 instead.`,
      );
    }
    await this.products.remove(product);
  }

  private async assertUniqueName(
    productName: string,
    category: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.products
      .createQueryBuilder('product')
      .where('LOWER(product.productName) = LOWER(:productName)', { productName })
      .andWhere('LOWER(product.category) = LOWER(:category)', { category })
      .getOne();

    if (existing && existing.productId !== excludeId) {
      throw conflict(
        'Product already exists.',
        `A product named "${productName}" already exists in the ${category} category (ID ${existing.productId}).`,
      );
    }
  }
}
