import { Args, Query, Resolver } from '@nestjs/graphql';

import { SearchInput } from './dto/search.input';
import { SearchResult } from './models/search-result.model';
import { SearchService } from './search.service';

@Resolver(() => SearchResult)
export class SearchResolver {
  constructor(private readonly searchService: SearchService) {}

  @Query(() => SearchResult)
  search(@Args('input') input: SearchInput): Promise<SearchResult> {
    return this.searchService.search(input);
  }
}
