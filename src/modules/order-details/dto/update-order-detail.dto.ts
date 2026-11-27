import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class UpdateOrderDetailDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  quantity: number;
}
