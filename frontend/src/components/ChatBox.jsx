import { useEffect, useRef, useState } from 'react'
import { api } from '../api'

export default function ChatBox({ topic, discoveryId, suggestions = [] }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [error, setError] = useState(null)
  const scrollRef = useRef(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, thinking])

  const send = async (text) => {
    const content = text.trim()
    if (!content || thinking) return
    const next = [...messages, { role: 'user', content }]
    setMessages(next)
    setInput('')
    setThinking(true)
    setError(null)
    try {
      const res = await api.chat({
        messages: next,
        topic: topic || undefined,
        discovery_id: discoveryId ?? undefined,
      })
      setMessages([...next, { role: 'assistant', content: res.reply }])
    } catch {
      setError("The AI couldn't answer right now — try again in a moment.")
      setMessages(messages) // roll back the unanswered question
      setInput(content)
    } finally {
      setThinking(false)
    }
  }

  return (
    <div className="chatbox">
      {messages.length === 0 && suggestions.length > 0 && (
        <div className="chat-suggestions">
          {suggestions.map((s) => (
            <button key={s} onClick={() => send(s)} disabled={thinking}>{s}</button>
          ))}
        </div>
      )}
      {messages.length > 0 && (
        <div className="chat-messages" ref={scrollRef}>
          {messages.map((m, i) => (
            <div key={i} className={`chat-bubble ${m.role}`}>{m.content}</div>
          ))}
          {thinking && <div className="chat-bubble assistant thinking">thinking…</div>}
        </div>
      )}
      {error && <p className="chat-error">{error}</p>}
      <form
        className="chat-input-row"
        onSubmit={(e) => { e.preventDefault(); send(input) }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything about it…"
          disabled={thinking}
        />
        <button type="submit" className="btn" disabled={thinking || !input.trim()}>
          {thinking ? '…' : 'Ask'}
        </button>
      </form>
    </div>
  )
}
