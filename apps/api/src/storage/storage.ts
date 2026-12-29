/** Where event photos are kept. Swap the implementation to use another service. */
export interface Storage {
  /** Saves a file and returns the address it can be viewed at. */
  save(key: string, content: Buffer): Promise<string>;
  /** Removes a file. Succeeds if it is already gone. */
  remove(key: string): Promise<void>;
}
