import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

/**
 * Armazenamento simples em arquivo JSON (adequado para poucos milhares de
 * inscrições). Para escala maior, troque por um banco (SQLite, Postgres,
 * Firestore...) mantendo a mesma interface.
 *
 * Guarda apenas: id da instalação, endpoint + chaves da inscrição, fuso,
 * horário e a data do último envio. Nenhum dado pessoal.
 */
export class JsonStore {
  #file;
  #data = new Map();
  #queue = Promise.resolve();

  constructor(file) {
    this.#file = file;
  }

  async load() {
    try {
      const raw = JSON.parse(await readFile(this.#file, 'utf8'));
      this.#data = new Map(Object.entries(raw));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  all() {
    return [...this.#data.entries()].map(([id, value]) => ({ id, ...value }));
  }

  get(id) {
    return this.#data.get(id);
  }

  /** Insere/atualiza por id; remove outros registros com o mesmo endpoint (duplicidade). */
  async upsert(id, value) {
    for (const [otherId, other] of this.#data) {
      if (otherId !== id && other.endpoint === value.endpoint) this.#data.delete(otherId);
    }
    const previous = this.#data.get(id);
    const now = new Date().toISOString();
    // Mudou o horário ou o fuso → permite novo envio hoje, se ainda não passou.
    const scheduleChanged =
      previous &&
      (previous.hour !== value.hour ||
        previous.minute !== value.minute ||
        previous.timezone !== value.timezone);
    this.#data.set(id, {
      ...value,
      lastSentDate: scheduleChanged ? null : (previous?.lastSentDate ?? null),
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
    });
    await this.#persist();
  }

  async patch(id, partial) {
    const current = this.#data.get(id);
    if (!current) return;
    this.#data.set(id, { ...current, ...partial });
    await this.#persist();
  }

  async delete(id) {
    if (this.#data.delete(id)) await this.#persist();
  }

  #persist() {
    // Escritas serializadas e atômicas (arquivo temporário + rename).
    this.#queue = this.#queue.then(async () => {
      await mkdir(dirname(this.#file), { recursive: true });
      const tmp = `${this.#file}.tmp`;
      await writeFile(tmp, JSON.stringify(Object.fromEntries(this.#data), null, 2));
      await rename(tmp, this.#file);
    });
    return this.#queue;
  }
}
