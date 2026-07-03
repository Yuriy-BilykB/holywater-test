import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Author } from '../author/author.entity';
import { BookGenre } from './book-genre.enum';

@ObjectType()
@Entity('book')
export class Book {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Index()
  @Column()
  title: string;

  @Field(() => String, { nullable: true })
  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Field(() => BookGenre)
  @Index()
  @Column({ type: 'enum', enum: BookGenre })
  genre: BookGenre;

  @Field(() => Int)
  @Index()
  @Column({ type: 'int' })
  publicationYear: number;

  @Field(() => Author, { description: 'Author who wrote this book.' })
  @ManyToOne(() => Author, (author) => author.books, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({ name: 'authorId' })
  author: Author;

  @Field(() => ID)
  @Index()
  @Column({ type: 'uuid' })
  authorId: string;

  @Field()
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Field()
  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
