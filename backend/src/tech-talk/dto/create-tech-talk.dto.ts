import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateTechTalkDto {
  @ApiProperty({ example: 'Why Rust is the Future of Systems Programming' })
  @IsString()
  @IsNotEmpty({ message: 'Title is required' })
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 'Rust offers memory safety without garbage collection...' })
  @IsString()
  @IsNotEmpty({ message: 'Content is required' })
  @MaxLength(100000)
  content: string;

  @ApiPropertyOptional({ example: ['Rust', 'Systems Programming', 'Performance'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ enum: ['draft', 'published'], default: 'published' })
  @IsOptional()
  @IsEnum(['draft', 'published'])
  status?: 'draft' | 'published';
}
