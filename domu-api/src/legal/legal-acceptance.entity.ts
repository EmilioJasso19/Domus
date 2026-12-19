import {
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '@/users/entities/user.entity';
import type { DocumentId } from './documents';

@Entity('legal_acceptances')
export class LegalAcceptance {
  @PrimaryColumn('bigint')
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @PrimaryColumn('varchar', { length: 16 })
  document!: DocumentId;

  @PrimaryColumn('varchar', { length: 64 })
  version!: string;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  accepted_at!: Date;
}
