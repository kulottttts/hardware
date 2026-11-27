import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Like, Repository } from 'typeorm';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import {
  assertOwnerOrAdmin,
  conflict,
  forbidden,
  notFound,
} from '../../common/utils/http-errors.util';
import { paginate, skipFor } from '../../common/utils/paginate.util';
import { Administrator } from '../administrators/administrator.entity';
import { CustomerOrder } from '../orders/customer-order.entity';
import { Customer } from './customer.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CustomerQueryDto } from './dto/customer-query.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

export const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private readonly customers: Repository<Customer>,
    @InjectRepository(Administrator)
    private readonly administrators: Repository<Administrator>,
    @InjectRepository(CustomerOrder)
    private readonly orders: Repository<CustomerOrder>,
  ) {}

  async create(dto: CreateCustomerDto): Promise<Customer> {
    await this.assertEmailAvailable(dto.email);

    const customer = this.customers.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      passwordHash: await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS),
      phoneNumber: dto.phoneNumber ?? null,
      address: dto.address ?? null,
    });
    return this.customers.save(customer);
  }

  async findAll(query: CustomerQueryDto) {
    const { page, limit, search } = query;
    const where = search
      ? [
          { firstName: Like(`%${search}%`) },
          { lastName: Like(`%${search}%`) },
          { email: Like(`%${search}%`) },
        ]
      : {};

    const [items, total] = await this.customers.findAndCount({
      where,
      order: { customerId: 'ASC' },
      skip: skipFor(page, limit),
      take: limit,
    });
    return paginate(items, total, page, limit);
  }

  async findOne(id: number, user: AuthUser): Promise<Customer> {
    assertOwnerOrAdmin(user, id, 'You can only access your own account.');
    return this.findById(id);
  }

  async findById(id: number): Promise<Customer> {
    const customer = await this.customers.findOne({ where: { customerId: id } });
    if (!customer) {
      throw notFound('Customer', id);
    }
    return customer;
  }

  async findByEmail(email: string): Promise<Customer | null> {
    return this.customers.findOne({ where: { email: email.toLowerCase() } });
  }

  async update(id: number, dto: UpdateCustomerDto, user: AuthUser): Promise<Customer> {
    assertOwnerOrAdmin(user, id, 'You can only update your own account.');
    const customer = await this.findById(id);

    if (dto.email && dto.email !== customer.email) {
      await this.assertEmailAvailable(dto.email);
      customer.email = dto.email;
    }
    if (dto.password) {
      customer.passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    }
    if (dto.firstName !== undefined) customer.firstName = dto.firstName;
    if (dto.lastName !== undefined) customer.lastName = dto.lastName;
    if (dto.phoneNumber !== undefined) customer.phoneNumber = dto.phoneNumber;
    if (dto.address !== undefined) customer.address = dto.address;

    return this.customers.save(customer);
  }

  async remove(id: number): Promise<void> {
    const customer = await this.findById(id);
    const orderCount = await this.orders.count({ where: { customerId: id } });
    if (orderCount > 0) {
      throw forbidden(
        'Customer cannot be deleted.',
        `Customer ${id} has ${orderCount} existing order(s). Records with order history are retained.`,
      );
    }
    await this.customers.remove(customer);
  }

  async findOrders(id: number, query: PaginationQueryDto, user: AuthUser) {
    assertOwnerOrAdmin(user, id, 'You can only view your own orders.');
    await this.findById(id);

    const { page, limit } = query;
    const [items, total] = await this.orders.findAndCount({
      where: { customerId: id },
      order: { orderDate: 'DESC', orderId: 'DESC' },
      skip: skipFor(page, limit),
      take: limit,
    });
    return paginate(items, total, page, limit);
  }

  private async assertEmailAvailable(email: string): Promise<void> {
    const normalized = email.toLowerCase();
    const [customerExists, adminExists] = await Promise.all([
      this.customers.exists({ where: { email: normalized } }),
      this.administrators.exists({ where: { email: normalized } }),
    ]);
    if (customerExists || adminExists) {
      throw conflict(
        'Email is already registered.',
        `The email ${normalized} is already in use.`,
      );
    }
  }
}
