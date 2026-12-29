import { fork } from 'node:child_process'
import { join } from 'node:path'

// Two by default: more of them saturate a computer someone works on.
const WORKERS = Number(process.env.WORKERS ?? 2)

export const openPool = () => {
  const tasks = []
  const idle = []
  const asked = new Map()
  const running = new Map()
  const workers = new Set()
  let last = 0
  const pump = () => {
    while (tasks.length && idle.length) {
      const task = tasks.shift()
      const worker = idle.pop()
      running.set(task.key, worker)
      worker.send(task)
    }
  }
  const spawn = () => {
    const worker = fork(join(import.meta.dirname, 'worker.mjs'))
    workers.add(worker)
    worker.on('message', ({ key, result }) => {
      if (!workers.has(worker)) return
      running.delete(key)
      idle.push(worker)
      asked.get(key)?.(result)
      asked.delete(key)
      pump()
    })
    worker.on('exit', (code) => {
      if (!code) return
      console.error('A worker stopped')
      process.exit(1)
    })
  }
  // A game cannot be interrupted: its worker is stopped and another takes its place.
  const drop = (key) => {
    const settle = asked.get(key)
    if (!settle) return
    asked.delete(key)
    const worker = running.get(key)
    if (worker) {
      running.delete(key)
      workers.delete(worker)
      worker.kill()
      spawn()
    } else
      tasks.splice(
        tasks.findIndex((task) => task.key === key),
        1,
      )
    settle(null)
  }
  // Null when `signal` aborts before the game ends.
  const play = (task, { signal } = {}) => {
    if (signal?.aborted) return Promise.resolve(null)
    return new Promise((settle) => {
      const key = ++last
      asked.set(key, settle)
      tasks.push({ ...task, key })
      signal?.addEventListener('abort', () => drop(key), { once: true })
      pump()
    })
  }
  for (let i = 0; i < WORKERS; i++) spawn()
  return { play, close: () => workers.forEach((worker) => worker.kill()) }
}
