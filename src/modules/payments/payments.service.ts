import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Not, Repository } from 'typeorm';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { PaymentStatus } from '../../common/enums/payment.enum';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { assertOwnerOrAdmin, conflict, notFound } from '../../common/utils/http-errors.util';
import { roundMoney } from '../../common/utils/money.util';
import { paginate, skipFor } from '../../common/utils/paginate.util';
import { CustomerOrder } from '../orders/customer-order.entity';
import { OrdersService } from '../orders/orders.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentQueryDto } from './dto/payment-query.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { Payment } from './payment.entity';

const COMMITTED_STATUSES = [PaymentStatus.PENDING, PaymentStatus.PAID];

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    private readonly ordersService: OrdersService,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(query: PaymentQueryDto, user: AuthUser) {
    const { page, limit, orderId, paymentStatus } = query;
    const qb = this.payments.createQueryBuilder('payment').innerJoin('payment.order', 'order');

    if (user.role === Role.CUSTOMER) {
      qb.andWhere('order.customerId = :customerId', { customerId: user.userId });
    }
    if (orderId) {
      qb.andWhere('payment.orderId = :orderId', { orderId });
    }
    if (paymentStatus) {
      qb.andWhere('payment.paymentStatus = :paymentStatus', { paymentStatus });
    }

    const [items, total] = await qb
      .orderBy('payment.paymentId', 'ASC')
      .skip(skipFor(page, limit))
      .take(limit)
      .getManyAndCount();
    return paginate(items, total, page, limit);
  }

  async findOne(id: number, user: AuthUser): Promise<Payment> {
    const payment = await this.payments.findOne({
      where: { paymentId: id },
      relations: { order: true },
    });
    if (!payment) {
      throw notFound('Payment', id);
    }
    assertOwnerOrAdmin(user, payment.order!.customerId, 'You can only access your own payments.');
    delete payment.order;
    return payment;
  }

  async create(dto: CreatePaymentDto, user: AuthUser): Promise<Payment> {
    const paymentId = await this.dataSource.transaction(async (manager) => {
      const order = await this.ordersService.lockOrder(manager, dto.orderId);
      assertOwnerOrAdmin(user, order.customerId, 'You can only pay for your own orders.');

      if (order.orderStatus === OrderStatus.CANCELLED) {
        throw conflict('Payment not allowed.', `Order ${order.orderId} has been cancelled.`);
      }
      if (order.totalAmount <= 0) {
        throw conflict('Payment not allowed.', `Order ${order.orderId} has no items to pay for.`);
      }

      const status =
        user.role === Role.ADMIN ? dto.paymentStatus ?? PaymentStatus.PENDING : PaymentStatus.PENDING;

      if (COMMITTED_STATUSES.includes(status)) {
        await this.assertWithinBalance(manager, order, dto.amount);
      }
      if (dto.referenceNumber) {
        await this.assertReferenceAvailable(manager, dto.referenceNumber);
      }

      const payment = await manager.save(
        manager.create(Payment, {
          orderId: order.orderId,
          paymentMethod: dto.paymentMethod,
          amount: dto.amount,
          paymentStatus: status,
          paymentDate: status === PaymentStatus.PENDING ? null : new Date(),
          referenceNumber: dto.referenceNumber ?? null,
        }),
      );

      await this.syncOrderStatus(manager, order);
      return payment.paymentId;
    });

    return this.findOne(paymentId, user);
  }

  async update(id: number, dto: UpdatePaymentDto, user: AuthUser): Promise<Payment> {
    await this.dataSource.transaction(async (manager) => {
      const payment = await manager.findOne(Payment, {
        where: { paymentId: id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!payment) {
        throw notFound('Payment', id);
      }
      const order = await this.ordersService.lockOrder(manager, payment.orderId);

      if (dto.paymentStatus && dto.paymentStatus !== payment.paymentStatus) {
        const wasCommitted = COMMITTED_STATUSES.includes(payment.paymentStatus);
        const becomesCommitted = COMMITTED_STATUSES.includes(dto.paymentStatus);
        if (!wasCommitted && becomesCommitted) {
          await this.assertWithinBalance(manager, order, payment.amount, payment.paymentId);
        }
        payment.paymentStatus = dto.paymentStatus;
        payment.paymentDate = dto.paymentStatus === PaymentStatus.PENDING ? null : new Date();
      }

      if (dto.referenceNumber !== undefined && dto.referenceNumber !== payment.referenceNumber) {
        await this.assertReferenceAvailable(manager, dto.referenceNumber, payment.paymentId);
        payment.referenceNumber = dto.referenceNumber;
      }
      if (dto.paymentMethod !== undefined) {
        payment.paymentMethod = dto.paymentMethod;
      }

      await manager.save(payment);
      await this.syncOrderStatus(manager, order);
    });

    return this.findOne(id, user);
  }

  async remove(id: number): Promise<void> {
    const payment = await this.payments.findOne({ where: { paymentId: id } });
    if (!payment) {
      throw notFound('Payment', id);
    }
    await this.payments.remove(payment);
  }

  private async sumPayments(
    manager: EntityManager,
    orderId: number,
    statuses: PaymentStatus[],
    excludePaymentId?: number,
  ): Promise<number> {
    const payments = await manager.find(Payment, {
      where: {
        orderId,
        paymentStatus: In(statuses),
        ...(excludePaymentId ? { paymentId: Not(excludePaymentId) } : {}),
      },
    });
    return roundMoney(payments.reduce((sum, payment) => sum + payment.amount, 0));
  }

  private async assertWithinBalance(
    manager: EntityManager,
    order: CustomerOrder,
    amount: number,
    excludePaymentId?: number,
  ): Promise<void> {
    const committed = await this.sumPayments(
      manager,
      order.orderId,
      COMMITTED_STATUSES,
      excludePaymentId,
    );
    const balance = roundMoney(order.totalAmount - committed);
    if (amount > balance) {
      throw conflict(
        'Payment exceeds the remaining balance.',
        `Order ${order.orderId} has a remaining balance of ${balance.toFixed(2)} (total ${order.totalAmount.toFixed(2)}, already paid or pending ${committed.toFixed(2)}).`,
      );
    }
  }

  private async assertReferenceAvailable(
    manager: EntityManager,
    referenceNumber: string,
    excludePaymentId?: number,
  ): Promise<void> {
    const existing = await manager.findOne(Payment, { where: { referenceNumber } });
    if (existing && existing.paymentId !== excludePaymentId) {
      throw conflict(
        'Duplicate payment reference.',
        `Reference number ${referenceNumber} is already used by payment ${existing.paymentId}.`,
      );
    }
  }

  private async syncOrderStatus(manager: EntityManager, order: CustomerOrder): Promise<void> {
    if (order.orderStatus !== OrderStatus.PENDING) {
      return;
    }
    const paid = await this.sumPayments(manager, order.orderId, [PaymentStatus.PAID]);
    if (paid >= order.totalAmount && order.totalAmount > 0) {
      await manager.update(CustomerOrder, order.orderId, { orderStatus: OrderStatus.PROCESSING });
    }
  }
}
