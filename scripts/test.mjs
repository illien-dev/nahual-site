// Runs the tests with a clipboard of their own, so they do not touch the one of the person.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('../..', import.meta.url))
const { status } = spawnSync('cargo', ['xtask', 'isolated', 'npx', 'playwright', 'test', '-c', 'site/playwright.config.ts', ...process.argv.slice(2)], { cwd, stdio: 'inherit', shell: true })
process.exit(status ?? 1)
