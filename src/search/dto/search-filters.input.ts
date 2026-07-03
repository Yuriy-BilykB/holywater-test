import { Field, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

import { BookGenre } from '../../book/book-genre.enum';

@InputType()
export class SearchFiltersInput {
  @Field(() => BookGenre, { nullable: true })
  @IsOptional()
  @IsEnum(BookGenre)
  genre?: BookGenre;

  @Field(() => Int, { nullable: true, description: 'Inclusive lower bound.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3000)
  publicationYearFrom?: number;

  @Field(() => Int, { nullable: true, description: 'Inclusive upper bound.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(3000)
  publicationYearTo?: number;
}
