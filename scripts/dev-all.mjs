import { spawn } from 'node:child_process'
import net from 'node:net'
import os from 'node:os'

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.once('error', () => resolve(false))
    server.once('listening', () => {
      server.close(() => resolve(true))
    })
    server.listen(port, '0.0.0.0')
  })
}

async function findFreePort(preferredPorts) {
  for (const port of preferredPorts) {
    if (await isPortFree(port)) return port
  }
  return 0
}

const apiPort = await findFreePort([3005, 3006, 3007, 3008, 3009, 3010])
console.log(`[dev-all] Using dedicated API_PORT=${apiPort} (avoids port 3001 conflicts)`)

const env = {
  ...process.env,
  API_PORT: String(apiPort),
  VITE_API_BASE_URL: `http://localhost:${apiPort}/api`
}
delete env.ELECTRON_RUN_AS_NODE

const child = spawn(os.platform() === 'win32' ? 'npx.cmd' : 'npx', ['electron-vite', 'dev'], {
  stdio: 'inherit',
  env,
  shell: os.platform() === 'win32'
})

child.on('exit', (code) => process.exit(code ?? 0))
