import { useEffect, useRef, forwardRef } from 'react'
import { PERSONA_EMOJI } from '../data/demoProfile.js'
import MerchGrid from './MerchGrid.jsx'
import MatchCard from './MatchCard.jsx'

/**
 * FanDNAProfile — full profile results display (3 sections)
 * Fades in when `profile` is set and scrolls into view
 */
const FanDNAProfile = forwardRef(function FanDNAProfile({ profile, onReset }, forwardedRef) {
  const internalRef = useRef(null)
  const ref = forwardedRef || internalRef

  // Scroll into view when profile is first rendered
  useEffect(() => {
    if (profile && ref.current) {
      setTimeout(() => {
        ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 150)
    }
  }, [profile])

  if (!profile) return null

  const {
    personaType,
    personaTitle,
    personaDescription,
    favoriteTeam,
    favoritePlayers,
    fandomStyle,
    recommendedMerch,
    recommendedClips,
    upcomingMatch,
  } = profile

  const emoji = PERSONA_EMOJI[personaType] || '🏏'

  return (
    <div
      ref={ref}
      className="profile-fade-in w-full"
    >
      {/* ─────────────────────────────────────────────
          SECTION 1: Fan DNA Card
      ───────────────────────────────────────────── */}
      <section className="bg-[#111827] py-16 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Section label */}
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[#FFD700] mb-8 flex items-center gap-2">
            <span className="w-6 h-px bg-[#FFD700]" />
            Your Results
            <span className="w-6 h-px bg-[#FFD700]" />
          </p>

          <div className="bg-black border border-white/10 rounded-2xl overflow-hidden">
            {/* Gold top bar */}
            <div
              className="h-1 w-full"
              style={{ background: 'linear-gradient(90deg, #004BA0, #FFD700, #004BA0)' }}
            />

            <div className="p-8 sm:p-10">
              {/* "YOUR FAN DNA" badge */}
              <div className="inline-flex items-center gap-2 bg-[#FFD700]/10 border border-[#FFD700]/30 text-[#FFD700] text-[10px] font-black uppercase tracking-[0.25em] px-3 py-1.5 rounded-full mb-6">
                🧬 Your Fan DNA
              </div>

              {/* Emoji + Persona title */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#004BA0] to-[#0A0F1E] border border-[#004BA0]/50 flex items-center justify-center text-4xl shadow-xl flex-shrink-0">
                  {emoji}
                </div>
                <div>
                  <h2 className="text-[#F0F4FF] font-black text-3xl sm:text-4xl leading-tight">
                    {personaTitle}
                  </h2>
                  {favoriteTeam && (
                    <p className="text-[#FFD700] text-sm font-semibold mt-1">{favoriteTeam}</p>
                  )}
                </div>
              </div>

              {/* Persona description */}
              <p className="text-[#9CA3AF] text-base leading-relaxed mb-10 max-w-2xl border-l-2 border-[#004BA0] pl-4">
                {personaDescription}
              </p>

              {/* 3 stat cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard
                  icon="❤️"
                  label="Favorite Players"
                  value={
                    favoritePlayers && favoritePlayers.length > 0
                      ? favoritePlayers.join(', ')
                      : '—'
                  }
                />
                <StatCard icon="🎯" label="Fandom Style" value={fandomStyle || '—'} />
                <StatCard icon="🔥" label="Profile Type" value={personaTitle} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section divider */}
      <div className="section-divider" />

      {/* ─────────────────────────────────────────────
          SECTION 2: Personalized Merch
      ───────────────────────────────────────────── */}
      <section className="bg-[#0D1220] py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[#FFD700] mb-2 flex items-center gap-2">
                <span className="w-4 h-px bg-[#FFD700]" />
                Curated For You
              </p>
              <h2 className="text-[#F0F4FF] font-black text-2xl sm:text-3xl">
                Personalized Merch
              </h2>
            </div>
            {favoriteTeam && (
              <div className="bg-white/5 border border-white/10 rounded-full px-4 py-1.5">
                <span className="text-[#9CA3AF] text-xs">Based on your love for </span>
                <span className="text-[#FFD700] text-xs font-bold">{favoriteTeam}</span>
              </div>
            )}
          </div>

          {recommendedMerch && recommendedMerch.length > 0 ? (
            <MerchGrid items={recommendedMerch} favoriteTeam={favoriteTeam} />
          ) : (
            <p className="text-[#6B7280] text-sm">No merch recommendations available.</p>
          )}

          {/* Clips section */}
          {recommendedClips && recommendedClips.length > 0 && (
            <div className="mt-12">
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[#60A5FA] mb-6 flex items-center gap-2">
                <span className="w-4 h-px bg-[#60A5FA]" />
                Recommended Clips
              </p>
              <div className="space-y-3">
                {recommendedClips.map((clip) => (
                  <ClipRow key={clip.id} clip={clip} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section divider */}
      <div className="section-divider" />

      {/* ─────────────────────────────────────────────
          SECTION 3: Upcoming Match
      ───────────────────────────────────────────── */}
      <section className="bg-[#080C14] py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[#FFD700] mb-2 flex items-center gap-2">
              <span className="w-4 h-px bg-[#FFD700]" />
              Don't Miss This
            </p>
            <h2 className="text-[#F0F4FF] font-black text-2xl sm:text-3xl">
              Upcoming Match For You
            </h2>
          </div>

          {upcomingMatch ? (
            <MatchCard match={upcomingMatch} />
          ) : (
            <p className="text-[#6B7280] text-sm">No match recommendations available.</p>
          )}

          {/* Reset / Start Over */}
          <div className="mt-10 flex justify-center">
            <button
              onClick={onReset}
              className="border border-white/20 hover:border-[#004BA0]/60 hover:bg-[#004BA0]/10 text-[#9CA3AF] hover:text-[#F0F4FF] text-sm font-semibold px-6 py-3 rounded-xl transition-all duration-200 flex items-center gap-2"
            >
              ↩ Start Over / New Chat
            </button>
          </div>
        </div>
      </section>
    </div>
  )
})

export default FanDNAProfile

/**
 * Stat card for the Fan DNA Card
 */
function StatCard({ icon, label, value }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-[#6B7280] text-[10px] font-black uppercase tracking-widest mb-2 flex items-center gap-1.5">
        {icon} {label}
      </p>
      <p className="text-[#F0F4FF] font-bold text-sm leading-snug">{value}</p>
    </div>
  )
}

/**
 * Clip row for the clips section
 */
function ClipRow({ clip }) {
  return (
    <a
      href={clip.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center gap-4 bg-white/5 border border-white/10 hover:border-[#004BA0]/50 rounded-xl p-4 transition-all duration-200 hover:bg-white/8"
    >
      {/* Thumbnail placeholder */}
      <div className="w-16 h-12 rounded-lg bg-gradient-to-br from-[#004BA0] to-[#0A0F1E] border border-white/10 flex items-center justify-center flex-shrink-0">
        <span className="text-[#FFD700] text-lg">▶</span>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-[#F0F4FF] font-semibold text-sm leading-snug mb-1 line-clamp-1 group-hover:text-[#60A5FA] transition-colors">
          {clip.title}
        </p>
        <p className="text-[#6B7280] text-xs line-clamp-1">{clip.description}</p>
      </div>

      {/* Duration + Watch link */}
      <div className="flex flex-col items-end gap-1 flex-shrink-0">
        {clip.duration && <span className="text-[#6B7280] text-xs">{clip.duration}</span>}
        <span className="text-[#60A5FA] text-xs font-bold uppercase tracking-wider group-hover:translate-x-0.5 transition-transform duration-200">
          Watch →
        </span>
      </div>
    </a>
  )
}
