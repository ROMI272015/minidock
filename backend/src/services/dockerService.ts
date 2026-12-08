import { execFile } from 'node:child_process'

interface DockerCliContainer {
  ID?: unknown
  Names?: unknown
  Image?: unknown
  Status?: unknown
  Ports?: unknown
}

export interface ContainerSummary {
  id: string
  name: string
  image: string
  status: string
  publishedPorts: string[]
}

export class DockerEngineUnavailableError extends Error {
  constructor() {
    super('Docker CLI could not retrieve the container list')
    this.name = 'DockerEngineUnavailableError'
  }
}

export class InvalidContainerIdError extends Error {
  constructor() {
    super('Container ID must be a full 64-character hexadecimal ID')
    this.name = 'InvalidContainerIdError'
  }
}

export class ContainerNotFoundError extends Error {
  constructor() {
    super('Container not found')
    this.name = 'ContainerNotFoundError'
  }
}

export class ContainerStateConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ContainerStateConflictError'
  }
}

export class DockerCommandError extends Error {
  constructor() {
    super('Docker could not complete the container operation')
    this.name = 'DockerCommandError'
  }
}

function runDocker(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'docker',
      args,
      { encoding: 'utf8', timeout: 10_000, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          const errorText = stderr.toLowerCase()
          if (error.code === 'ENOENT' || /cannot connect to the docker daemon|error during connect|permission denied while trying to connect/.test(errorText)) {
            reject(new DockerEngineUnavailableError())
          } else if (/no such container/.test(errorText)) {
            reject(new ContainerNotFoundError())
          } else if (/is already running/.test(errorText)) {
            reject(new ContainerStateConflictError('Container is already running'))
          } else if (/is not running/.test(errorText)) {
            reject(new ContainerStateConflictError('Container is not running'))
          } else {
            reject(new DockerCommandError())
          }
          return
        }

        resolve(stdout)
      },
    )
  })
}

function validateContainerId(id: string): void {
  if (!/^[a-fA-F0-9]{64}$/.test(id)) {
    throw new InvalidContainerIdError()
  }
}

async function changeContainerState(action: 'start' | 'stop', id: string): Promise<void> {
  validateContainerId(id)
  await runDocker([action, id])
}

export function startContainer(id: string): Promise<void> {
  return changeContainerState('start', id)
}

export function stopContainer(id: string): Promise<void> {
  return changeContainerState('stop', id)
}

function toContainerSummary(line: string): ContainerSummary {
  const row = JSON.parse(line) as DockerCliContainer
  if (
    typeof row.ID !== 'string' ||
    typeof row.Names !== 'string' ||
    typeof row.Image !== 'string' ||
    typeof row.Status !== 'string' ||
    typeof row.Ports !== 'string'
  ) {
    throw new DockerEngineUnavailableError()
  }

  return {
    id: row.ID,
    name: row.Names,
    image: row.Image,
    status: row.Status,
    publishedPorts: row.Ports
      .split(', ')
      .filter((port) => port.includes('->')),
  }
}

export async function listContainers(): Promise<ContainerSummary[]> {
  let output: string
  try {
    output = await runDocker([
      'ps',
      '--all',
      '--no-trunc',
      '--format',
      '{{json .}}',
    ])
  } catch {
    throw new DockerEngineUnavailableError()
  }

  try {
    return output
      .split('\n')
      .filter((line) => line.length > 0)
      .map(toContainerSummary)
  } catch {
    throw new DockerEngineUnavailableError()
  }
}
