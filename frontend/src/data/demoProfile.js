/**
 * Demo profile data — used when "View Demo Profile" is clicked
 * No backend call needed; displayed immediately
 */

export const DEMO_PROFILE = {
  profileId: 'demo',
  personaType: 'playerLoyalist',
  personaTitle: 'The Player Loyalist',
  personaDescription:
    "You don't just watch cricket — you watch Dhoni. Your team loyalty is personal, your devotion is total, and no scorecard matters more than your player's performance.",
  favoriteTeam: 'Chennai Super Kings',
  favoritePlayers: ['MS Dhoni', 'Ravindra Jadeja'],
  fandomStyle: 'Player-Driven',
  recommendedClips: [
    {
      id: 'c1',
      title: 'MS Dhoni: The Finisher — All IPL Winning Sixes',
      duration: '22:15',
      url: 'https://www.youtube.com/results?search_query=MS+Dhoni+IPL+winning+sixes',
      description: 'Every match-winning six Dhoni has hit in IPL, compiled.',
    },
    {
      id: 'c2',
      title: "Jadeja's Match-Winning All-Round Performance | CSK vs MI",
      duration: '14:30',
      url: 'https://www.youtube.com/results?search_query=Jadeja+CSK+all+round',
      description: 'Jadeja at his devastating best with bat and ball for CSK.',
    },
    {
      id: 'c3',
      title: "CSK's Greatest IPL Finals Moments — All 5 Titles",
      duration: '18:45',
      url: 'https://www.youtube.com/results?search_query=CSK+IPL+finals+all+titles',
      description: 'Relive all 5 CSK title-winning moments from 2010 to 2023.',
    },
  ],
  recommendedMerch: [
    {
      id: 'm1',
      name: 'CSK Official Home Jersey 2025',
      price: '₹1,499',
      category: 'Apparel',
      url: 'https://www.shopcsk.com/',
    },
    {
      id: 'm2',
      name: 'MS Dhoni #7 Cap',
      price: '₹799',
      category: 'Apparel',
      url: 'https://www.shopcsk.com/',
    },
    {
      id: 'm3',
      name: 'CSK Official Bat (Mini Collectible)',
      price: '₹1,299',
      category: 'Collectibles',
      url: 'https://www.shopcsk.com/',
    },
    {
      id: 'm4',
      name: 'IPL 2025 Season Commemorative Pin Set',
      price: '₹499',
      category: 'Collectibles',
      url: 'https://www.iplt20.com/',
    },
  ],
  upcomingMatch: {
    name: 'CSK vs MI — Wankhede Night Match',
    date: 'May 25, 2025',
    venue: 'Wankhede Stadium',
    city: 'Mumbai',
    description:
      'The greatest rivalry in IPL history — Dhoni vs Mumbai at Wankhede under the lights. As a Player Loyalist, this is your must-attend match.',
    ticketUrl: 'https://www.district.in/events/ipl-ticket-booking',
    status: 'Available',
  },
}

/**
 * Persona emoji mapping
 */
export const PERSONA_EMOJI = {
  superfan: '🏏',
  statsNerd: '📊',
  atmosphereLover: '🎉',
  playerLoyalist: '⭐',
  weekendCasual: '😎',
  risingFan: '🌱',
}

/**
 * Team color map for merch gradient placeholders
 */
export const TEAM_COLORS = {
  'Chennai Super Kings': ['#F9D000', '#004BA0'],
  'Mumbai Indians': ['#005DA0', '#D1AB3E'],
  'Royal Challengers Bangalore': ['#EC1C24', '#000000'],
  'Kolkata Knight Riders': ['#3B2A8A', '#F0A500'],
  'Delhi Capitals': ['#004BA0', '#EF1B23'],
  'Punjab Kings': ['#ED1B24', '#A7A9AC'],
  'Rajasthan Royals': ['#2D68A2', '#E5007D'],
  'Sunrisers Hyderabad': ['#FF6200', '#000000'],
  'Lucknow Super Giants': ['#A72056', '#009EE3'],
  'Gujarat Titans': ['#1C4481', '#B5862A'],
  default: ['#004BA0', '#0A0F1E'],
}
