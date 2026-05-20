import { useState, useEffect, useRef, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { startSession, sendStreamingMessage, deleteSession, PROFILE_READY_REGEX } from '../lib/api.js'

/**
 * Message types
 */
const MSG_USER = 'user'
const MSG_BOT = 'bot'

/**
 * Typing indicator component
 */
function TypingIndicator() {
  return (
    <div className="flex items-start gap-2 mb-3">
      <BotAvatar />
      <div className="bg-[#111827] border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1">
          <div className="typing-dot w-2 h-2 rounded-full bg-[#60A5FA]" />
          <div className="typing-dot w-2 h-2 rounded-full bg-[#60A5FA]" />
          <div className="typing-dot w-2 h-2 rounded-full bg-[#60A5FA]" />
        </div>
      </div>
    </div>
  )
}

/**
 * Bot avatar
 */
function BotAvatar() {
  return (
    <div className="w-7 h-7 rounded-full bg-[#004BA0] border border-[#004BA0]/60 flex items-center justify-center flex-shrink-0 mt-0.5">
      <span className="text-[#FFD700] text-xs">⚡</span>
    </div>
  )
}

/**
 * Render message text — converts markdown links [text](url) to <a> tags
 */
function RichText({ text, streaming }) {
  if (!text) return <span className="opacity-50 italic">…</span>

  // Split on markdown links: [label](url)
  const parts = text.split(/(\[([^\]]+)\]\((https?:\/\/[^)]+)\))/g)
  const nodes = []
  let i = 0
  while (i < parts.length) {
    const chunk = parts[i]
    if (chunk.startsWith('[') && parts[i + 2]) {
      // This is the full match — label is parts[i+1], url is parts[i+2]
      nodes.push(
        <a
          key={i}
          href={parts[i + 2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#FFD700] underline underline-offset-2 font-semibold hover:text-white transition-colors"
        >
          {parts[i + 1]}
        </a>
      )
      i += 3
    } else {
      if (chunk) nodes.push(<span key={i}>{chunk}</span>)
      i++
    }
  }

  return (
    <>
      {nodes}
      {streaming && <span className="inline-block w-0.5 h-3.5 bg-[#60A5FA] ml-0.5 animate-pulse" />}
    </>
  )
}

/**
 * Single message bubble
 */
function MessageBubble({ msg }) {
  if (msg.role === MSG_USER) {
    return (
      <div className="flex justify-end mb-3">
        <div className="bg-[#004BA0] rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-white leading-relaxed max-w-[85%] whitespace-pre-wrap">
          {msg.text}
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-2 mb-3">
      <BotAvatar />
      <div className="bg-[#111827] border border-white/10 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-[#F0F4FF] leading-relaxed max-w-[85%] whitespace-pre-wrap">
        <RichText text={msg.text} streaming={msg.streaming} />
      </div>
    </div>
  )
}

/**
 * Empty state
 */
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6 py-10">
      <div className="w-16 h-16 rounded-2xl bg-[#004BA0]/20 border border-[#004BA0]/30 flex items-center justify-center mb-4">
        <span className="text-3xl">🏏</span>
      </div>
      <h3 className="text-[#F0F4FF] font-bold text-sm mb-2">Start Your IPL Journey</h3>
      <p className="text-[#6B7280] text-xs leading-relaxed max-w-52">
        Chat with our Agentforce AI to discover your unique IPL Fan DNA profile.
      </p>
    </div>
  )
}

/**
 * Session complete state
 */
function SessionComplete({ onNew }) {
  return (
    <div className="flex flex-col items-center justify-center py-4 px-4 border-t border-white/10 bg-[#111827]">
      <div className="flex items-center gap-2 text-green-400 text-xs font-semibold mb-3">
        <span className="text-green-400">✅</span>
        Session Complete — Profile Ready!
      </div>
      <button
        onClick={onNew}
        className="text-[#60A5FA] hover:text-white text-xs font-bold border border-[#004BA0]/40 hover:border-[#004BA0] px-4 py-2 rounded-lg transition-all duration-200 hover:bg-[#004BA0]/20"
      >
        ↩ Start New Session
      </button>
    </div>
  )
}

/**
 * ChatWidget — floating bottom-right chat panel
 */
export default function ChatWidget({ onProfileReady, isInitiallyOpen = false }) {
  const [isOpen, setIsOpen] = useState(isInitiallyOpen)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sessionId, setSessionId] = useState(null)
  const [sequenceId, setSequenceId] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [sessionDone, setSessionDone] = useState(false)
  const [error, setError] = useState(null)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const streamingMsgId = useRef(null)

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    if (isOpen) scrollToBottom()
  }, [messages, isOpen, scrollToBottom])

  useEffect(() => {
    if (isOpen && inputRef.current && !isLoading) {
      inputRef.current.focus()
    }
  }, [isOpen, isLoading])

  // When isInitiallyOpen flips to true from parent, open and init session
  useEffect(() => {
    if (isInitiallyOpen && !isOpen) {
      handleOpen()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitiallyOpen])

  /**
   * Append or update a message in state
   */
  const addMessage = useCallback((msg) => {
    setMessages((prev) => [...prev, msg])
  }, [])

  const updateLastBotMessage = useCallback((text, streaming = false) => {
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === streamingMsgId.current)
      if (idx === -1) return prev
      const updated = [...prev]
      updated[idx] = { ...updated[idx], text, streaming }
      return updated
    })
  }, [])

  /**
   * Initialize session when chat opens for the first time
   */
  const initSession = useCallback(async () => {
    const sid = uuidv4()  // temporary local key — real session ID comes from backend
    setIsLoading(true)
    setError(null)

    try {
      const data = await startSession(sid)
      // Use the real Agentforce session ID returned by the backend
      const realSessionId = data?.sessionId ?? sid
      setSessionId(realSessionId)
      // data may have messages or a single welcome message
      const initialMessages = data?.messages || []
      if (initialMessages.length > 0) {
        initialMessages.forEach((m) => {
          addMessage({
            id: uuidv4(),
            role: MSG_BOT,
            text: m.content || m.text || m,
            streaming: false,
          })
        })
      } else if (data?.message) {
        addMessage({ id: uuidv4(), role: MSG_BOT, text: data.message, streaming: false })
      } else {
        // Fallback welcome
        addMessage({
          id: uuidv4(),
          role: MSG_BOT,
          text: "Namaste! 🏏 I'm your IPL Fan Coach, powered by Agentforce. Tell me about your IPL passion — which team do you support, and who are your favourite players?",
          streaming: false,
        })
      }
    } catch (err) {
      console.error('Session init error:', err)
      // Still show welcome, just note the connection issue
      addMessage({
        id: uuidv4(),
        role: MSG_BOT,
        text: "Namaste! 🏏 I'm your IPL Fan Coach. It looks like I'm having trouble connecting to the backend right now, but let's get started anyway! Which IPL team do you support?",
        streaming: false,
      })
      setError('Backend connection issue — running in limited mode.')
    } finally {
      setIsLoading(false)
    }
  }, [addMessage])

  /**
   * Open the chat panel
   */
  const handleOpen = useCallback(() => {
    setIsOpen(true)
    if (!sessionId && messages.length === 0) {
      initSession()
    }
  }, [sessionId, messages.length, initSession])

  /**
   * Close the chat panel (keeps session alive)
   */
  const handleClose = useCallback(() => {
    setIsOpen(false)
  }, [])

  /**
   * Clear messages (but keep session)
   */
  const handleClear = useCallback(() => {
    setMessages([])
    setSequenceId(0)
    streamingMsgId.current = null
    setSessionDone(false)
  }, [])

  /**
   * Full reset — delete session, clear everything
   */
  const handleReset = useCallback(async () => {
    if (sessionId) {
      try { await deleteSession(sessionId) } catch { /* ignore */ }
    }
    setSessionId(null)
    setMessages([])
    setSequenceId(0)
    setSessionDone(false)
    setError(null)
    streamingMsgId.current = null
    // Start fresh session
    const sid = uuidv4()
    setIsLoading(true)
    try {
      const data = await startSession(sid)
      // Use the real Agentforce session ID from backend
      setSessionId(data?.sessionId ?? sid)
      const initialMessages = data?.messages || []
      if (initialMessages.length > 0) {
        initialMessages.forEach((m) => {
          addMessage({
            id: uuidv4(),
            role: MSG_BOT,
            text: m.content || m.text || m,
            streaming: false,
          })
        })
      } else {
        addMessage({
          id: uuidv4(),
          role: MSG_BOT,
          text: "Namaste! 🏏 Starting fresh. Which IPL team does your heart belong to?",
          streaming: false,
        })
      }
    } catch {
      addMessage({
        id: uuidv4(),
        role: MSG_BOT,
        text: "Namaste! 🏏 Ready to discover your IPL Fan DNA! Which team do you support?",
        streaming: false,
      })
    } finally {
      setIsLoading(false)
    }
  }, [sessionId, addMessage])

  /**
   * Send a user message and stream the bot response
   */
  const handleSend = useCallback(async () => {
    const text = input.trim()
    if (!text || isLoading || sessionDone) return

    setInput('')
    const userMsgId = uuidv4()
    addMessage({ id: userMsgId, role: MSG_USER, text })

    const nextSeq = sequenceId + 1
    setSequenceId(nextSeq)

    // Create a placeholder bot message for streaming
    const botMsgId = uuidv4()
    streamingMsgId.current = botMsgId
    setIsTyping(true)

    // Small delay so typing indicator shows briefly
    await new Promise((r) => setTimeout(r, 300))
    setIsTyping(false)

    addMessage({ id: botMsgId, role: MSG_BOT, text: '', streaming: true })
    setIsLoading(true)

    let fullText = ''

    await sendStreamingMessage({
      sessionId,
      message: text,
      sequenceId: nextSeq,
      onChunk: (chunk) => {
        fullText += chunk
        updateLastBotMessage(fullText, true)
        scrollToBottom()

        // Check if profile is ready
        const match = PROFILE_READY_REGEX.exec(fullText)
        if (match) {
          const profileId = match[1]
          updateLastBotMessage(fullText, false)
          setSessionDone(true)
          setIsLoading(false)
          onProfileReady(profileId)
        }
      },
      onDone: () => {
        updateLastBotMessage(fullText, false)
        setIsLoading(false)
        scrollToBottom()
      },
      onError: (err) => {
        console.error('Stream error:', err)
        updateLastBotMessage(
          fullText || "I'm having trouble responding right now. Please try again.",
          false
        )
        setIsLoading(false)
        setError('Message send failed. Check backend connection.')
      },
    })
  }, [
    input,
    isLoading,
    sessionDone,
    sessionId,
    sequenceId,
    addMessage,
    updateLastBotMessage,
    scrollToBottom,
    onProfileReady,
  ])

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend]
  )

  return (
    <>
      {/* ── Floating action button (collapsed state) ── */}
      {!isOpen && (
        <button
          onClick={handleOpen}
          aria-label="Open IPL Fan Coach chat"
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-[#004BA0] hover:bg-[#0060cc] active:scale-95 shadow-2xl shadow-[#004BA0]/50 flex items-center justify-center transition-all duration-200"
        >
          {/* Chat icon */}
          <svg
            className="w-6 h-6 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          {/* Green pulsing dot */}
          <span className="absolute top-1 right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500 border-2 border-[#004BA0]" />
          </span>
        </button>
      )}

      {/* ── Expanded chat panel ── */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[400px] max-w-[calc(100vw-24px)] flex flex-col bg-[#0A0F1E] border border-white/15 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden"
          style={{ height: '560px' }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-[#080C14] border-b border-white/10 flex-shrink-0">
            {/* Live dot */}
            <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
            </span>

            {/* Title */}
            <div className="flex-1 min-w-0">
              <p className="text-[#F0F4FF] font-bold text-sm leading-none">IPL Fan Coach</p>
              <p className="text-[#6B7280] text-[10px] mt-0.5">Powered by Agentforce</p>
            </div>

            {/* Agentforce badge */}
            <div className="hidden sm:flex items-center gap-1 bg-[#004BA0]/20 border border-[#004BA0]/40 rounded px-2 py-0.5">
              <div className="w-3 h-3 rounded-sm bg-[#004BA0] flex items-center justify-center">
                <span className="text-white text-[6px] font-black">SF</span>
              </div>
              <span className="text-[#60A5FA] text-[9px] font-semibold">Agentforce</span>
            </div>

            {/* Clear button */}
            <button
              onClick={handleClear}
              title="Clear messages"
              className="w-7 h-7 rounded-lg text-[#6B7280] hover:text-[#F0F4FF] hover:bg-white/10 flex items-center justify-center transition-colors duration-150"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>

            {/* Close button */}
            <button
              onClick={handleClose}
              title="Close chat"
              className="w-7 h-7 rounded-lg text-[#6B7280] hover:text-[#F0F4FF] hover:bg-white/10 flex items-center justify-center transition-colors duration-150"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Error banner */}
          {error && (
            <div className="px-4 py-2 bg-amber-900/30 border-b border-amber-700/30 flex items-center gap-2 flex-shrink-0">
              <span className="text-amber-400 text-xs">⚠️ {error}</span>
              <button
                onClick={() => setError(null)}
                className="ml-auto text-amber-400/60 hover:text-amber-400 text-xs"
              >
                ✕
              </button>
            </div>
          )}

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 min-h-0">
            {isLoading && messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-8 h-8 border-2 border-[#004BA0] border-t-transparent rounded-full animate-spin" />
                  <p className="text-[#6B7280] text-xs">Connecting to Agentforce…</p>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <EmptyState />
            ) : (
              <>
                {messages.map((msg) => (
                  <MessageBubble key={msg.id} msg={msg} />
                ))}
                {isTyping && <TypingIndicator />}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Session complete OR input area */}
          {sessionDone ? (
            <SessionComplete onNew={handleReset} />
          ) : (
            <div className="px-3 pb-3 pt-2 border-t border-white/10 flex-shrink-0">
              <div className="flex items-end gap-2 bg-[#111827] border border-white/10 rounded-xl px-3 py-2 focus-within:border-[#004BA0]/60 transition-colors duration-200">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Tell me about your IPL passion…"
                  disabled={isLoading && messages.length === 0}
                  rows={1}
                  className="flex-1 bg-transparent text-[#F0F4FF] text-sm placeholder-[#4B5563] outline-none resize-none leading-relaxed min-h-[20px] max-h-[100px] py-0.5 disabled:opacity-50"
                  style={{ scrollbarWidth: 'none' }}
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="w-8 h-8 rounded-lg bg-[#004BA0] hover:bg-[#0060cc] disabled:bg-[#004BA0]/40 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 flex-shrink-0"
                >
                  {isLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                    </svg>
                  )}
                </button>
              </div>
              <p className="text-[#374151] text-[9px] text-center mt-1.5">
                Powered by Salesforce Agentforce · IPL Fan DNA
              </p>
            </div>
          )}
        </div>
      )}
    </>
  )
}
