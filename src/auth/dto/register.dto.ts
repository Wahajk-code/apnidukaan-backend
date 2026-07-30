import { IsEmail, IsIn, MinLength } from 'class-validator';

export class RegisterDto {
  @MinLength(1)
  name!: string;

  @IsEmail()
  email!: string;

  @MinLength(8)
  password!: string;

  @IsIn(['buyer', 'seller'])
  role!: 'buyer' | 'seller';
}
