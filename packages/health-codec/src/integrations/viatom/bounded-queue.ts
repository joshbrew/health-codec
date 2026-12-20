import { ViatomError } from "./types.js";
import { viatomBound } from "./codec.js";
/** One bounded O(1) native FIFO. No overwrite,shift-copy or background drain. */
export function createViatomQueue<T>(capacity: number) {
  const slots = new Array<T | undefined>(viatomBound(capacity, 1, 65536));
  let head = 0,
    size = 0;
  return {
    get size() {
      return size;
    },
    push(value: T) {
      if (size === capacity) throw new ViatomError("capacity");
      slots[(head + size++) % capacity] = value;
    },
    shift(): T | null {
      if (!size) return null;
      const value = slots[head]!;
      slots[head] = undefined;
      head = (head + 1) % capacity;
      size--;
      return value;
    },
    clear() {
      const discarded = size;
      slots.fill(undefined);
      head = 0;
      size = 0;
      return discarded;
    },
  };
}
