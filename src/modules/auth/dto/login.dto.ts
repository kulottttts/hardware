import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ToLowerCase } from '../../../common/transformers/trim.transformer';

export class LoginDto {
  @ToLowerCase()
  @IsEmail()
  @MaxLength(100)
  email: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  password: string;
}
