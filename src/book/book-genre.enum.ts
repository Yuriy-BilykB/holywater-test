import { registerEnumType } from '@nestjs/graphql';

export enum BookGenre {
  Fiction = 'Fiction',
  NonFiction = 'Non-Fiction',
  Fantasy = 'Fantasy',
  ScienceFiction = 'Science-Fiction',
  Mystery = 'Mystery',
  Thriller = 'Thriller',
  Romance = 'Romance',
  Horror = 'Horror',
  Biography = 'Biography',
  History = 'History',
  Poetry = 'Poetry',
  Children = 'Children',
}

registerEnumType(BookGenre, {
  name: 'BookGenre',
  description: 'Genre of a book.',
});
