import { IsBoolean, IsIn, IsNotEmpty, IsString } from 'class-validator';

export class AcceptLegalDto {
  @IsBoolean()
  @IsIn([true])
  ageConfirmed!: true;

  @IsString()
  @IsNotEmpty()
  termsVersion!: string;

  @IsString()
  @IsNotEmpty()
  privacyVersion!: string;

  @IsIn(['en', 'uk'])
  language!: 'en' | 'uk';

  @IsIn(['web', 'android', 'ios'])
  source!: 'web' | 'android' | 'ios';
}
