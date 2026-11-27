import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { Customer } from '../customers/customer.entity';
import { OrderDetail } from '../order-details/order-detail.entity';
import { Payment } from '../payments/payment.entity';

@Entity({ name: 'CustomerOrder' })
export class CustomerOrder {
  @PrimaryGeneratedColumn({ name: 'OrderID', type: 'int' })
  orderId: number;

  @Column({ name: 'CustomerID', type: 'int' })
  customerId: number;

  @ManyToOne(() => Customer, (customer) => customer.orders, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'CustomerID', referencedColumnName: 'customerId' })
  customer?: Customer;

  @CreateDateColumn({ name: 'OrderDate', type: 'datetime' })
  orderDate: Date;

  @Column({
    name: 'TotalAmount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  totalAmount: number;

  @Column({
    name: 'OrderStatus',
    type: 'varchar',
    length: 20,
    default: OrderStatus.PENDING,
  })
  orderStatus: OrderStatus;

  @Column({ name: 'DeliveryAddress', type: 'varchar', length: 255 })
  deliveryAddress: string;

  @OneToMany(() => OrderDetail, (detail) => detail.order)
  orderDetails?: OrderDetail[];

  @OneToMany(() => Payment, (payment) => payment.order)
  payments?: Payment[];
}
