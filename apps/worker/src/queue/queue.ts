import { EventEmitter } from 'events';

export interface Job<T = unknown> {
  id: string;
  name: string;
  data: T;
  attemptsMade: number;
}

type Processor<T> = (job: Job<T>) => Promise<void>;

let jobIdCounter = 0;

export class Queue<T = unknown> {
  readonly name: string;
  private pending: Job<T>[] = [];
  private processors: Processor<T>[] = [];
  private emitter = new EventEmitter();
  private processing = false;

  constructor(name: string) {
    this.name = name;
  }

  async add(jobName: string, data: T): Promise<Job<T>> {
    const job: Job<T> = {
      id: String(++jobIdCounter),
      name: jobName,
      data,
      attemptsMade: 0,
    };
    this.pending.push(job);
    setImmediate(() => this.drain());
    return job;
  }

  private async drain(): Promise<void> {
    if (this.processing || this.pending.length === 0 || this.processors.length === 0) return;
    this.processing = true;
    try {
      while (this.pending.length > 0) {
        const job = this.pending.shift()!;
        job.attemptsMade++;
        for (const processor of this.processors) {
          try {
            await processor(job);
            this.emitter.emit('completed', job);
          } catch (err) {
            this.emitter.emit('failed', job, err);
          }
        }
      }
    } finally {
      this.processing = false;
    }
  }

  process(processor: Processor<T>): void {
    this.processors.push(processor);
  }

  on(event: 'completed', listener: (job: Job<T>) => void): this;
  on(event: 'failed', listener: (job: Job<T>, err: unknown) => void): this;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(event: string, listener: (...args: any[]) => void): this {
    this.emitter.on(event, listener);
    return this;
  }
}
