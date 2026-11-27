import 'dotenv/config';
import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { DataSource } from 'typeorm';
import { PaymentStatus } from '../../common/enums/payment.enum';
import { roundMoney } from '../../common/utils/money.util';
import { Administrator } from '../../modules/administrators/administrator.entity';
import { Customer } from '../../modules/customers/customer.entity';
import { OrderDetail } from '../../modules/order-details/order-detail.entity';
import { CustomerOrder } from '../../modules/orders/customer-order.entity';
import { Payment } from '../../modules/payments/payment.entity';
import { Product } from '../../modules/products/product.entity';
import { applyCheckConstraints } from '../check-constraints';
import { buildDataSourceOptions } from '../database.options';
import { ensureDatabaseExists } from '../ensure-database';
import * as data from './seed-data';

const DAY_MS = 24 * 60 * 60 * 1000;

async function seed(): Promise<void> {
  await ensureDatabaseExists();

  const dataSource = new DataSource(buildDataSourceOptions());
  await dataSource.initialize();

  console.log(`Connected to database "${dataSource.options.database}".`);
  console.log('Dropping and recreating tables...');
  await dataSource.synchronize(true);
  await applyCheckConstraints(dataSource);

  await dataSource.transaction(async (manager) => {
    const adminHash = await bcrypt.hash(data.ADMIN_PASSWORD, 10);
    const customerHash = await bcrypt.hash(data.CUSTOMER_PASSWORD, 10);

    await manager.save(
      data.administrators.map((admin) =>
        manager.create(Administrator, { ...admin, passwordHash: adminHash }),
      ),
    );

    const savedCustomers = await manager.save(
      data.customers.map((customer) =>
        manager.create(Customer, { ...customer, passwordHash: customerHash }),
      ),
    );
    const customersByEmail = new Map(savedCustomers.map((c) => [c.email, c]));

    const savedProducts = await manager.save(
      data.products.map((product) => manager.create(Product, product)),
    );
    const productsByName = new Map(savedProducts.map((p) => [p.productName, p]));

    for (const seedOrder of data.orders) {
      const customer = customersByEmail.get(seedOrder.customerEmail)!;
      const orderDate = new Date(Date.now() - seedOrder.daysAgo * DAY_MS);

      const lines = seedOrder.items.map((item) => {
        const product = productsByName.get(item.productName)!;
        return {
          product,
          quantity: item.quantity,
          subtotal: roundMoney(product.price * item.quantity),
        };
      });
      const totalAmount = roundMoney(lines.reduce((sum, line) => sum + line.subtotal, 0));

      const order = await manager.save(
        manager.create(CustomerOrder, {
          customerId: customer.customerId,
          orderDate,
          totalAmount,
          orderStatus: seedOrder.status,
          deliveryAddress: seedOrder.deliveryAddress ?? customer.address ?? 'Cavite',
        }),
      );

      await manager.save(
        lines.map((line) =>
          manager.create(OrderDetail, {
            orderId: order.orderId,
            productId: line.product.productId,
            quantity: line.quantity,
            unitPrice: line.product.price,
            subtotal: line.subtotal,
          }),
        ),
      );

      await manager.save(
        seedOrder.payments.map((payment, index) =>
          manager.create(Payment, {
            orderId: order.orderId,
            paymentMethod: payment.method,
            amount: payment.amount ?? totalAmount,
            paymentStatus: payment.status,
            paymentDate:
              payment.status === PaymentStatus.PENDING
                ? null
                : new Date(orderDate.getTime() + (index + 1) * 5 * 60 * 1000),
            referenceNumber: payment.reference,
          }),
        ),
      );
    }
  });

  const counts = await Promise.all([
    dataSource.getRepository(Administrator).count(),
    dataSource.getRepository(Customer).count(),
    dataSource.getRepository(Product).count(),
    dataSource.getRepository(CustomerOrder).count(),
    dataSource.getRepository(OrderDetail).count(),
    dataSource.getRepository(Payment).count(),
  ]);

  console.log('Seeding complete.');
  console.table({
    Administrator: counts[0],
    Customer: counts[1],
    Product: counts[2],
    CustomerOrder: counts[3],
    OrderDetail: counts[4],
    Payment: counts[5],
  });
  console.log('Login accounts:');
  console.table([
    { role: 'admin', email: 'admin@hardwarestore.com', password: data.ADMIN_PASSWORD },
    { role: 'admin', email: 'inventory@hardwarestore.com', password: data.ADMIN_PASSWORD },
    { role: 'customer', email: 'juan@example.com', password: data.CUSTOMER_PASSWORD },
    { role: 'customer', email: 'maria@example.com', password: data.CUSTOMER_PASSWORD },
  ]);

  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('Seeding failed:', error);
  process.exit(1);
});
