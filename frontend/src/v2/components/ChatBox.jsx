import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { api } from '../../api'

// Conversational Q&A over a topic or a discovery. The AI has already read the
// relevant coverage server-side; this just relays the thread.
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
      setError("The AI couldn't answer just now. Try again in a moment.")
      setMessages(messages)
      setInput(content)
    } finally {
      setThinking(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {messages.length === 0 && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              disabled={thinking}
              className="rounded-full border border-hairline px-3 py-1.5 text-left text-sm text-muted transition-colors hover:border-hairline-strong hover:text-ink"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <div ref={scrollRef} className="flex max-h-80 flex-col gap-3 overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div
              key={i}
              className={[
                'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                m.role === 'user'
                  ? 'bg-grad self-end text-white'
                  : 'self-start border border-hairline bg-surface-2 text-ink',
              ].join(' ')}
            >
              {m.content}
            </div>
          ))}
          {thinking && (
            <div className="self-start rounded-2xl border border-hairline bg-surface-2 px-4 py-2.5 text-sm text-faint">
              thinking…
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-caution">{error}</p>}

      <form
        className="flex items-center gap-2 rounded-control border border-hairline bg-surface px-3 py-2 focus-within:border-hairline-strong"
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything about it…"
          disabled={thinking}
          className="w-full bg-transparent text-sm text-ink placeholder:text-faint focus:outline-none"
        />
        <button
          type="submit"
          disabled={thinking || !input.trim()}
          className="bg-grad flex size-8 shrink-0 items-center justify-center rounded-lg text-white disabled:opacity-40"
        >
          <Send className="size-4" />
        </button>
      </form>
    </div>
  )
}
