/**
 * Navbar — sticky top nav with IPL brand + Agentforce badge
 */
export default function Navbar({ onStartChat }) {
  return (
    <nav className="sticky top-0 z-50 bg-[#080C14]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: IPL brand */}
          <div className="flex items-center gap-3">
            {/* IPL Logo placeholder */}
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#004BA0] to-[#0060cc] flex items-center justify-center shadow-lg">
              <span className="text-[#FFD700] font-black text-sm leading-none">IPL</span>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[#F0F4FF] font-bold text-sm tracking-wide">FAN COACH</span>
              <span className="text-[#60A5FA] text-[10px] font-medium tracking-widest uppercase">
                Indian Premier League
              </span>
            </div>
          </div>

          {/* Center: Live badge */}
          <div className="hidden sm:flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 py-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-green-400 text-xs font-bold tracking-widest uppercase">LIVE</span>
          </div>

          {/* Right: Agentforce brand + CTA */}
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-[#004BA0] flex items-center justify-center">
                <span className="text-white text-[8px] font-black">SF</span>
              </div>
              <span className="text-[#60A5FA] text-xs font-semibold tracking-wide">Agentforce</span>
            </div>
            <button
              onClick={onStartChat}
              className="bg-[#004BA0] hover:bg-[#0060cc] text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all duration-200 flex items-center gap-1.5"
            >
              <span>Start Chat</span>
              <span>→</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}
