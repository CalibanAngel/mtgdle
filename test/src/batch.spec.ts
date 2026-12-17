import { Readable } from 'node:stream';

import { verifyAdminPassword } from '../../packages/api/src/auth/admin-password';
import { BatchService } from '../../packages/api/src/batches/batch.service';

describe('Nest batch operations', () => {
  const db = { synchronize: jest.fn() };
  const bulk = { downloadDefaultCards: jest.fn() };
  const importer = { importAll: jest.fn() };
  const catalogue = { prepare: jest.fn() };
  const batch = new BatchService(
    db as never,
    bulk as never,
    importer as never,
    catalogue as never,
  );

  beforeEach(() => {
    jest.resetAllMocks();
  });

  afterEach(() => jest.restoreAllMocks());

  function provideInput(chunks: Buffer[]) {
    const stream = Readable.from(chunks, { objectMode: false });

    jest
      .spyOn(process, 'stdin', 'get')
      .mockReturnValue(stream as typeof process.stdin);
  }

  it('should synchronize registered TypeORM models when the development schema batch runs', async () => {
    await batch.run('database:sync');
    expect(db.synchronize).toHaveBeenCalledWith(false);
  });
  it('should use the existing bulk import service when the import batch runs', async () => {
    importer.importAll.mockResolvedValue({
      cards: { totalItems: 500 },
      playableCards: { inserted: [] },
    });
    await batch.run('scryfall:import');
    expect(importer.importAll).toHaveBeenCalledWith(true, true);
  });
  it('should use the Scryfall service when the download batch runs', async () => {
    await batch.run('scryfall:download');
    expect(bulk.downloadDefaultCards).toHaveBeenCalledTimes(1);
  });
  it('should preserve check-only mode when preparing the catalogue', async () => {
    await batch.run('classic:prepare', true);
    expect(catalogue.prepare).toHaveBeenCalledWith(true);
  });

  it('should print only a usable hash when a UTF-8 password arrives in chunks followed by a Windows newline', async () => {
    const password = 'mtgdle-é-fixture-password';
    const input = Buffer.from(`${password}\r\n`);
    const splitAt = input.indexOf(Buffer.from('é')) + 1;
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);

    provideInput([input.subarray(0, splitAt), input.subarray(splitAt)]);

    await batch.run('admin:password');

    const output = log.mock.lastCall?.[0] as string;
    const match =
      /^ADMIN_PASSWORD_HASH='(scrypt\$[a-f0-9]{32}\$[a-f0-9]{128})'$/.exec(
        output,
      );

    expect(log).toHaveBeenCalledTimes(1);
    expect(match).not.toBeNull();
    expect(output).not.toContain(password);
    await expect(verifyAdminPassword(password, match![1])).resolves.toBe(true);
  });

  it('should reject excessive input without printing a hash when preparing an admin password', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);

    provideInput([Buffer.alloc(259, 'x')]);

    await expect(batch.run('admin:password')).rejects.toThrow(
      'Password is too long.',
    );
    expect(log).not.toHaveBeenCalled();
  });
});
