/**
 * MatchCard — "Upcoming Match For You" section
 */
export default function MatchCard({ match }) {
  const { name, date, venue, city, description, ticketUrl, status } = match

  const statusColor =
    status === 'Available'
      ? 'text-green-400 bg-green-400/10 border-green-400/30'
      : status === 'Selling Fast'
      ? 'text-amber-400 bg-amber-400/10 border-amber-400/30'
      : 'text-red-400 bg-red-400/10 border-red-400/30'

  return (
    <div className="match-glow bg-[#080C14] border border-white/10 rounded-2xl overflow-hidden">
      {/* Top accent bar */}
      <div
        className="h-1 w-full"
        style={{
          background: 'linear-gradient(90deg, #004BA0, #FFD700, #004BA0)',
        }}
      />

      <div className="p-6 sm:p-8">
        {/* Recommended badge */}
        <div className="inline-flex items-center gap-2 bg-[#FFD700]/10 border border-[#FFD700]/30 text-[#FFD700] text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1 rounded-full mb-5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FFD700] animate-pulse" />
          Recommended For You
        </div>

        {/* Match name */}
        <h3 className="text-[#F0F4FF] font-black text-2xl sm:text-3xl mb-3 leading-tight">
          {name}
        </h3>

        {/* Venue */}
        <p className="text-[#9CA3AF] text-sm mb-6 flex items-center gap-1.5">
          <span>📍</span>
          {venue}, {city}
        </p>

        {/* Get Tickets CTA */}
        <a
          href={ticketUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-[#004BA0] hover:bg-[#0060cc] active:scale-95 text-white font-bold px-6 py-3 rounded-xl transition-all duration-200 shadow-lg shadow-[#004BA0]/30 mb-8"
        >
          🎟️ Get Tickets
          <span className="ml-1">→</span>
        </a>

        {/* Info cards row */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <InfoCard label="Match Date" value={date} icon="📅" />
          <InfoCard label="Location" value={city} icon="🏟️" />
          <InfoCard
            label="Status"
            value={status}
            icon="🎫"
            valueClassName={`text-xs font-bold px-2 py-0.5 rounded border ${statusColor}`}
          />
        </div>

        {/* Why This Match box */}
        <div className="bg-[#004BA0]/10 border border-[#004BA0]/30 rounded-xl p-5">
          <p className="text-[#60A5FA] text-[10px] font-black uppercase tracking-[0.2em] mb-2 flex items-center gap-1.5">
            <span>🤔</span>
            Why This Match?
          </p>
          <p className="text-[#D1D5DB] text-sm leading-relaxed">{description}</p>
        </div>
      </div>
    </div>
  )
}

function InfoCard({ label, value, icon, valueClassName }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col gap-1">
      <span className="text-[#6B7280] text-[10px] font-bold uppercase tracking-widest flex items-center gap-1">
        {icon} {label}
      </span>
      {valueClassName ? (
        <span className={valueClassName}>{value}</span>
      ) : (
        <span className="text-[#F0F4FF] font-semibold text-sm">{value}</span>
      )}
    </div>
  )
}
