import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class CreateOrderDetailDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orderId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  quantity: number;
}
