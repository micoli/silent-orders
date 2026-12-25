import { execFileSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { nextTag } from './tag.ts'

const tags = execFileSync('git', ['tag', '--list'], { encoding: 'utf8' }).split('\n').filter(Boolean)
console.log(nextTag(tags, new Date(), (count) => randomInt(count)))
