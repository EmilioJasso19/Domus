import { ConflictException, type ExecutionContext } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { LegalAcceptance } from './legal-acceptance.entity';
import { documents, type DocumentId } from './documents';
import { LegalService } from './legal.service';
import { JwtAuthGuard, SessionGuard } from '@/auth/guards/jwt-auth.guard';

jest.mock('./documents', () => ({
  documentIds: ['privacy', 'terms'],
  documents: {
    privacy: { published: true, version: 'p1' },
    terms: { published: true, version: 't1' },
  },
}));

describe('Aceptación de documentos', () => {
  type Receipt = Pick<LegalAcceptance, 'user_id' | 'document' | 'version'>;
  let rows: Receipt[];
  let service: LegalService;

  beforeEach(() => {
    rows = [];
    documents.privacy.published = true;
    documents.privacy.version = 'p1';
    documents.terms.version = 't1';
    service = new LegalService({
      find: ({ where }: { where: Receipt[] }) =>
        rows.filter((row) =>
          where.some(
            (w) =>
              w.user_id === row.user_id &&
              w.document === row.document &&
              w.version === row.version,
          ),
        ),
      createQueryBuilder: () => {
        let value: Receipt;
        return {
          insert() {
            return this;
          },
          values(v: Receipt) {
            value = v;
            return this;
          },
          orIgnore() {
            return this;
          },
          execute() {
            if (
              !rows.some(
                (r) =>
                  r.user_id === value.user_id &&
                  r.document === value.document &&
                  r.version === value.version,
              )
            )
              rows.push(value);
          },
        };
      },
    } as unknown as Repository<LegalAcceptance>);
  });

  it('retoma cada documento, admite reintentos y registra la versión por cuenta', async () => {
    expect(await service.pending('1')).toBe('privacy');
    await expect(service.accept('1', 'terms', 't1', 'privacy')).rejects.toThrow(
      ConflictException,
    );
    expect(await service.accept('1', 'privacy', 'p1', 'privacy')).toEqual({
      pending_document: 'terms',
    });
    expect(await service.accept('1', 'privacy', 'p1', 'terms')).toEqual({
      pending_document: 'terms',
    });
    await service.accept('1', 'terms', 't1', 'terms');
    expect(rows).toHaveLength(2);
    expect(await service.pending('1')).toBeNull();
    expect(await service.pending('2')).toBe('privacy');
    documents.terms.version = 't2';
    expect(await service.pending('1')).toBe('terms');
    await expect(service.accept('1', 'terms', 't1', 'terms')).rejects.toThrow(
      ConflictException,
    );
    documents.privacy.version = 'p2';
    expect(await service.pending('1')).toBe('privacy');
  });

  it('impide aceptar un borrador incluso con la versión correcta', async () => {
    documents.privacy.published = false;
    await expect(
      service.accept('1', 'privacy', 'p1', 'privacy'),
    ).rejects.toThrow(ConflictException);
    expect(rows).toHaveLength(0);
  });

  it.each<[DocumentId | null, boolean]>([
    ['privacy', false],
    ['terms', false],
    [null, true],
  ])(
    'protege las rutas de la app según el estado %s',
    async (pending_document, allowed) => {
      const spy = jest
        .spyOn(SessionGuard.prototype, 'canActivate')
        .mockResolvedValue(true);
      const context = {
        switchToHttp: () => ({
          getRequest: () => ({ user: { pending_document } }),
        }),
      };
      try {
        const result = new JwtAuthGuard().canActivate(
          context as ExecutionContext,
        );
        if (allowed) await expect(result).resolves.toBe(true);
        else
          await expect(result).rejects.toMatchObject({
            response: { code: 'LEGAL_ACCEPTANCE_REQUIRED', pending_document },
          });
      } finally {
        spy.mockRestore();
      }
    },
  );
});
