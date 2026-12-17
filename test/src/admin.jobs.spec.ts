import { Logger } from '@nestjs/common';
import { of } from 'rxjs';

import type { AdminJobRequestDto } from '../../packages/api/src/api/admin/admin.dto';
import { AdminService } from '../../packages/api/src/api/admin/admin.service';

describe('Administrative jobs', () => {
  const prepare = jest.fn();
  const bulk = { downloadDefaultCards: jest.fn() };
  const importer = { importAll: jest.fn() };
  const cards = {
    importAllFromScryfall: jest.fn(),
    createFromScryfallId: jest.fn(),
  };
  const sets = { importScryfallSetToDatabase: jest.fn() };
  const playable = {
    insertAutomaticCards: jest.fn(),
    insertManualCards: jest.fn(),
  };
  let service: AdminService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new AdminService(
      {} as never,
      { prepare } as never,
      bulk as never,
      importer as never,
      cards as never,
      sets as never,
      playable as never,
      {} as never,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  const finished = () => new Promise((resolve) => setImmediate(resolve));

  it('should reuse the catalogue service in check mode when a verification job runs', async () => {
    prepare.mockResolvedValue({ cards: 42, selectedNames: 50 });
    expect(service.start({ operation: 'catalogue:check' }).status).toBe(
      'running',
    );
    await finished();
    expect(prepare).toHaveBeenCalledWith(true);
    expect(service.jobs()[0]).toMatchObject({
      status: 'succeeded',
      error: null,
    });
    expect(service.jobs()[0].result).toContain('42');
  });
  it('should prevent a second job when another operation is running', async () => {
    let resolve: (value: object) => void;

    prepare.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    service.start({ operation: 'catalogue:prepare' });
    expect(() => service.start({ operation: 'catalogue:check' })).toThrow(
      'déjà en cours',
    );
    await finished();
    resolve!({ cards: 1 });
    await finished();
    expect(service.jobs()[0].status).toBe('succeeded');
  });
  it('should retain a safe error message when an existing service fails', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    prepare.mockRejectedValue(new Error('private-database-detail'));
    service.start({ operation: 'catalogue:prepare' });
    await finished();
    expect(service.jobs()[0].status).toBe('failed');
    expect(service.jobs()[0].error).not.toContain('private-database-detail');
  });
  it('should reuse the full importer with local data when the import job runs', async () => {
    importer.importAll.mockResolvedValue({ cards: { totalItems: 100 } });
    service.start({ operation: 'scryfall:import' });
    await finished();
    expect(importer.importAll).toHaveBeenCalledWith(true, true);
  });

  const importId = 'c26106dd-65d4-43c2-b897-923d43d7219b';
  const success = Promise.resolve('ok');

  it.each([
    {
      input: { operation: 'scryfall:download' },
      handler: bulk.downloadDefaultCards,
      args: [],
      result: success,
    },
    {
      input: { operation: 'sets:import' },
      handler: sets.importScryfallSetToDatabase,
      args: [true],
      result: of('ok'),
    },
    {
      input: { operation: 'cards:import' },
      handler: cards.importAllFromScryfall,
      args: [true],
      result: success,
    },
    {
      input: { operation: 'card:import', cardId: importId },
      handler: cards.createFromScryfallId,
      args: [importId],
      result: success,
    },
    {
      input: { operation: 'playable:automatic' },
      handler: playable.insertAutomaticCards,
      args: [],
      result: success,
    },
    {
      input: {
        operation: 'playable:manual',
        names: [' Sol Ring ', ' ', 'Arcane Signet'],
      },
      handler: playable.insertManualCards,
      args: [['Sol Ring', 'Arcane Signet']],
      result: success,
    },
  ] satisfies Array<{
    input: AdminJobRequestDto;
    handler: jest.Mock;
    args: unknown[];
    result: unknown;
  }>)(
    'should call the corresponding service when $input.operation runs',
    async ({ input, handler, args, result }) => {
      handler.mockReturnValue(result);

      const job = service.start(input);

      await finished();

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(...args);
      expect(service.jobs()[0]).toMatchObject({
        id: job.id,
        status: 'succeeded',
        result: 'ok',
      });
    },
  );

  it.each([
    {
      input: { operation: 'card:import' },
      message: 'Un identifiant Scryfall est requis.',
      handler: cards.createFromScryfallId,
    },
    {
      input: { operation: 'playable:manual', names: [' ', '\t'] },
      message: 'Indique au moins un nom de carte.',
      handler: playable.insertManualCards,
    },
  ] satisfies Array<{
    input: AdminJobRequestDto;
    message: string;
    handler: jest.Mock;
  }>)(
    'should reject the job when $input.operation lacks usable input',
    async ({ input, message, handler }) => {
      expect(() => service.start(input)).toThrow(message);
      await finished();

      expect(service.jobs()).toEqual([]);
      expect(handler).not.toHaveBeenCalled();
    },
  );

  it('should accept another job when the previous operation has failed', async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    prepare
      .mockRejectedValueOnce(new Error('test failure'))
      .mockResolvedValueOnce('ok');

    const failed = service.start({ operation: 'catalogue:prepare' });

    await finished();
    const next = service.start({ operation: 'catalogue:check' });

    await finished();

    expect(service.jobs()).toMatchObject([
      { id: next.id, status: 'succeeded' },
      { id: failed.id, status: 'failed', finishedAt: expect.any(String) },
    ]);
  });

  it('should keep the twenty newest jobs when a twenty-first job is recorded', async () => {
    prepare.mockResolvedValue('ok');
    const started: string[] = [];

    for (let count = 0; count < 21; count++) {
      const { id } = service.start({ operation: 'catalogue:check' });

      started.push(id);
      await finished();
    }

    expect(service.jobs().map(({ id }) => id)).toEqual(
      started.slice(1).reverse(),
    );
  });
});
