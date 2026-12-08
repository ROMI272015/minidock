import express, { type Response } from 'express'
import {
  ContainerNotFoundError,
  ContainerStateConflictError,
  DockerCommandError,
  DockerEngineUnavailableError,
  InvalidContainerIdError,
  listContainers,
  startContainer,
  stopContainer,
} from './services/dockerService.js'

const app = express()
const port = Number(process.env.PORT ?? 3000)

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' })
})

app.get('/api/containers', async (_request, response) => {
  try {
    response.json(await listContainers())
  } catch (error) {
    if (error instanceof DockerEngineUnavailableError) {
      response.status(503).json({ error: 'Docker Engine is unavailable' })
      return
    }

    response.status(500).json({ error: 'Unable to list containers' })
  }
})

async function handleContainerAction(
  action: 'start' | 'stop',
  id: string,
  response: Response,
): Promise<void> {
  try {
    if (action === 'start') {
      await startContainer(id)
    } else {
      await stopContainer(id)
    }

    response.json({
      id,
      action,
      message: `Container ${action === 'start' ? 'started' : 'stopped'} successfully`,
    })
  } catch (error) {
    if (error instanceof InvalidContainerIdError) {
      response.status(400).json({ error: error.message })
    } else if (error instanceof ContainerNotFoundError) {
      response.status(404).json({ error: error.message })
    } else if (error instanceof ContainerStateConflictError) {
      response.status(409).json({ error: error.message })
    } else if (error instanceof DockerEngineUnavailableError) {
      response.status(503).json({ error: 'Docker Engine is unavailable' })
    } else if (error instanceof DockerCommandError) {
      response.status(502).json({ error: error.message })
    } else {
      response.status(500).json({ error: 'Unable to change container state' })
    }
  }
}

app.post('/api/containers/:id/start', (request, response) => {
  void handleContainerAction('start', request.params.id, response)
})

app.post('/api/containers/:id/stop', (request, response) => {
  void handleContainerAction('stop', request.params.id, response)
})

app.listen(port, '127.0.0.1', () => {
  console.log(`MiniDock API listening on http://localhost:${port}`)
})
