import Dexie from 'dexie';
import { expect, it } from 'vitest';
import { ObligoDatabase } from '@/db/db';
import { parseBackup } from '@/services/backupValidation';
import { backupFixture } from './fixtures/backup';

it('migrates legacy amounts once and preserves their meaning on reopen', async () => {
  const name = 'sign-migration-test';
  await Dexie.delete(name);
  const old = new Dexie(name);
  old
    .version(1)
    .stores({
      categories: 'id,name',
      obligations: 'id,categoryId,dueDay,priority',
      statuses: 'id,obligationId,&[obligationId+year+month],status',
      settings: 'id',
    });
  await old
    .table('statuses')
    .bulkAdd([
      { id: 'expense', amount: 40 },
      { id: 'income', amount: -50 },
      { id: 'blank' },
      { id: 'zero', amount: 0 },
    ]);
  old.close();
  const updated = new ObligoDatabase(name);
  try {
    await updated.open();
    expect((await updated.statuses.get('expense'))?.amount).toBe(-40);
    expect((await updated.statuses.get('income'))?.amount).toBe(50);
    expect((await updated.statuses.get('blank'))?.amount).toBeUndefined();
    expect((await updated.statuses.get('zero'))?.amount).toBe(0);
    updated.close();
    await updated.open();
    expect((await updated.statuses.get('expense'))?.amount).toBe(-40);
  } finally {
    updated.close();
    await Dexie.delete(name);
  }
});

it.each([1, 2, 3])(
  'imports backup schema %s with the correct sign convention',
  (schemaVersion) => {
    const fixture = backupFixture();
    const input = {
      ...fixture,
      schemaVersion,
      data: {
        ...fixture.data,
        statuses: [
          { ...fixture.data.statuses[0], amount: 40, currency: 'PKR' },
        ],
      },
    };
    expect(parseBackup(JSON.stringify(input)).data.statuses[0].amount).toBe(
      schemaVersion === 3 ? 40 : -40,
    );
  },
);
