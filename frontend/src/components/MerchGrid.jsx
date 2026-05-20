import { TEAM_COLORS } from '../data/demoProfile.js'

/**
 * Category badge color map
 */
const CATEGORY_COLORS = {
  Apparel: { bg: 'bg-blue-600', text: 'text-white' },
  Collectibles: { bg: 'bg-amber-500', text: 'text-black' },
  Accessories: { bg: 'bg-purple-600', text: 'text-white' },
  Memorabilia: { bg: 'bg-green-600', text: 'text-white' },
  default: { bg: 'bg-gray-600', text: 'text-white' },
}

/**
 * Individual merch card with gradient placeholder image
 */
function MerchCard({ item, teamColors }) {
  const [color1, color2] = teamColors || TEAM_COLORS.default
  const catStyle = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.default

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col bg-[#0A0F1E] border border-white/10 hover:border-[#004BA0]/60 rounded-xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#004BA0]/20"
    >
      {/* Gradient image placeholder */}
      <div
        className="relative h-44 flex items-center justify-center overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${color1}cc 0%, ${color2}ee 100%)`,
        }}
      >
        {/* Category badge — top left */}
        <div
          className={`absolute top-3 left-3 z-10 ${catStyle.bg} ${catStyle.text} text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md`}
        >
          {item.category}
        </div>

        {/* Product name centered in placeholder */}
        <div className="px-4 text-center">
          <p className="text-white font-bold text-sm leading-snug drop-shadow-md">{item.name}</p>
        </div>

        {/* Decorative cricket icon */}
        <div className="absolute bottom-2 right-3 text-white/20 text-3xl select-none">🏏</div>

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-[#004BA0]/0 group-hover:bg-[#004BA0]/15 transition-all duration-300" />
      </div>

      {/* Card body */}
      <div className="p-4 flex flex-col flex-1">
        <p className="text-[#F0F4FF] font-semibold text-sm leading-snug mb-2 line-clamp-2">
          {item.name}
        </p>
        <div className="flex items-center justify-between mt-auto pt-2">
          <span className="text-[#FFD700] font-bold text-base">{item.price}</span>
          <span className="text-[#60A5FA] text-xs font-bold uppercase tracking-wider group-hover:translate-x-0.5 transition-transform duration-200">
            VIEW →
          </span>
        </div>
      </div>
    </a>
  )
}

/**
 * MerchGrid — 4-column grid of merch cards
 */
export default function MerchGrid({ items, favoriteTeam }) {
  const teamColors = TEAM_COLORS[favoriteTeam] || TEAM_COLORS.default

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => (
        <MerchCard key={item.id} item={item} teamColors={teamColors} />
      ))}
    </div>
  )
}
