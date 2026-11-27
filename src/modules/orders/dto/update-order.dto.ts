import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { OrderStatus } from '../../../common/enums/order-status.enum';
import { Trim } from '../../../common/transformers/trim.transformer';

export class UpdateOrderDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  orderStatus?: OrderStatus;

  @IsOptional()
  @Trim()
  @IsString()
  @MinLength(5)
  @MaxLength(255)
  deliveryAddress?: string;
}
