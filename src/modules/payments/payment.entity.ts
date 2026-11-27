import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PaymentMethod, PaymentStatus } from '../../common/enums/payment.enum';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { CustomerOrder } from '../orders/customer-order.entity';

@Entity({ name: 'Payment' })
export class Payment {
  @PrimaryGeneratedColumn({ name: 'PaymentID', type: 'int' })
  paymentId: number;

  @Column({ name: 'OrderID', type: 'int' })
  orderId: number;

  @ManyToOne(() => CustomerOrder, (order) => order.payments, {
    nullable: false,
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'OrderID', referencedColumnName: 'orderId' })
  order?: CustomerOrder;

  @Column({ name: 'PaymentMethod', type: 'varchar', length: 30 })
  paymentMethod: PaymentMethod;

  @Column({
    name: 'Amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  amount: number;

  @Column({
    name: 'PaymentStatus',
    type: 'varchar',
    length: 20,
    default: PaymentStatus.PENDING,
  })
  paymentStatus: PaymentStatus;

  @Column({ name: 'PaymentDate', type: 'datetime', nullable: true })
  paymentDate: Date | null;

  @Column({
    name: 'ReferenceNumber',
    type: 'varchar',
    length: 100,
    unique: true,
    nullable: true,
  })
  referenceNumber: string | null;
}
