import { fork } from 'node:child_process'
import { join } from 'node:path'

// Two by default: more of them saturate a computer someone works on.
const WORKERS = Number(process.env.WORKERS ?? 2)

export const openPool = () => {
  const tasks = []
  const idle = []
  const asked = new Map()
  let last = 0
  const pump = () => {
    while (tasks.length && idle.length) idle.pop().send(tasks.shift())
  }
  const workers = Array.from({ length: WORKERS }, () => {
    const worker = fork(join(import.meta.dirname, 'worker.mjs'))
    worker.on('message', ({ key, result }) => {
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
    return worker
  })
  const play = (task) =>
    new Promise((settle) => {
      asked.set(++last, settle)
      tasks.push({ ...task, key: last })
      pump()
    })
  return { play, close: () => workers.forEach((worker) => worker.disconnect()) }
}
