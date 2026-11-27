import { DataSourceOptions } from 'typeorm';
import { Administrator } from '../modules/administrators/administrator.entity';
import { Customer } from '../modules/customers/customer.entity';
import { OrderDetail } from '../modules/order-details/order-detail.entity';
import { CustomerOrder } from '../modules/orders/customer-order.entity';
import { Payment } from '../modules/payments/payment.entity';
import { Product } from '../modules/products/product.entity';

export const entities = [
  Administrator,
  Customer,
  Product,
  CustomerOrder,
  OrderDetail,
  Payment,
];

export function databaseConfig() {
  return {
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '3306', 10),
    username: process.env.DB_USERNAME ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'hardware_store_db',
  };
}

export function buildDataSourceOptions(): DataSourceOptions {
  return {
    type: 'mysql',
    ...databaseConfig(),
    entities,
    synchronize: false,
    timezone: 'Z',
    charset: 'utf8mb4',
    logging: false,
  };
}
