/**
 * Hero — landing section displayed before any profile is loaded
 */
export default function Hero({ onStartChat, onViewDemo }) {
  const features = [
    {
      icon: '💬',
      title: 'Interactive Chat',
      desc: 'Have a real conversation with our Agentforce AI about your IPL passion, favorite players, and match memories.',
    },
    {
      icon: '🧬',
      title: 'AI Analysis',
      desc: 'Our agent analyzes your responses to build a unique Fan DNA profile that captures your true cricket fandom.',
    },
    {
      icon: '🎯',
      title: 'Personalized',
      desc: 'Get curated merch picks, match recommendations, and content tailored precisely to your fan archetype.',
    },
  ]

  return (
    <section className="relative min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 py-20 overflow-hidden">
      {/* Background radial glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(0,75,160,0.25) 0%, transparent 70%), radial-gradient(ellipse 40% 30% at 80% 80%, rgba(255,215,0,0.06) 0%, transparent 60%)',
        }}
      />

      {/* Subtle grid overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(#F0F4FF 1px, transparent 1px), linear-gradient(90deg, #F0F4FF 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      <div className="relative z-10 text-center max-w-3xl mx-auto">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-[#FFD700]/10 border border-[#FFD700]/30 text-[#FFD700] text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FFD700] animate-pulse"></span>
          Agentforce-Powered Fan Experience
        </div>

        {/* Headline */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.05] mb-6 tracking-tight">
          <span className="text-[#F0F4FF]">Discover Your</span>
          <br />
          <span className="text-[#F0F4FF]">Indian Premier League</span>
          <br />
          <span
            style={{
              background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 40%, #FFD700 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Fan DNA
          </span>
        </h1>

        {/* Subtext */}
        <p className="text-[#9CA3AF] text-lg sm:text-xl leading-relaxed mb-10 max-w-2xl mx-auto">
          Chat with our Agentforce AI, uncover your unique fan archetype, and get
          personalized merch, match tickets, and content recommendations built just for you.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <button
            onClick={onStartChat}
            className="w-full sm:w-auto bg-[#004BA0] hover:bg-[#0060cc] active:scale-95 text-white font-bold text-base px-8 py-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-[#004BA0]/30"
          >
            <span>🏏</span>
            Start Chatting
            <span className="ml-1">→</span>
          </button>
          <button
            onClick={onViewDemo}
            className="w-full sm:w-auto border border-white/20 hover:border-[#FFD700]/50 hover:bg-white/5 active:scale-95 text-[#F0F4FF] font-bold text-base px-8 py-4 rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
          >
            <span>👁️</span>
            View Demo Profile
          </button>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="bg-white/5 border border-white/10 hover:border-[#004BA0]/50 rounded-2xl p-6 text-left transition-all duration-300 hover:bg-white/8"
            >
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="text-[#F0F4FF] font-bold text-sm mb-2">{f.title}</h3>
              <p className="text-[#6B7280] text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom fade */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, #0A0F1E, transparent)',
        }}
      />
    </section>
  )
}
