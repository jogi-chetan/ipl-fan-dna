import { useState, useCallback, useRef } from 'react'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import ChatWidget from './components/ChatWidget.jsx'
import FanDNAProfile from './components/FanDNAProfile.jsx'
import { getProfile } from './lib/api.js'
import { DEMO_PROFILE } from './data/demoProfile.js'

export default function App() {
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const profileRef = useRef(null)

  /**
   * Called by ChatWidget when a profileId is extracted from the stream
   */
  const handleProfileReady = useCallback(async (profileId) => {
    if (profileId === 'demo') {
      setProfile(DEMO_PROFILE)
      return
    }

    setProfileLoading(true)
    try {
      const data = await getProfile(profileId)
      setProfile(data)
    } catch (err) {
      console.error('Failed to fetch profile:', err)
      // Fallback: show demo profile with an error note
      setProfile({ ...DEMO_PROFILE, _error: true })
    } finally {
      setProfileLoading(false)
    }
  }, [])

  /**
   * Load demo profile immediately (no chat needed)
   */
  const handleViewDemo = useCallback(() => {
    setProfile(DEMO_PROFILE)
  }, [])

  /**
   * Reset everything — go back to hero
   */
  const handleReset = useCallback(() => {
    setProfile(null)
    setProfileLoading(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  /**
   * Open chat widget programmatically
   */
  const handleStartChat = useCallback(() => {
    setChatOpen(true)
  }, [])

  return (
    <div className="min-h-screen bg-[#0A0F1E]">
      {/* Sticky nav */}
      <Navbar onStartChat={handleStartChat} />

      {/* Hero — always visible until profile loads */}
      {!profile && !profileLoading && (
        <Hero onStartChat={handleStartChat} onViewDemo={handleViewDemo} />
      )}

      {/* Profile loading state */}
      {profileLoading && (
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
          <div className="flex flex-col items-center gap-6">
            <div className="relative">
              <div className="w-16 h-16 border-2 border-[#004BA0]/30 rounded-full animate-spin border-t-[#004BA0]" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl">🧬</span>
              </div>
            </div>
            <div className="text-center">
              <p className="text-[#F0F4FF] font-bold text-lg mb-1">Building Your Fan DNA…</p>
              <p className="text-[#6B7280] text-sm">
                Agentforce is analysing your responses and crafting your profile.
              </p>
            </div>
            {/* Animated dots */}
            <div className="flex items-center gap-2">
              {['Analysing responses', 'Building profile', 'Curating recommendations'].map(
                (step, i) => (
                  <div
                    key={step}
                    className="flex items-center gap-1.5 text-[#6B7280] text-xs"
                    style={{ animationDelay: `${i * 0.3}s` }}
                  >
                    <div
                      className="w-1.5 h-1.5 rounded-full bg-[#004BA0] animate-pulse"
                      style={{ animationDelay: `${i * 0.4}s` }}
                    />
                    {step}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Profile results */}
      {profile && !profileLoading && (
        <>
          {/* Error banner if profile fetch failed */}
          {profile._error && (
            <div className="bg-amber-900/30 border-b border-amber-700/30 px-4 py-3 text-center">
              <p className="text-amber-400 text-sm">
                ⚠️ Could not fetch your profile from the server — showing demo profile instead.
              </p>
            </div>
          )}
          <FanDNAProfile
            ref={profileRef}
            profile={profile}
            onReset={handleReset}
          />
        </>
      )}

      {/* Floating chat widget */}
      <ChatWidget
        isInitiallyOpen={chatOpen}
        onProfileReady={handleProfileReady}
      />

      {/* Footer */}
      <footer className="bg-[#080C14] border-t border-white/5 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#004BA0] to-[#0060cc] flex items-center justify-center">
              <span className="text-[#FFD700] font-black text-[10px]">IPL</span>
            </div>
            <span className="text-[#4B5563] text-xs">
              IPL Fan DNA · Agentforce-Powered Fan Experience
            </span>
          </div>
          <div className="flex items-center gap-1 text-[#4B5563] text-xs">
            <span>Built with</span>
            <div className="w-4 h-4 rounded-sm bg-[#004BA0] flex items-center justify-center mx-1">
              <span className="text-white text-[7px] font-black">SF</span>
            </div>
            <span>Salesforce Agentforce</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
