// A binary heap that gives back the item with the lowest cost.
export class Heap {
  private readonly items: number[] = []
  private readonly costs: number[] = []

  get size(): number {
    return this.items.length
  }

  push(item: number, cost: number): void {
    let at = this.items.length
    this.items.push(item)
    this.costs.push(cost)
    while (at > 0) {
      const parent = (at - 1) >> 1
      if (this.costs[parent]! <= this.costs[at]!) return
      this.swap(at, parent)
      at = parent
    }
  }

  pop(): number | undefined {
    const [first] = this.items
    this.swap(0, this.items.length - 1)
    this.items.pop()
    this.costs.pop()
    for (let at = 0; ; ) {
      const [left, right] = [at * 2 + 1, at * 2 + 2]
      let lowest = at
      if (left < this.items.length && this.costs[left]! < this.costs[lowest]!) lowest = left
      if (right < this.items.length && this.costs[right]! < this.costs[lowest]!) lowest = right
      if (lowest === at) return first
      this.swap(at, lowest)
      at = lowest
    }
  }

  private swap(a: number, b: number): void {
    if (a === b || !this.items.length) return
    ;[this.items[a], this.items[b]] = [this.items[b]!, this.items[a]!]
    ;[this.costs[a], this.costs[b]] = [this.costs[b]!, this.costs[a]!]
  }
}
