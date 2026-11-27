import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from '../customers/customer.entity';
import { OrderDetail } from '../order-details/order-detail.entity';
import { Payment } from '../payments/payment.entity';
import { Product } from '../products/product.entity';
import { CustomerOrder } from './customer-order.entity';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [TypeOrmModule.forFeature([CustomerOrder, Customer, OrderDetail, Payment, Product])],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
