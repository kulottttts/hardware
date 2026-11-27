import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { OrderDetail } from '../order-details/order-detail.entity';

@Entity({ name: 'Product' })
export class Product {
  @PrimaryGeneratedColumn({ name: 'ProductID', type: 'int' })
  productId: number;

  @Column({ name: 'ProductName', type: 'varchar', length: 100 })
  productName: string;

  @Column({ name: 'Category', type: 'varchar', length: 50 })
  category: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description: string | null;

  @Column({
    name: 'Price',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  price: number;

  @Column({ name: 'StockQuantity', type: 'int' })
  stockQuantity: number;

  @OneToMany(() => OrderDetail, (detail) => detail.product)
  orderDetails?: OrderDetail[];
}
