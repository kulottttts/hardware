import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { CustomerOrder } from '../orders/customer-order.entity';
import { Product } from '../products/product.entity';

@Entity({ name: 'OrderDetail' })
@Unique('UQ_OrderDetail_Order_Product', ['orderId', 'productId'])
export class OrderDetail {
  @PrimaryGeneratedColumn({ name: 'OrderDetailID', type: 'int' })
  orderDetailId: number;

  @Column({ name: 'OrderID', type: 'int' })
  orderId: number;

  @ManyToOne(() => CustomerOrder, (order) => order.orderDetails, {
    nullable: false,
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'OrderID', referencedColumnName: 'orderId' })
  order?: CustomerOrder;

  @Column({ name: 'ProductID', type: 'int' })
  productId: number;

  @ManyToOne(() => Product, (product) => product.orderDetails, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'ProductID', referencedColumnName: 'productId' })
  product?: Product;

  @Column({ name: 'Quantity', type: 'int' })
  quantity: number;

  @Column({
    name: 'UnitPrice',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  unitPrice: number;

  @Column({
    name: 'Subtotal',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  subtotal: number;
}
