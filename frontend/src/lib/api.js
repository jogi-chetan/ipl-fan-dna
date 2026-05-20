/**
 * IPL Fan DNA API client
 * Handles all backend communication with HMAC-SHA256 authentication
 */

import { buildAuthHeaders } from './crypto.js'

const BASE_URL = '/api/v1'

/**
 * Make an authenticated GET request
 */
async function authGet(path) {
  const headers = await buildAuthHeaders('')
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`GET ${path} failed (${res.status}): ${text}`)
  }
  return res.json()
}

/**
 * Make an authenticated POST request
 */
async function authPost(path, body) {
  const bodyStr = JSON.stringify(body)
  const headers = await buildAuthHeaders(bodyStr)
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: bodyStr,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`POST ${path} failed (${res.status}): ${text}`)
  }
  return res
}

/**
 * Make an authenticated DELETE request
 */
async function authDelete(path, body) {
  const bodyStr = JSON.stringify(body)
  const headers = await buildAuthHeaders(bodyStr)
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: bodyStr,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`DELETE ${path} failed (${res.status}): ${text}`)
  }
  return res.json().catch(() => ({}))
}

/**
 * Start a new chat session
 * @param {string} sessionId - UUID for the session
 * @returns {Promise<{messages: Array}>}
 */
export async function startSession(sessionId) {
  return authGet(`/start-session?sessionId=${encodeURIComponent(sessionId)}`)
}

/**
 * Send a message to the agent and stream the response
 * @param {object} params
 * @param {string} params.sessionId
 * @param {string} params.message
 * @param {number} params.sequenceId
 * @param {function} params.onChunk - called with each text chunk string
 * @param {function} params.onDone - called when stream is complete
 * @param {function} params.onError - called with error
 * @returns {Promise<void>}
 */
export async function sendStreamingMessage({ sessionId, message, sequenceId, onChunk, onDone, onError }) {
  const body = { sessionId, message, sequenceId }
  let res
  try {
    res = await authPost('/send-streaming-message', body)
  } catch (err) {
    onError(err)
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let currentEvent = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })

      // SSE messages are separated by double newlines; split on single newlines
      const lines = buffer.split('\n')
      buffer = lines.pop() // keep incomplete trailing line

      for (const line of lines) {
        const trimmed = line.trim()

        // Blank line = end of SSE message; reset event type
        if (!trimmed) { currentEvent = ''; continue }
        if (trimmed.startsWith(':')) continue // comment

        if (trimmed.startsWith('event:')) {
          currentEvent = trimmed.slice(6).trim()
          continue
        }

        if (trimmed.startsWith('data:')) {
          const dataStr = trimmed.slice(5).trim()
          if (!dataStr || dataStr === '[DONE]') continue

          try {
            const parsed = JSON.parse(dataStr)

            // Backend format: event: TEXT_CHUNK / data: {"message":{"message":"word"}}
            if (currentEvent === 'TEXT_CHUNK' || parsed.message?.message !== undefined) {
              const chunk = parsed.message?.message ?? parsed.chunk ?? ''
              if (chunk) onChunk(chunk)
            } else if (currentEvent === 'ERROR' || parsed.error) {
              onError(new Error(parsed.error || 'Stream error'))
            }
          } catch {
            // Non-JSON — skip
          }
        }
      }
    }
    onDone()
  } catch (err) {
    onError(err)
  }
}

/**
 * Fetch a completed fan profile by ID
 * @param {string} profileId
 * @returns {Promise<object>}
 */
export async function getProfile(profileId) {
  return authGet(`/profile/${profileId}`)
}

/**
 * Delete / end a session
 * @param {string} sessionId
 * @returns {Promise<void>}
 */
export async function deleteSession(sessionId) {
  return authDelete('/delete-session', { sessionId })
}

/**
 * Regex to detect profile-ready signal in streamed text.
 * Matches both:
 *   "Profile ID: a2uHp000002yH0qIAE"
 *   "/profile/a2uHp000002yH0qIAE"  (from the clickable URL the backend appends)
 */
export const PROFILE_READY_REGEX =
  /(?:Profile\s+ID[:\s]+|\/profile\/)([A-Za-z0-9]{15,18})/i
