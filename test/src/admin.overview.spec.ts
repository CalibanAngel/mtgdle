import { AdminService } from '../../packages/api/src/api/admin/admin.service';

describe('Administrative overview', () => {
  const statistics = jest.fn();
  const health = {
    isDatabaseAlive: jest.fn(),
    isScryfallAlive: jest.fn(),
  };
  let service: AdminService;

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-01-01T12:00:00Z') });
    jest.resetAllMocks();
    health.isDatabaseAlive.mockResolvedValue({ database: { status: 'up' } });
    health.isScryfallAlive.mockResolvedValue({ scryfall: { status: 'up' } });
    service = new AdminService(
      { statistics } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      health as never,
    );
  });

  afterEach(() => jest.useRealTimers());

  it.each([
    {
      days: 7,
      now: '2026-03-29T22:00:00Z',
      since: '2026-03-24',
      until: '2026-03-30',
    },
    {
      days: 30,
      now: '2026-01-01T22:59:59Z',
      since: '2025-12-03',
      until: '2026-01-01',
    },
    {
      days: 90,
      now: '2026-01-01T23:00:00Z',
      since: '2025-10-05',
      until: '2026-01-02',
    },
  ])(
    'should include the current Paris day when $days days of statistics are requested',
    async ({ days, now, since, until }) => {
      const repositoryResult = {
        days: [],
        distribution: [{ guesses: 3, count: 2 }],
      };

      jest.setSystemTime(new Date(now));
      statistics.mockResolvedValue(repositoryResult);

      await expect(service.statistics(days)).resolves.toEqual({
        since,
        until,
        ...repositoryResult,
      });
      expect(statistics).toHaveBeenCalledWith(since, until);
    },
  );

  it('should report both dependencies available when their probes are up', async () => {
    await expect(service.health()).resolves.toEqual({
      database: 'up',
      scryfall: 'up',
      checkedAt: '2026-01-01T12:00:00.000Z',
    });
  });

  it('should still report Scryfall available when the database probe fails', async () => {
    health.isDatabaseAlive.mockRejectedValue(new Error('database unavailable'));

    await expect(service.health()).resolves.toMatchObject({
      database: 'down',
      scryfall: 'up',
    });
  });

  it('should still report the database available when Scryfall reports downtime', async () => {
    health.isScryfallAlive.mockResolvedValue({ scryfall: { status: 'down' } });

    await expect(service.health()).resolves.toMatchObject({
      database: 'up',
      scryfall: 'down',
    });
  });
});
