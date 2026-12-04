import { IsString, IsUrl } from 'class-validator';

export class CreateLinkDto {
  @IsString()
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  originalUrl: string;
}
