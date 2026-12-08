import { useCallback, useEffect, useState } from 'react'

interface ContainerSummary {
  id: string
  name: string
  image: string
  status: string
  publishedPorts: string[]
}

type ContainerAction = 'start' | 'stop'

function App() {
  const [containers, setContainers] = useState<ContainerSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [operation, setOperation] = useState<{ id: string; action: ContainerAction } | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const refreshContainers = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/containers')
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`)
      }

      const data = (await response.json()) as ContainerSummary[]
      setContainers(data)
    } catch {
      setError('Could not load containers. Check that the backend and Docker Engine are available, then try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshContainers()
  }, [refreshContainers])

  async function changeContainerState(container: ContainerSummary, action: ContainerAction) {
    if (operation) return

    setOperation({ id: container.id, action })
    setFeedback(null)

    try {
      const response = await fetch(`/api/containers/${container.id}/${action}`, { method: 'POST' })
      if (!response.ok) {
        let message = `Unable to ${action} ${container.name}.`
        try {
          const result = (await response.json()) as { error?: string }
          message = result.error ?? message
        } catch {
          // Use the fallback message when the server response is not JSON.
        }
        throw new Error(message)
      }

      setFeedback({
        type: 'success',
        message: `${container.name} ${action === 'start' ? 'started' : 'stopped'} successfully.`,
      })
      await refreshContainers()
    } catch (actionError) {
      setFeedback({
        type: 'error',
        message: actionError instanceof Error ? actionError.message : `Unable to ${action} ${container.name}.`,
      })
    } finally {
      setOperation(null)
    }
  }

  const runningCount = containers.filter((container) =>
    container.status.toLowerCase().startsWith('up '),
  ).length
  const stoppedCount = containers.length - runningCount

  return (
    <main className="dashboard">
      <header className="page-header">
        <div>
          <p className="eyebrow">Container overview</p>
          <h1>MiniDock</h1>
          <p className="subtitle">See what is running in your local Docker environment.</p>
        </div>
        <button className="refresh-button" onClick={() => void refreshContainers()} disabled={isLoading || operation !== null}>
          <span aria-hidden="true">↻</span>
          {isLoading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <section className="summary-grid" aria-label="Container summary">
        <SummaryCard label="Total containers" value={containers.length} />
        <SummaryCard label="Running" value={runningCount} tone="running" />
        <SummaryCard label="Stopped" value={stoppedCount} tone="stopped" />
      </section>

      <section className="container-panel" aria-labelledby="containers-heading" aria-busy={isLoading}>
        <div className="panel-heading">
          <div>
            <h2 id="containers-heading">Containers</h2>
            <p>Running and stopped containers on this machine</p>
          </div>
          <span className="container-count">{containers.length}</span>
        </div>

        {error ? (
          <div className="message error-message" role="alert">
            <strong>Unable to load containers</strong>
            <p>{error}</p>
          </div>
        ) : isLoading && containers.length === 0 ? (
          <p className="message" role="status">Loading containers…</p>
        ) : containers.length === 0 ? (
          <div className="message empty-message">
            <strong>No containers found</strong>
            <p>Containers will appear here when Docker has something to show.</p>
          </div>
        ) : (
          <div className="table-scroll">
            {feedback && (
              <p className={`operation-feedback ${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>
                {feedback.message}
              </p>
            )}
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Container ID</th>
                  <th scope="col">Image</th>
                  <th scope="col">Status</th>
                  <th scope="col">Published ports</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {containers.map((container) => {
                  const isRunning = container.status.toLowerCase().startsWith('up ')

                  return (
                    <tr key={container.id}>
                      <td className="container-name">{container.name}</td>
                      <td><code title={container.id}>{container.id.slice(0, 12)}</code></td>
                      <td>{container.image}</td>
                      <td>
                        <span className={`status-badge ${isRunning ? 'status-running' : 'status-stopped'}`}>
                          <span className="status-dot" aria-hidden="true" />
                          {container.status}
                        </span>
                      </td>
                      <td className="ports-cell">
                        {container.publishedPorts.length > 0 ? container.publishedPorts.join(', ') : '—'}
                      </td>
                      <td>
                        {isRunning ? (
                          <button
                            className="container-action stop-action"
                            onClick={() => void changeContainerState(container, 'stop')}
                            disabled={operation !== null}
                          >
                            {operation?.id === container.id && operation.action === 'stop' ? 'Stopping…' : 'Stop'}
                          </button>
                        ) : (
                          <button
                            className="container-action start-action"
                            onClick={() => void changeContainerState(container, 'start')}
                            disabled={operation !== null}
                          >
                            {operation?.id === container.id && operation.action === 'start' ? 'Starting…' : 'Start'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <footer>MiniDock · Local containers</footer>
    </main>
  )
}

interface SummaryCardProps {
  label: string
  value: number
  tone?: 'running' | 'stopped'
}

function SummaryCard({ label, value, tone }: SummaryCardProps) {
  return (
    <article className="summary-card">
      <p>{label}</p>
      <strong className={tone ? `summary-value ${tone}` : 'summary-value'}>{value}</strong>
    </article>
  )
}

export default App
