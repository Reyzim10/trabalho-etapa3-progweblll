import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/config.js';

const emptyDatabase = () => ({ users: [], appointments: [] });

class JsonDatabase {
  #queue = Promise.resolve();

  #runExclusive(operation) {
    const result = this.#queue.then(operation);
    this.#queue = result.then(() => undefined, () => undefined);
    return result;
  }

  async #load() {
    try {
      return JSON.parse(await readFile(config.dataFile, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }

      await mkdir(path.dirname(config.dataFile), { recursive: true });
      return emptyDatabase();
    }
  }

  async read(operation) {
    return this.#runExclusive(async () => operation(await this.#load()));
  }

  async update(operation) {
    return this.#runExclusive(async () => {
      const database = await this.#load();
      const result = await operation(database);
      await mkdir(path.dirname(config.dataFile), { recursive: true });
      const temporaryFile = `${config.dataFile}.${process.pid}.${Date.now()}.tmp`;
      await writeFile(temporaryFile, `${JSON.stringify(database, null, 2)}\n`, 'utf8');
      await rename(temporaryFile, config.dataFile);
      return result;
    });
  }
}

export const jsonDatabase = new JsonDatabase();
