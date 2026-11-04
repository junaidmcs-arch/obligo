import Dexie, { type Table } from 'dexie';
import type {
  Category,
  Obligation,
  ObligationStatus,
  UserSettings,
} from '@/models/types';
export class ObligoDatabase extends Dexie {
  categories!: Table<Category, string>;
  obligations!: Table<Obligation, string>;
  statuses!: Table<ObligationStatus, string>;
  settings!: Table<UserSettings, string>;
  constructor(name = 'ObligoDB') {
    super(name);
    // Boolean isActive cannot be an IndexedDB index; filter the small local collection.
    this.version(1).stores({
      categories: 'id,name',
      obligations: 'id,categoryId,dueDay,priority',
      statuses: 'id,obligationId,&[obligationId+year+month],status',
      settings: 'id',
    });
    this.version(2)
      .stores({})
      .upgrade(async (transaction) => {
        await transaction
          .table<ObligationStatus, string>('statuses')
          .toCollection()
          .modify((record) => {
            if (record.amount !== undefined && record.amount !== 0)
              record.amount = -record.amount;
          });
      });
  }
}
export const db = new ObligoDatabase();
