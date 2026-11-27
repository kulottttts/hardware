import { Exclude } from 'class-transformer';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { CustomerOrder } from '../orders/customer-order.entity';

@Entity({ name: 'Customer' })
export class Customer {
  @PrimaryGeneratedColumn({ name: 'CustomerID', type: 'int' })
  customerId: number;

  @Column({ name: 'FirstName', type: 'varchar', length: 50 })
  firstName: string;

  @Column({ name: 'LastName', type: 'varchar', length: 50 })
  lastName: string;

  @Column({ name: 'Email', type: 'varchar', length: 100, unique: true })
  email: string;

  @Exclude()
  @Column({ name: 'PasswordHash', type: 'varchar', length: 255 })
  passwordHash: string;

  @Column({ name: 'PhoneNumber', type: 'varchar', length: 20, nullable: true })
  phoneNumber: string | null;

  @Column({ name: 'Address', type: 'varchar', length: 255, nullable: true })
  address: string | null;

  @OneToMany(() => CustomerOrder, (order) => order.customer)
  orders?: CustomerOrder[];
}
