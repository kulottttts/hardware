import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { assertOwnerOrAdmin, conflict, notFound } from '../../common/utils/http-errors.util';
import { roundMoney } from '../../common/utils/money.util';
import { paginate, skipFor } from '../../common/utils/paginate.util';
import { OrdersService } from '../orders/orders.service';
import { CreateOrderDetailDto } from './dto/create-order-detail.dto';
import { OrderDetailQueryDto } from './dto/order-detail-query.dto';
import { UpdateOrderDetailDto } from './dto/update-order-detail.dto';
import { OrderDetail } from './order-detail.entity';

@Injectable()
export class OrderDetailsService {
  constructor(
    @InjectRepository(OrderDetail)
    private readonly orderDetails: Repository<OrderDetail>,
    private readonly ordersService: OrdersService,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(query: OrderDetailQueryDto, user: AuthUser) {
    const { page, limit, orderId, productId } = query;
    const qb = this.orderDetails
      .createQueryBuilder('detail')
      .innerJoin('detail.order', 'order')
      .leftJoinAndSelect('detail.product', 'product');

    if (user.role === Role.CUSTOMER) {
      qb.andWhere('order.customerId = :customerId', { customerId: user.userId });
    }
    if (orderId) {
      qb.andWhere('detail.orderId = :orderId', { orderId });
    }
    if (productId) {
      qb.andWhere('detail.productId = :productId', { productId });
    }

    const [items, total] = await qb
      .orderBy('detail.orderDetailId', 'ASC')
      .skip(skipFor(page, limit))
      .take(limit)
      .getManyAndCount();
    return paginate(items, total, page, limit);
  }

  async findOne(id: number, user: AuthUser): Promise<OrderDetail> {
    const detail = await this.orderDetails.findOne({
      where: { orderDetailId: id },
      relations: { order: true, product: true },
    });
    if (!detail) {
      throw notFound('Order detail', id);
    }
    assertOwnerOrAdmin(user, detail.order!.customerId, 'You can only access items in your own orders.');
    delete detail.order;
    return detail;
  }

  async create(dto: CreateOrderDetailDto, user: AuthUser): Promise<OrderDetail> {
    const detailId = await this.dataSource.transaction(async (manager) => {
      await this.ordersService.lockEditableOrder(manager, dto.orderId, user);

      const existing = await manager.findOne(OrderDetail, {
        where: { orderId: dto.orderId, productId: dto.productId },
      });
      if (existing) {
        throw conflict(
          'Product is already in this order.',
          `Product ${dto.productId} already exists in order ${dto.orderId} as order detail ${existing.orderDetailId}. Update its quantity instead.`,
        );
      }

      const product = await this.ordersService.reserveStock(manager, dto.productId, dto.quantity);
      const detail = await manager.save(
        manager.create(OrderDetail, {
          orderId: dto.orderId,
          productId: dto.productId,
          quantity: dto.quantity,
          unitPrice: product.price,
          subtotal: roundMoney(product.price * dto.quantity),
        }),
      );
      await this.ordersService.recalculateTotal(manager, dto.orderId);
      return detail.orderDetailId;
    });

    return this.findOne(detailId, user);
  }

  async update(id: number, dto: UpdateOrderDetailDto, user: AuthUser): Promise<OrderDetail> {
    await this.dataSource.transaction(async (manager) => {
      const detail = await this.lockDetail(manager, id);
      await this.ordersService.lockEditableOrder(manager, detail.orderId, user);

      const difference = dto.quantity - detail.quantity;
      if (difference > 0) {
        await this.ordersService.reserveStock(manager, detail.productId, difference);
      } else if (difference < 0) {
        await this.ordersService.releaseStock(manager, detail.productId, -difference);
      }

      detail.quantity = dto.quantity;
      detail.subtotal = roundMoney(detail.unitPrice * dto.quantity);
      await manager.save(detail);
      await this.ordersService.recalculateTotal(manager, detail.orderId);
    });

    return this.findOne(id, user);
  }

  async remove(id: number, user: AuthUser): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const detail = await this.lockDetail(manager, id);
      await this.ordersService.lockEditableOrder(manager, detail.orderId, user);
      await this.ordersService.releaseStock(manager, detail.productId, detail.quantity);
      await manager.delete(OrderDetail, { orderDetailId: id });
      await this.ordersService.recalculateTotal(manager, detail.orderId);
    });
  }

  private async lockDetail(manager: EntityManager, id: number): Promise<OrderDetail> {
    const detail = await manager.findOne(OrderDetail, {
      where: { orderDetailId: id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!detail) {
      throw notFound('Order detail', id);
    }
    return detail;
  }
}
