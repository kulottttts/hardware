import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, FindOptionsWhere, Repository } from 'typeorm';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import {
  assertOwnerOrAdmin,
  conflict,
  forbidden,
  notFound,
} from '../../common/utils/http-errors.util';
import { roundMoney } from '../../common/utils/money.util';
import { paginate, skipFor } from '../../common/utils/paginate.util';
import { Customer } from '../customers/customer.entity';
import { OrderDetail } from '../order-details/order-detail.entity';
import { Payment } from '../payments/payment.entity';
import { Product } from '../products/product.entity';
import { CustomerOrder } from './customer-order.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

const STOCK_HELD_STATUSES = [OrderStatus.PENDING, OrderStatus.PROCESSING];

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(CustomerOrder)
    private readonly orders: Repository<CustomerOrder>,
    @InjectRepository(OrderDetail)
    private readonly orderDetails: Repository<OrderDetail>,
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(query: OrderQueryDto, user: AuthUser) {
    const { page, limit, orderStatus, customerId } = query;
    const where: FindOptionsWhere<CustomerOrder> = {};
    if (orderStatus) {
      where.orderStatus = orderStatus;
    }
    if (user.role === Role.CUSTOMER) {
      where.customerId = user.userId;
    } else if (customerId) {
      where.customerId = customerId;
    }

    const [items, total] = await this.orders.findAndCount({
      where,
      order: { orderDate: 'DESC', orderId: 'DESC' },
      skip: skipFor(page, limit),
      take: limit,
    });
    return paginate(items, total, page, limit);
  }

  async findOne(id: number, user: AuthUser): Promise<CustomerOrder> {
    const order = await this.orders.findOne({
      where: { orderId: id },
      relations: { customer: true, orderDetails: { product: true }, payments: true },
      order: { orderDetails: { orderDetailId: 'ASC' }, payments: { paymentId: 'ASC' } },
    });
    if (!order) {
      throw notFound('Order', id);
    }
    assertOwnerOrAdmin(user, order.customerId, 'You can only access your own orders.');
    return order;
  }

  async findOrderDetails(id: number, query: PaginationQueryDto, user: AuthUser) {
    await this.findAccessible(id, user);
    const { page, limit } = query;
    const [items, total] = await this.orderDetails.findAndCount({
      where: { orderId: id },
      relations: { product: true },
      order: { orderDetailId: 'ASC' },
      skip: skipFor(page, limit),
      take: limit,
    });
    return paginate(items, total, page, limit);
  }

  async findPayments(id: number, query: PaginationQueryDto, user: AuthUser) {
    await this.findAccessible(id, user);
    const { page, limit } = query;
    const [items, total] = await this.payments.findAndCount({
      where: { orderId: id },
      order: { paymentId: 'ASC' },
      skip: skipFor(page, limit),
      take: limit,
    });
    return paginate(items, total, page, limit);
  }

  async create(dto: CreateOrderDto, user: AuthUser): Promise<CustomerOrder> {
    const customerId = user.role === Role.ADMIN ? dto.customerId : user.userId;
    if (!customerId) {
      throw new BadRequestException({
        message: 'Validation failed.',
        errors: ['customerId is required when an administrator places an order.'],
      });
    }

    const items = dto.items ?? [];
    const productIds = items.map((item) => item.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new BadRequestException({
        message: 'Validation failed.',
        errors: ['Each product can only appear once in items. Combine the quantities instead.'],
      });
    }

    const orderId = await this.dataSource.transaction(async (manager) => {
      const customer = await manager.findOne(Customer, { where: { customerId } });
      if (!customer) {
        throw notFound('Customer', customerId);
      }

      const deliveryAddress = dto.deliveryAddress ?? customer.address;
      if (!deliveryAddress) {
        throw new BadRequestException({
          message: 'Validation failed.',
          errors: ['deliveryAddress is required because the customer has no saved address.'],
        });
      }

      const order = await manager.save(
        manager.create(CustomerOrder, {
          customerId,
          deliveryAddress,
          orderStatus: OrderStatus.PENDING,
          totalAmount: 0,
        }),
      );

      let total = 0;
      for (const item of items) {
        const product = await this.reserveStock(manager, item.productId, item.quantity);
        const subtotal = roundMoney(product.price * item.quantity);
        await manager.save(
          manager.create(OrderDetail, {
            orderId: order.orderId,
            productId: product.productId,
            quantity: item.quantity,
            unitPrice: product.price,
            subtotal,
          }),
        );
        total += subtotal;
      }

      await manager.update(CustomerOrder, order.orderId, { totalAmount: roundMoney(total) });
      return order.orderId;
    });

    return this.findOne(orderId, user);
  }

  async update(id: number, dto: UpdateOrderDto, user: AuthUser): Promise<CustomerOrder> {
    await this.dataSource.transaction(async (manager) => {
      const order = await this.lockOrder(manager, id);
      assertOwnerOrAdmin(user, order.customerId, 'You can only update your own orders.');

      if (order.orderStatus === OrderStatus.CANCELLED) {
        throw conflict('Order cannot be modified.', `Order ${id} has already been cancelled.`);
      }

      if (user.role === Role.CUSTOMER) {
        if (order.orderStatus !== OrderStatus.PENDING) {
          throw forbidden(
            'Order cannot be modified.',
            `Customers can only change orders that are still Pending. Order ${id} is ${order.orderStatus}.`,
          );
        }
        if (dto.orderStatus && dto.orderStatus !== OrderStatus.CANCELLED) {
          throw forbidden(
            'Status change not permitted.',
            'Customers can only change the order status to Cancelled.',
          );
        }
      }

      if (dto.orderStatus === OrderStatus.CANCELLED && STOCK_HELD_STATUSES.includes(order.orderStatus)) {
        await this.restoreStock(manager, order.orderId);
      }

      if (dto.deliveryAddress !== undefined) {
        order.deliveryAddress = dto.deliveryAddress;
      }
      if (dto.orderStatus !== undefined) {
        order.orderStatus = dto.orderStatus;
      }
      await manager.save(order);
    });

    return this.findOne(id, user);
  }

  async remove(id: number): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const order = await this.lockOrder(manager, id);
      if (STOCK_HELD_STATUSES.includes(order.orderStatus)) {
        await this.restoreStock(manager, order.orderId);
      }
      await manager.delete(CustomerOrder, { orderId: id });
    });
  }

  async findAccessible(id: number, user: AuthUser): Promise<CustomerOrder> {
    const order = await this.orders.findOne({ where: { orderId: id } });
    if (!order) {
      throw notFound('Order', id);
    }
    assertOwnerOrAdmin(user, order.customerId, 'You can only access your own orders.');
    return order;
  }

  async lockOrder(manager: EntityManager, id: number): Promise<CustomerOrder> {
    const order = await manager.findOne(CustomerOrder, {
      where: { orderId: id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!order) {
      throw notFound('Order', id);
    }
    return order;
  }

  async lockEditableOrder(
    manager: EntityManager,
    id: number,
    user: AuthUser,
  ): Promise<CustomerOrder> {
    const order = await this.lockOrder(manager, id);
    assertOwnerOrAdmin(user, order.customerId, 'You can only modify items in your own orders.');

    const allowed =
      user.role === Role.ADMIN ? STOCK_HELD_STATUSES : [OrderStatus.PENDING];
    if (!allowed.includes(order.orderStatus)) {
      throw conflict(
        'Order items cannot be modified.',
        `Items can only be changed while the order is ${allowed.join(' or ')}. Order ${id} is ${order.orderStatus}.`,
      );
    }
    return order;
  }

  async reserveStock(
    manager: EntityManager,
    productId: number,
    quantity: number,
  ): Promise<Product> {
    const product = await manager.findOne(Product, {
      where: { productId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!product) {
      throw notFound('Product', productId);
    }
    if (product.stockQuantity < quantity) {
      throw conflict(
        'Insufficient stock.',
        `Only ${product.stockQuantity} unit(s) of "${product.productName}" are available, but ${quantity} were requested.`,
      );
    }
    await manager.decrement(Product, { productId }, 'stockQuantity', quantity);
    return product;
  }

  async releaseStock(manager: EntityManager, productId: number, quantity: number): Promise<void> {
    await manager.increment(Product, { productId }, 'stockQuantity', quantity);
  }

  async recalculateTotal(manager: EntityManager, orderId: number): Promise<void> {
    const result = await manager
      .createQueryBuilder(OrderDetail, 'detail')
      .select('COALESCE(SUM(detail.subtotal), 0)', 'total')
      .where('detail.orderId = :orderId', { orderId })
      .getRawOne<{ total: string }>();
    await manager.update(CustomerOrder, orderId, {
      totalAmount: roundMoney(parseFloat(result?.total ?? '0')),
    });
  }

  private async restoreStock(manager: EntityManager, orderId: number): Promise<void> {
    const details = await manager.find(OrderDetail, { where: { orderId } });
    for (const detail of details) {
      await this.releaseStock(manager, detail.productId, detail.quantity);
    }
  }
}
