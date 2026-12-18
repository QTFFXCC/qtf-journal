import { Component } from 'react'

// A tab that throws shows this card instead of taking the whole app down to a black screen.
export default class Catch extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err, info) { console.error('tab crashed', err, info?.componentStack) }
  render() {
    const { err } = this.state
    if (!err) return this.props.children
    return <div className="card" style={{ padding: 20, maxWidth: 640 }}>
      <b>Этот раздел не открылся · This section failed to open</b>
      <p className="note" style={{ margin: '8px 0 12px', wordBreak: 'break-word' }}>{String(err?.message || err).slice(0, 300)}</p>
      <button className="btn" onClick={() => this.setState({ err: null })}>Попробовать снова · Try again</button>
    </div>
  }
}
