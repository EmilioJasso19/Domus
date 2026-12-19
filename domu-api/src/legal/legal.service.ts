import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { documents, documentIds, type DocumentId } from './documents';
import { LegalAcceptance } from './legal-acceptance.entity';

@Injectable()
export class LegalService {
  constructor(
    @InjectRepository(LegalAcceptance)
    private readonly acceptances: Repository<LegalAcceptance>,
  ) {}

  async pending(userId: string): Promise<DocumentId | null> {
    const rows = await this.acceptances.find({
      select: { document: true },
      where: documentIds.map((document) => ({
        user_id: userId,
        document,
        version: documents[document].version,
      })),
    });
    return (
      documentIds.find(
        (id) =>
          !documents[id].published || !rows.some((row) => row.document === id),
      ) ?? null
    );
  }

  async accept(
    userId: string,
    document: DocumentId,
    version: string,
    pending: DocumentId | null,
  ) {
    const current = documents[document];
    if (!current.published || version !== current.version) {
      throw new ConflictException(
        'Esta versión no está disponible para aceptación.',
      );
    }
    if (document === 'terms' && pending === 'privacy') {
      throw new ConflictException(
        'Primero debes revisar el aviso de privacidad.',
      );
    }

    await this.acceptances
      .createQueryBuilder()
      .insert()
      .values({ user_id: userId, document, version })
      .orIgnore()
      .execute();
    return { pending_document: await this.pending(userId) };
  }
}
