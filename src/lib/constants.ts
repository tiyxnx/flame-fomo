import { EventCategory, VenueZone, AcademicYear, EventItem, MapCoordinates, ClassScheduleItem } from '@/types';

export const EVENT_CATEGORIES: EventCategory[] = [
  'Exhibition/stall',
  'Workshop',
  'Lecture',
  'Competition',
  'Academic',
  'Performances',
  'Community welfare',
];

export const UG_COHORTS = ['UG1', 'UG2', 'UG3', 'UG4'] as const;
export const BDES_COHORTS = ['BDes 1', 'BDes 2', 'BDes 3', 'BDes 4'] as const;
export const PG_COHORTS = ['PGB1', 'PGB2', 'PGC1', 'PGC2', 'PGPEI'] as const;
export const MSC_COHORTS = ['MSc 1', 'MSc 2'] as const;

export const ALL_COHORTS: string[] = [
  ...UG_COHORTS,
  ...BDES_COHORTS,
  ...PG_COHORTS,
  ...MSC_COHORTS
];

export const ACADEMIC_YEARS: AcademicYear[] = [
  'UG1', 'UG2', 'UG3', 'UG4',
  'BDes 1', 'BDes 2', 'BDes 3', 'BDes 4',
  'PGB1', 'PGB2', 'PGC1', 'PGC2', 'PGPEI',
  'MSc 1', 'MSc 2'
];

export const VENUE_ZONES: VenueZone[] = [
  'Academics',
  'Sports',
  'Eateries',
  'Flora & Fauna',
  'Shantiniketan/Recreational',
];

export const VENUE_LOCATIONS_MAP: Record<VenueZone, string[]> = {
  Academics: [
    // APJ Abdul Kalam Block
    'APJ001',
    'APJ002',
    'APJ003',
    'APJ004',
    'APJ005',
    'APJ006',
    'APJ007',
    'APJ008',
    'APJ101',
    'APJ102',
    'APJ104',
    'APJ105',
    'APJ106',
    'Design Lab, APJ',

    // Aryabhatta Block (ARB)
    'ARB001',
    'ARB002',
    'ARB003',
    'ARB004',
    'ARB101',
    'ARB102',
    'ARB103',
    'ARB104',
    'ARB201',
    'ARB202',
    'ARB203',
    'ARB204',

    // Bhaskaracharya Block (BHS)
    'BHS001',

    // Chanakya Block (CHK)
    'CHK001',
    'CHK101',

    // Ramanujan Block (RNJ)
    'Raman 001',
    'RNJ001',
    'RNJ002',
    'RNJ101',
    'RNJ102',
    'Ramanujan Open Amphitheatre',

    // Chandragupta Block
    'Chandragupta Amphitheatre',
    'Chandragupta E conference Room 001',
    'Chandragupta W conference Room 102',
    'Chandragupta W Focus Room 101',
    'Chandragupta W Focus Room 201',
    'Chandragupta W Focus Room 301',
    'Chandragupta LC A&B',
    'Chandragupta LC C&D',

    // Tagore Block (TGR)
    'TGR001',
    'TGR002',
    'TGR101',
    'TGR102',

    // Vikram Sarabhai Block (VKS)
    'VKS001',
    'VKS002',
    'VKS003',
    'VKS Area',

    // Kalidas Centre & Sarojini Naidu
    'Kalidas Auditorium',
    'Kalidas Open Amphitheater',
    'Sarojini Naidu',

    // Library & Labs
    'Vivekananda Library',
  ],
  Sports: [
    'Arjuna Sports Complex',
    'Arjuna Seminar Room',
    'Arjuna Cafe',
    'Gym, Arjuna',
    'Swimming Pool, Arjuna',
    'Conditioning Studio, Arjuna',
    'Athletic Track, Arjuna',
    'Cricket Ground',
    'Football field',
    'Basketball courts',
    'Tennis Courts',
    'Pickleball Courts',
    'Padel Courts',
    'Squash Courts',
    'Badminton Courts',
    'Handball courts',
    'Volleyball Courts',
    'Martial Arts Room',
    'Billiards & Snooker Room',
    'Chess Room',
    'Pickleball Courts',
    'Padel Courts',
  ],
  Eateries: [
    'Aahar',
    'Rasoi',
    'Charlies',
    'Coffee Nation',
    'Hashtag',
    'Juice Press',
    'Blue Tokai Cafe',
    'Korebi Cafe',
    'Darshini Cafe',
    'Food Truck',
    'VKS Dining',
    'Convenience Store plaza',
  ],
  'Flora & Fauna': [
    'Butterfly Garden - Central Walkway',
    'Nakshatra Garden - Eco Trail Path',
    'Botanical Garden - Bamboo Grove',
    'Flower Valley',
    'FLAME Lake - Sunset Viewing Deck',
    'Ring Road',
  ],
  'Shantiniketan/Recreational': [
    'Shantiniketan Auditorium',
    'Shantiniketan Foyer',
    'Shanti Niketan Seminar Room',
    'Dance Studio, Shantiniketan',
    'Conference Room',
    'Green Room',
    'Team Rooms',
    'Painting Studio',
    'Sculpture Studio',
    'FLAME Kund - Amphitheatre Steps',
    'FLAME Plaza - Central Courtyard',
    'FLAME Lounge - Student Common Room',
    'Music Society Jam Room',
    'Campus Infirmary',
    'ATM & Convenient Store',
    'FLAME Main Entrance Gate',
    'West Housing (Blocks L–S)',
    'West Housing - Block L',
    'West Housing - Block M',
    'West Housing - Block N',
    'West Housing - Block O',
    'West Housing - Block P',
    'West Housing - Block Q',
    'West Housing - Block R',
    'West Housing - Block S',
    'North Housing (Blocks 40-A to E)',
    'East & South Housing (Blocks 42-A to F)',
  ],
};

// Zone positions on the FLAME University Google Maps satellite view (percentage x, y)
export const ZONE_COORDINATES: Record<VenueZone, MapCoordinates> = {
  Academics: { x: 62, y: 55 },
  Sports: { x: 41, y: 64 },
  Eateries: { x: 50, y: 80 },
  'Flora & Fauna': { x: 46, y: 92 },
  'Shantiniketan/Recreational': { x: 66, y: 38 },
};

// Specific venue sub-coordinates on the real campus map
export const SPECIFIC_VENUE_COORDINATES: Record<string, MapCoordinates> = {
  // North Campus
  'Vikram Sarabhai': { x: 53, y: 20 },
  'VKS': { x: 53, y: 20 },
  'Cricket Ground': { x: 57, y: 32 },

  // Center & North-Center
  'Shantiniketan': { x: 66, y: 38 },
  'Vivekananda Library': { x: 62, y: 45 },
  'APJ Abdul Kalam': { x: 62, y: 54 },
  'Aryabhatta': { x: 57, y: 55 },
  'Chanakya': { x: 59, y: 60 },
  'Ramanujan': { x: 64, y: 50 },
  'Tagore': { x: 60, y: 51 },
  'Kalidas Centre': { x: 65, y: 56 },
  'Kalidas Auditorium': { x: 65, y: 56 },

  // South Academic & Chandragupta
  'Chandragupta': { x: 63, y: 70 },
  'Sarojini Naidu': { x: 65, y: 60 },

  // West Campus (Sports Arena & Grounds)
  'Football field': { x: 44, y: 56 },
  'Athletic Track, Arjuna': { x: 44, y: 56 },
  'Arjuna Sports Complex': { x: 37, y: 66 },
  'Arjuna Centre for Sports': { x: 37, y: 66 },
  'Swimming Pool, Arjuna': { x: 36, y: 67 },
  'Gym, Arjuna': { x: 38, y: 65 },
  'Basketball courts': { x: 40, y: 73 },
  'Tennis Courts': { x: 42, y: 73 },
  'Pickleball Courts': { x: 39, y: 74 },
  'Padel Courts': { x: 39, y: 72 },
  'Squash Courts': { x: 37, y: 65 },
  'Badminton Courts': { x: 37, y: 67 },

  // South Campus (Eateries & Housing)
  'Aahar': { x: 51, y: 79 },
  'Rasoi': { x: 50, y: 80 },
  'Charlies': { x: 48, y: 81 },
  'Coffee Nation': { x: 52, y: 80 },
  'Hashtag': { x: 53, y: 78 },
  'Juice Press': { x: 49, y: 79 },
  'Convenience Store plaza': { x: 47, y: 82 },
  'South Housing Area': { x: 45, y: 92 },
  'S-Block': { x: 47, y: 91 },
  'Ring Road': { x: 74, y: 66 },
};

export const FREE_WILL_PROMPTS = [
  "Try a new iced caramel latte at Blue Tokai Cafe with a sketchbook.",
  "Go sit and watch the sunset unfold over the FLAME Kund steps.",
  "Pick up an unexpected poetry or philosophy book from Vivekananda Library.",
  "Take a peaceful, slow walk through the Butterfly Garden before dusk.",
  "Catch up with friends over hot cheese toast and chai at Hashtag.",
  "Stroll across the cricket pitch under the evening Pune breeze.",
  "Find a quiet corner at Kalidas Centre courtyard and journal your thoughts.",
  "Grab your guitar or earphones and hang out by the Nakshatra Garden path.",
];

export const DEFAULT_TIMETABLE_SAMPLE: ClassScheduleItem[] = [
  {
    id: 'class-1',
    courseName: 'Intro to Philosophy & Critical Thinking',
    day: 'Monday',
    timeStart: '09:00',
    timeEnd: '10:15',
    venueZone: 'Academics',
    room: 'Kalidas Centre 102',
  },
  {
    id: 'class-2',
    courseName: 'Data Visualization & Storytelling',
    day: 'Monday',
    timeStart: '10:30',
    timeEnd: '11:45',
    venueZone: 'Academics',
    room: 'Aryabhatta Lab 3',
  },
  {
    id: 'class-3',
    courseName: 'Contemporary South Asian Cinema',
    day: 'Wednesday',
    timeStart: '14:15',
    timeEnd: '15:30',
    venueZone: 'Academics',
    room: 'Vikram Sarabhai Centre 204',
  },
  {
    id: 'class-4',
    courseName: 'Macroeconomics for Global Markets',
    day: 'Wednesday',
    timeStart: '15:45',
    timeEnd: '17:00',
    venueZone: 'Academics',
    room: 'Chanakya Hall 1',
  },
  {
    id: 'class-5',
    courseName: 'Digital Media and Public Culture',
    day: 'Friday',
    timeStart: '11:00',
    timeEnd: '12:15',
    venueZone: 'Academics',
    room: 'APJ Abdul Kalam 105',
  },
];

export const INITIAL_SEED_EVENTS: EventItem[] = [
  {
    "id": "evt-ad-shad-2026",
    "event_name": "AD-SHAD: The Ultimate Brand Advertisement Challenge",
    "category": "Competition",
    "categories": [
      "Competition"
    ],
    "date": "2026-10-18",
    "time_start_end": "18:00 - 20:00",
    "time_start": "18:00",
    "time_end": "20:00",
    "venue_zone": "Academics",
    "room_specific": "Campus-Wide / Online Challenge",
    "organizer": "MARKiT x TFR",
    "description": "1 Brand. 1 Emotion. 1 Week. Your story, your style. The Ultimate Brand Advertisement Challenge! Want to win exciting gift hampers and cafe coupons? This is your chance. Got a team and a vision? Show us what you can create. Team Size: 3 to 4 members. Limited Slots: Only 8 teams will be selected, so don’t wait!",
    "registration_deadline": "2026-10-18 23:59",
    "registration_link": "https://forms.gle/8XDTfWu3Y4U8ANQ77",
    "requirements_eligibility": "Teams of 3 to 4 · Only 8 teams selected",
    "event_image": "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-flame-doubles-championship-2",
    "event_name": "FLAME Doubles Championship (2nd Edition)",
    "category": "Competition",
    "categories": [
      "Competition"
    ],
    "date": "2026-10-24",
    "time_start_end": "09:00 - 18:00",
    "time_start": "09:00",
    "time_end": "18:00",
    "venue_zone": "Sports",
    "room_specific": "Arjuna Centre for Sports - Indoor Badminton Arena",
    "organizer": "FLAME Sports & Badminton",
    "description": "Pair up. Power up. Play to win! Categories: Men’s Doubles, Women’s Doubles, Mixed Doubles. Cash prizes and goodies sponsored by The ZZZ Shot. Limited entries. Registration fees: ₹900. Contacts: 9971300857, 6239513520.",
    "registration_deadline": "2026-10-22 23:59",
    "registration_link": "https://docs.google.com/forms/d/e/1FAIpQLScEU4yE0XUMS9fWv3RZkrFmwN6E_bRn0QQBv8ZvOkviMSJx4A/viewform?usp=header",
    "requirements_eligibility": "Open to All Doubles Pairs [FEE: ₹900]",
    "registration_fee": "₹900",
    "event_image": "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-bunkasai-artist-gallery-r2",
    "event_name": "Bunkasai: Artist Gallery (Round 2 Applications)",
    "category": "Exhibition/stall",
    "categories": [
      "Exhibition/stall"
    ],
    "date": "2026-10-23",
    "time_start_end": "13:00 - 23:00",
    "time_start": "13:00",
    "time_end": "23:00",
    "venue_zone": "Shantiniketan/Recreational",
    "room_specific": "FLAME Plaza",
    "organizer": "Anime Arcadia",
    "description": "Round 2 of applications! Anime Arcadia is hosting its first flagship fest, Bunkasai. Artists are invited to put up stalls to showcase prints, posters, and other art! No business registration nor fees required (display only). Contact: Saloni (7760694571), Soham (9000932976).",
    "registration_deadline": "2026-10-20 23:59",
    "registration_link": "https://forms.gle/JF81jvFLutTo8wJ19",
    "requirements_eligibility": "Open to All Artists [FEE: Free] [POC_NAME: Saloni] [POC_NUMBER: +91 77606 94571]",
    "poc_name": "Saloni",
    "poc_number": "+91 77606 94571",
    "event_image": "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-thursday-talkies-the-shining",
    "event_name": "Thursday Talkies: The Shining",
    "category": "Performances",
    "categories": [
      "Performances"
    ],
    "date": "2026-10-15",
    "time_start_end": "21:00 - 00:00",
    "time_start": "21:00",
    "time_end": "00:00",
    "venue_zone": "Academics",
    "room_specific": "APJ Abdul Kalam - Room 003",
    "organizer": "First Cut Take 13",
    "description": "First Cut Take 13 presents Thursday Talkies! Specially curated weekly screenings at APJ003. This month’s theme: Celebrating the origins of Horror, kicking off with Stanley Kubrick’s masterpiece, THE SHINING. Jack Torrance accepts a caretaker job at the Overlook Hotel... Receive a cute gift from us at the end!",
    "registration_deadline": "2026-10-15 21:00",
    "requirements_eligibility": "Open to All Film Lovers",
    "event_image": "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-flame-squash-league-2026",
    "event_name": "FLAME Squash League",
    "category": "Competition",
    "categories": [
      "Competition"
    ],
    "date": "2026-10-30",
    "time_start_end": "10:00 - 18:00",
    "time_start": "10:00",
    "time_end": "18:00",
    "venue_zone": "Sports",
    "room_specific": "Arjuna Centre for Sports - Squash Courts",
    "organizer": "FLAME Squash Club",
    "description": "For the first time ever: Introducing FLAME Squash League! Cash prize pool ₹6500+. Format: Each team has 5 players (4 men, 1 woman) competing in Men’s Singles, Women’s Singles, Men’s Doubles, Mixed Doubles, and Men’s Non-Dominant Hand. Limited spots! One league. Every point counts.",
    "registration_deadline": "2026-10-23 23:59",
    "registration_link": "https://forms.gle/HtG3hURAua1t87zr8",
    "requirements_eligibility": "Teams of 5 (4 Men + 1 Woman) · Limited Spots",
    "event_image": "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-mini-tennis-tournament-2026",
    "event_name": "Mini Tennis Tournament",
    "category": "Competition",
    "categories": [
      "Competition"
    ],
    "date": "2026-10-15",
    "time_start_end": "16:30 - 19:30",
    "time_start": "16:30",
    "time_end": "19:30",
    "venue_zone": "Sports",
    "room_specific": "Tennis Courts - Court 1",
    "organizer": "FLAME Tennis Club",
    "description": "Love all, game on! A little competition, a lot of fun, and prize money up for grabs! Winners: ₹1,800, Runners-up: ₹800. Registration Fees: Team Entry ₹130, Individual Entry ₹65 (partners paired up). Contacts: Stuti (8778956270), Aum (8999515151).",
    "registration_deadline": "2026-10-15 16:00",
    "registration_link": "https://forms.gle/AUZibT1TzaYChPT37",
    "requirements_eligibility": "Open to All [FEE: ₹65 - ₹130]",
    "registration_fee": "₹65 - ₹130",
    "event_image": "https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-sociology-mixer-2026",
    "event_name": "Sociology Mixer: Books, Rants & Jeopardy",
    "category": "Academic",
    "categories": [
      "Academic"
    ],
    "date": "2026-10-13",
    "time_start_end": "13:00 - 14:00",
    "time_start": "13:00",
    "time_end": "14:00",
    "venue_zone": "Shantiniketan/Recreational",
    "room_specific": "Shantiniketan Foyer",
    "organizer": "The Sociology Club & Department of Social Sciences",
    "description": "The Sociology Mixer! Thought-provoking book swap, rants about substack essays and youtube lectures, Jeopardy trivia, and free food! Join us for a space to meet people who are equally confused about what is going on with the world right now.",
    "registration_deadline": "2026-10-13 13:00",
    "requirements_eligibility": "Open to All Students [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-fsc-robot-assisted-surgery",
    "event_name": "FSC Faculty Dialogue: Robot Assisted Surgery in Indian Media",
    "category": "Lecture",
    "categories": [
      "Lecture",
      "Academic"
    ],
    "date": "2026-10-16",
    "time_start_end": "14:30 - 16:00",
    "time_start": "14:30",
    "time_end": "16:00",
    "venue_zone": "Academics",
    "room_specific": "APJ Abdul Kalam - Room 006",
    "organizer": "FLAME School of Communication",
    "description": "FSC Faculty Dialogue by Dr. Gaurav Pai, Adjunct Professor, Department of Media and Journalism. Examines robot-assisted surgery in India’s healthcare sector, tension between access and precision, and haptic sensory feedback in surgery. Followed by open discussion over light snacks, tea and coffee.",
    "registration_deadline": "2026-10-16 14:00",
    "requirements_eligibility": "Open to All Students & Faculty [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-blaze-hackathon-2026",
    "event_name": "BLAZE Intra-College Hackathon",
    "category": "Competition",
    "categories": [
      "Competition",
      "Academic"
    ],
    "date": "2026-10-30",
    "time_start_end": "21:30 - 23:30",
    "time_start": "21:30",
    "time_end": "23:30",
    "venue_zone": "Academics",
    "room_specific": "Chanakya - Room 001",
    "organizer": "FEL BLAZE & Student Activities",
    "description": "Got an idea worth building? High-impact business and strategy challenge! Bring together thinkers, creators, and problem-solvers across every major (Finance, Marketing, Design, Tech, Humanities) to tackle a real-world case study. Winning team gets direct entry to Bid & Build: Blaze Hackathon! Solo: ₹100, Team: ₹450 (teams of 4-5, solo signups matched).",
    "registration_deadline": "2026-10-25 23:59",
    "registration_link": "https://forms.gle/M2p5QLGpGUrBJafi8",
    "requirements_eligibility": "Open to ALL FLAME students (Teams of 4-5) [FEE: ₹100 - ₹450]",
    "registration_fee": "₹100 - ₹450",
    "event_image": "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-crwbh-health-wellbeing-talk",
    "event_name": "What Shapes Our Lives? Health, Work and Wellbeing in India",
    "category": "Lecture",
    "categories": [
      "Lecture",
      "Academic"
    ],
    "date": "2026-10-15",
    "time_start_end": "15:10 - 16:10",
    "time_start": "15:10",
    "time_end": "16:10",
    "venue_zone": "Academics",
    "room_specific": "Ramanujan - Room 001",
    "organizer": "Centre for Research in Wellbeing and Happiness (CRWBH)",
    "description": "Distinguished Talk by Dr. Sohini Paul (LEAD at Krea University / IFMR). Drawing on qualitative research on girls’ school-to-work pathways in Bihar, quantitative analysis of maternal education and child health, and rapid review of STI/HIV vulnerability among adolescent girls and young women.",
    "registration_deadline": "2026-10-15 15:00",
    "requirements_eligibility": "Open to All Students & Faculty [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "tiyana.shah@flame.edu.in"
  },
  {
    "id": "evt-inter-house-music-2026",
    "event_name": "Inter-House Music: The Stage Is Calling!!",
    "category": "Performances",
    "categories": [
      "Performances"
    ],
    "date": "2026-11-29",
    "time_start_end": "21:00 - 23:30",
    "time_start": "21:00",
    "time_end": "23:30",
    "venue_zone": "Academics",
    "room_specific": "Chandragupta Amphitheatre",
    "organizer": "Cultural Committee",
    "poc_name": "Anvi Bhojnagarwala & Dhritee Bhardwaj",
    "poc_number": "+91 99033 38832 / +91 63608 03341",
    "description": "The musicians are ready, the stage is set, and the houses are all geared up to bring the music to life! Duet performances (two voices, one performance) and Band showdowns. Come make noise for your house and fill the amphitheatre with music and house spirit!",
    "requirements_eligibility": "Open to All Cohorts [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "culturalcommittee@flame.edu.in"
  },
  {
    "id": "evt-ffic-10th-session-sageone-2026",
    "event_name": "FFIC 10th Session: SageOne Fund Manager Guest Lecture",
    "category": "Lecture",
    "categories": [
      "Lecture",
      "Academic"
    ],
    "date": "2026-11-30",
    "time_start_end": "21:00 - 23:00",
    "time_start": "21:00",
    "time_end": "23:00",
    "venue_zone": "Academics",
    "room_specific": "APJ001",
    "organizer": "FLAME Finance and Investment Club (FFIC)",
    "description": "Hosting Mr. Kshitij Kaji, CFA, Vice President, Research and Fund Manager of SageOne Large & Midcap Portfolio. 9:00 - 10:00 PM: Equity Research Challenge presentations (Foundation Batch); 10:00 - 11:00 PM: Session on spotting megatrends, qualitative business factors, and behavioural finance in midsized companies.",
    "requirements_eligibility": "Open to All Students [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "ffic@flame.edu.in"
  },
  {
    "id": "evt-awc-movie-screening-ohh-my-dog",
    "event_name": "AWC Movie Screening: Ohh My Dog",
    "category": "Community welfare",
    "categories": [
      "Community welfare"
    ],
    "date": "2026-11-28",
    "time_start_end": "21:00 - 23:00",
    "time_start": "21:00",
    "time_end": "23:00",
    "venue_zone": "Academics",
    "room_specific": "RNJ002",
    "organizer": "FLAME Animal Welfare Committee",
    "description": "A heartwarming film about the bond between a boy and his dog, and the importance of compassion towards animals. Plus favourite AWC merch and goodies up for grabs!",
    "requirements_eligibility": "Open to All Students [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "animalwelfare@flame.edu.in"
  },
  {
    "id": "evt-round-table-insight-2026",
    "event_name": "Insight by The Round Table: UG1 Mentorship",
    "category": "Workshop",
    "categories": [
      "Workshop",
      "Academic"
    ],
    "date": "2026-11-30",
    "time_start_end": "21:00 - 23:00",
    "time_start": "21:00",
    "time_end": "23:00",
    "venue_zone": "Shantiniketan/Recreational",
    "room_specific": "Shantiniketan Auditorium",
    "organizer": "The Round Table",
    "registration_link": "https://docs.google.com/forms/d/e/1FAIpQLSeJ0j0aYzgZ4uBaUq9OkgxcFk5C6LJiD-h1kk3uqZrq47qSlA/viewform?usp=dialog",
    "description": "Be the person you wish you had to guide your journey — be someone's Gandalf! Volunteer to guide UG1s on navigating college life, course selection, and majors. UG1s, bring all your questions across all disciplines!",
    "requirements_eligibility": "Open to All Cohorts (Mentors & UG1 Mentees) [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "theroundtable@flame.edu.in"
  },
  {
    "id": "evt-dap-orientation-ug1-2026",
    "event_name": "DAP Orientation Session for UG1 Students",
    "category": "Academic",
    "categories": [
      "Academic",
      "Lecture"
    ],
    "date": "2026-11-28",
    "time_start_end": "12:00 - 12:55",
    "time_start": "12:00",
    "time_end": "12:55",
    "venue_zone": "Academics",
    "room_specific": "Online Webinar (Zoom)",
    "organizer": "FLAME DAP Committee",
    "registration_link": "https://flameuniversity.zoom.us/j/95570482595",
    "description": "Webinar explaining the Developmental Activities Program (DAP) 2-credit summer NGO social internship in full detail and answering student questions. Led by Prof. Sanjal Shastri, Chair, DAP Committee. (Zoom Passcode: 603668)",
    "requirements_eligibility": "Mandatory for all UG1 Students [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "dap@flame.edu.in"
  },
  {
    "id": "evt-bollywood-night-kkhh-2026",
    "event_name": "Bollywood Night: Kuch Kuch Hota Hai Special Screening",
    "category": "Performances",
    "categories": [
      "Performances"
    ],
    "date": "2026-11-26",
    "time_start_end": "20:30 - 23:30",
    "time_start": "20:30",
    "time_end": "23:30",
    "venue_zone": "Shantiniketan/Recreational",
    "room_specific": "Shantiniketan Auditorium",
    "organizer": "WageIndicator Research Lab @ FLAME",
    "registration_link": "https://youtu.be/MHoDCfQ7khk",
    "description": "Relive nostalgia, romance, friendship and unforgettable moments of Bollywood classic Kuch Kuch Hota Hai! Photobooth, memories with friends, and Bollywood vibes as part of the 2nd International Conference on Work, Wages and Workforce.",
    "requirements_eligibility": "Open to All FLAME Community [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "wageindicator@flame.edu.in"
  },
  {
    "id": "evt-fbcc-live-projects-2026",
    "item_type": "application",
    "event_name": "Live Projects by FB&CC: Work With Actual Companies",
    "category": "Academic",
    "categories": [
      "Academic",
      "Workshop"
    ],
    "date": "2026-11-26",
    "startDate": "2026-11-26",
    "endDate": "2026-12-03",
    "time_start_end": "All Day (Applications Open)",
    "time_start": "09:00",
    "time_end": "23:59",
    "venue_zone": "Academics",
    "room_specific": "Campus-Wide / Remote",
    "organizer": "FLAME Business & Consulting Club (FB&CC)",
    "registration_deadline": "2026-12-03 23:59",
    "registration_link": "https://docs.google.com/forms/d/e/1FAIpQLSd9h9QrK0bF2kK0StmX-TsjmZ-9NJQz7h7YfORfRwwl7g6ECg/viewform?usp=dialog",
    "description": "Build real work experience, enhance your CV, and connect directly with industry professionals and FLAME alumni. Offers short-term consulting projects and internships across finance, marketing, design, analytics, psychology, and research. Flexible and stipend-backed.",
    "requirements_eligibility": "Open to All Majors, Minors & Cohorts [STIPEND: Paid / Flexible]",
    "event_image": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "business.consultingclub@flame.edu.in"
  },
  {
    "id": "evt-celc-constitution-quiz-2026",
    "event_name": "Constitution Day: Interactive Quiz & Book Exhibition",
    "category": "Competition",
    "categories": [
      "Competition",
      "Academic"
    ],
    "date": "2026-11-26",
    "time_start_end": "16:15 - 18:10",
    "time_start": "16:15",
    "time_end": "18:10",
    "venue_zone": "Academics",
    "room_specific": "APJ001",
    "organizer": "FLAME Constitution & Electoral Literacy Club (CELC)",
    "registration_link": "https://forms.gle/A7oJhw9vK1Y3XVpt6",
    "description": "Celebrating 77 years of the Constitution! Interactive KBC-style Constitution Quiz with Amazon vouchers up to ₹5,000, 100+ book exhibition in Vivekananda Library foyer with free candy & stickers, and announcement of the Haq magazine essay competition with The Ellipsis Club.",
    "requirements_eligibility": "Open to All Students [Prizes: Up to ₹5,000 Amazon Vouchers]",
    "event_image": "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "celc@flame.edu.in"
  },
  {
    "id": "evt-her-campus-nykaa-kbeauty-quiz-2026",
    "event_name": "Her Campus x Nykaa: K-Beauty Quiz",
    "category": "Competition",
    "categories": [
      "Competition"
    ],
    "date": "2026-11-30",
    "time_start_end": "21:00 - 22:30",
    "time_start": "21:00",
    "time_end": "22:30",
    "venue_zone": "Academics",
    "room_specific": "Chandragupta LC C&D",
    "organizer": "Her Campus x Nykaa",
    "registration_link": "https://forms.gle/fuDQXB6dBiuDVC1EA",
    "description": "Think you know everything about skincare, makeup, and beauty? Test your K-Beauty knowledge, win an exciting ₹5,000 Nykaa gift voucher, and connect with other beauty enthusiasts! Bonus points for students creating content. Limited seats on first-come, first-served basis.",
    "requirements_eligibility": "Open to All Students [Prizes: ₹5,000 Nykaa Voucher]",
    "event_image": "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "hercampus@flame.edu.in"
  },
  {
    "id": "evt-art-club-mehendi-stall-2026",
    "event_name": "WageIndicator x Art Club: Mehendi Stall at Mela",
    "category": "Exhibition/stall",
    "categories": [
      "Exhibition/stall",
      "Community welfare"
    ],
    "date": "2026-11-30",
    "time_start_end": "20:00 - 23:00",
    "time_start": "20:00",
    "time_end": "23:00",
    "venue_zone": "Shantiniketan/Recreational",
    "room_specific": "FLAME Plaza",
    "organizer": "FLAME Art Club",
    "registration_link": "https://docs.google.com/forms/d/e/1FAIpQLScOCbaxzxG4-g0J9VzCNISjIFkmy1XjCGpm1p_0cg_MhXr3kg/viewform?usp=header",
    "description": "Turn hands into works of art! Showcase your patterns, be part of the conference festivities, and earn while you create. This is a paid volunteering opportunity where student artists are compensated for every mehendi design applied.",
    "requirements_eligibility": "Student Artists · Paid Volunteering Opportunity",
    "event_image": "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "artclub@flame.edu.in"
  },
  {
    "id": "evt-psychology-mixer-2026",
    "event_name": "Psychology Mixer: Explore Major & Minor Pathways",
    "category": "Academic",
    "categories": [
      "Academic"
    ],
    "date": "2026-11-26",
    "time_start_end": "15:00 - 16:00",
    "time_start": "15:00",
    "time_end": "16:00",
    "venue_zone": "Shantiniketan/Recreational",
    "room_specific": "Shantiniketan Foyer",
    "organizer": "Department of Psychological Sciences",
    "poc_name": "Dr. Sairaj M. Patki",
    "poc_number": "+91 99 21 603 393",
    "description": "Learn more about what you can do with a Psychology Major or Minor — courses, research opportunities with faculty, and career pathways. Meet psychology students and faculty, enjoy interactive games, snacks, and collect fun stickers as you explore the stalls!",
    "requirements_eligibility": "Open to UG1 & Psychology Students [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "sairaj.patki@flame.edu.in"
  },
  {
    "id": "evt-marketing-ug-info-2026",
    "event_name": "Curious about Marketing? Explore Major & Minor Pathways",
    "category": "Academic",
    "categories": [
      "Academic",
      "Lecture"
    ],
    "date": "2026-11-26",
    "time_start_end": "11:00 - 17:00",
    "time_start": "11:00",
    "time_end": "17:00",
    "venue_zone": "Academics",
    "room_specific": "FLAME School of Business",
    "organizer": "Department of Marketing, FSB",
    "description": "Every brand you love, every ad you could not scroll past, every product in your cart: someone studied the minds behind those choices. Explore Marketing as a Major in BBA/BBA (Honours) or as a Minor. Discover hands-on learning through live projects, MARKiT club, and faculty guidance.",
    "requirements_eligibility": "Open to All UG Students [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
    "status": "Completed",
    "submitted_by": "neha.yadav@flame.edu.in"
  },
  {
    "id": "evt-wageindicator-conference-2026",
    "event_name": "2nd International Conference on Work, Wages and Workforce",
    "category": "Lecture",
    "categories": [
      "Lecture",
      "Academic"
    ],
    "date": "2026-11-30",
    "startDate": "2026-11-30",
    "endDate": "2026-12-01",
    "time_start_end": "09:00 - 18:00 (Two-Day Summit)",
    "time_start": "09:00",
    "time_end": "18:00",
    "venue_zone": "Shantiniketan/Recreational",
    "room_specific": "Shantiniketan Auditorium",
    "organizer": "WageIndicator Research Lab @ FLAME",
    "registration_link": "https://docs.google.com/forms/d/e/1FAIpQLSetjIe0z_4vZVQVnz4cBViBtkFAcMJ7j_SwtC4WcglLlzEFrA/viewform?pli=1",
    "description": "Global gathering of 150+ delegates from 55+ countries examining living wages, social security, and AI's impact on the labour force. Keynotes from Dr. V. Anantha Nageswaran (Chief Economic Adviser to GoI), ILO Geneva, World Bank, NSDC, and IIM Ahmedabad. Day 1: Wages of the Future; Day 2: Workforce of the Future.",
    "requirements_eligibility": "Open to All FLAME Students, Faculty & Staff [Smart Casual / Free Entry]",
    "event_image": "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "wageindicator@flame.edu.in"
  },
  {
    "id": "evt-cultural-night-mela-2026",
    "event_name": "Cultural Night & Mela (Work, Wages & Workforce Conference)",
    "category": "Performances",
    "categories": [
      "Performances"
    ],
    "date": "2026-11-30",
    "time_start_end": "21:00 - 23:30",
    "time_start": "21:00",
    "time_end": "23:30",
    "venue_zone": "Shantiniketan/Recreational",
    "room_specific": "Shantiniketan Auditorium & Plaza",
    "organizer": "WageIndicator Research Lab @ FLAME",
    "registration_link": "https://docs.google.com/forms/d/e/1FAIpQLSetjIe0z_4vZVQVnz4cBViBtkFAcMJ7j_SwtC4WcglLlzEFrA/viewform?pli=1",
    "description": "The Mela will be open throughout the day offering festive stalls, games, and experiences for the FLAME community. Join us for an energetic evening of vibrant cultural performances starting sharply at 9:00 PM at Shantiniketan Auditorium!",
    "requirements_eligibility": "Open to All FLAME Community [FEE: Free]",
    "event_image": "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=800&q=80",
    "status": "Upcoming",
    "submitted_by": "wageindicator@flame.edu.in"
  }
];

// ==============================================================================
// POST-EVENT COMPLETION & TIMESTAMPS
// ==============================================================================
export const getEventEndTimestamp = (event: EventItem): number => {
  const dateStr = event.date;
  let endHour = 23;
  let endMinute = 59;

  if (event.time_end) {
    const parts = event.time_end.split(':');
    if (parts.length >= 2) {
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      endHour = !isNaN(h) ? h : 23;
      endMinute = !isNaN(m) ? m : 59;
    }
  } else if (event.time_start_end && event.time_start_end.includes('-')) {
    const endPart = event.time_start_end.split('-')[1]?.trim();
    if (endPart) {
      const match = endPart.match(/(\d{1,2}):(\d{2})/);
      if (match) {
        const h = parseInt(match[1], 10);
        const m = parseInt(match[2], 10);
        endHour = !isNaN(h) ? h : 23;
        endMinute = !isNaN(m) ? m : 59;
      }
    }
  }

  const d = new Date(`${dateStr}T${String(endHour).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}:00`);
  return isNaN(d.getTime()) ? new Date(dateStr).getTime() + (24 * 60 * 60 * 1000) : d.getTime();
};

export const isEventCompletedOrDone = (event: EventItem): boolean => {
  if (event.status === 'Completed') return true;
  if (typeof window === 'undefined') return false;
  return Date.now() >= getEventEndTimestamp(event);
};

/**
 * Evaluates whether an event remains active on the public discovery feeds.
 * Rules:
 * 1. If the user has FAVOURITED the event, it ALWAYS remains on their discovery board,
 *    even after 48 hours of it ending.
 * 2. If the user unfavourites it (or hasn't favourited it), it is removed from the discovery
 *    board after 48 hours (2 days) post-completion.
 */
export const isEventActive = (
  event: EventItem,
  favouriteEventIds: string[] = []
): boolean => {
  // If the user favourited this event, it ALWAYS remains on their discovery board!
  if (favouriteEventIds.includes(event.id)) {
    return true;
  }

  if (!event.date) return true;
  if (typeof window === 'undefined') return true;

  const endMs = getEventEndTimestamp(event);
  const twoDaysMs = 48 * 60 * 60 * 1000; // 48 hours (2 days) post-completion
  const expirationTimestamp = endMs + twoDaysMs;

  return Date.now() <= expirationTimestamp;
};

// ==============================================================================
// RATE LIMITING & EXEMPTIONS
// ==============================================================================
import { ADMIN_EMAILS, isUserAdmin } from './permissions';

export const ADMIN_EXEMPT_EMAILS = ADMIN_EMAILS;

export const isAdminModerator = (email?: string): boolean => {
  return isUserAdmin(email);
};

export const isExemptFromEventPostRateLimit = (email?: string): boolean => {
  return isUserAdmin(email);
};

export const EVENT_POST_RATE_LIMIT = 2; // Maximum 2 events per hour for non-exempt accounts
export const EVENT_POST_WINDOW_MS = 60 * 60 * 1000; // 1 hour

export interface EventPostRateLimitResult {
  allowed: boolean;
  count: number;
  minutesLeft: number;
  reason?: string;
  isExempt: boolean;
}

export const checkEventPostRateLimit = (
  userEmail: string | undefined,
  events: EventItem[] = []
): EventPostRateLimitResult => {
  if (!userEmail) {
    return { 
      allowed: false, 
      count: 0, 
      minutesLeft: 0, 
      reason: 'Please sign in with your FLAME email to post events.',
      isExempt: false 
    };
  }

  const normalizedEmail = userEmail.toLowerCase().trim();
  if (isExemptFromEventPostRateLimit(normalizedEmail)) {
    return { allowed: true, count: 0, minutesLeft: 0, isExempt: true };
  }

  const now = Date.now();
  const windowStart = now - EVENT_POST_WINDOW_MS;

  // 1. Gather timestamps from live events posted by this user
  const recentEvents = events.filter((e) => {
    if (!e.submitted_by) return false;
    if (e.submitted_by.toLowerCase().trim() !== normalizedEmail) return false;
    if (!e.created_at) return false;
    const createdMs = new Date(e.created_at).getTime();
    return !isNaN(createdMs) && createdMs > windowStart;
  });

  // 2. Gather timestamps from local audit storage
  let localTimestamps: number[] = [];
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem(`flame_fomo_post_history_${normalizedEmail}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          localTimestamps = parsed.filter((t) => typeof t === 'number' && t > windowStart);
        }
      }
    }
  } catch {
    // Ignore storage parse errors
  }

  // Combine unique timestamps
  const allTimestamps = Array.from(new Set([
    ...recentEvents.map((e) => new Date(e.created_at!).getTime()),
    ...localTimestamps,
  ])).sort((a, b) => a - b);

  const count = allTimestamps.length;

  if (count >= EVENT_POST_RATE_LIMIT) {
    const oldestInWindow = allTimestamps[0];
    const msLeft = (oldestInWindow + EVENT_POST_WINDOW_MS) - now;
    const minutesLeft = Math.max(1, Math.ceil(msLeft / (60 * 1000)));
    return {
      allowed: false,
      count,
      minutesLeft,
      reason: `Hourly posting limit reached: You can post up to 2 events per hour. Please wait ${minutesLeft} minute(s) before posting again.`,
      isExempt: false,
    };
  }

  return { allowed: true, count, minutesLeft: 0, isExempt: false };
};

// ==============================================================================
// POST-EVENT REVIEW ELIGIBILITY (2 DAYS POST-COMPLETION FOR "I'M GOING" ATTENDEES)
// ==============================================================================

export interface EventReviewEligibilityResult {
  isDone: boolean;
  isWithin48h: boolean;
  isUserGoing: boolean;
  canReview: boolean;
  reason?: string;
  hoursLeft?: number;
}

export const checkEventReviewEligibility = (
  event: EventItem,
  user: { flame_email?: string; going_events?: string[] } | null
): EventReviewEligibilityResult => {
  const isDone = isEventCompletedOrDone(event);
  const endMs = getEventEndTimestamp(event);
  const twoDaysMs = 48 * 60 * 60 * 1000;
  const now = Date.now();
  const isWithin48h = isDone && now <= endMs + twoDaysMs;
  const isUserGoing = Boolean(user && user.going_events && user.going_events.includes(event.id));

  const msLeft = (endMs + twoDaysMs) - now;
  const hoursLeft = Math.max(0, Math.ceil(msLeft / (60 * 60 * 1000)));

  if (!isDone) {
    return {
      isDone: false,
      isWithin48h: false,
      isUserGoing,
      canReview: false,
      reason: 'Reviews are only open after the event has taken place.',
      hoursLeft: 0,
    };
  }

  if (!isWithin48h) {
    return {
      isDone: true,
      isWithin48h: false,
      isUserGoing,
      canReview: false,
      reason: 'The 48-hour review window has closed. Reviews are accepted within 2 days of event completion.',
      hoursLeft: 0,
    };
  }

  if (!user || !user.flame_email) {
    return {
      isDone: true,
      isWithin48h: true,
      isUserGoing: false,
      canReview: false,
      reason: 'Please sign in with your FLAME email to verify your event attendance.',
      hoursLeft,
    };
  }

  if (!isUserGoing) {
    return {
      isDone: true,
      isWithin48h: true,
      isUserGoing: false,
      canReview: false,
      reason: "Verified attendees only: You can only review events you marked as \"I'm Going\".",
      hoursLeft,
    };
  }

  return {
    isDone: true,
    isWithin48h: true,
    isUserGoing: true,
    canReview: true,
    hoursLeft,
  };
};

/**
 * Calculates total saved count for an event, considering saved_users array,
 * direct saved_count field, and locally saved events.
 */
export const getEventSavedCount = (event: EventItem, savedEventIds: string[] = []): number => {
  const usersCount = Array.isArray(event.saved_users) ? event.saved_users.length : 0;
  const directCount = typeof event.saved_count === 'number' ? event.saved_count : 0;
  const count = Math.max(usersCount, directCount);
  if (savedEventIds.includes(event.id) && count === 0) return 1;
  return count;
};

/**
 * Calculates total going count for an event, considering going_users array,
 * direct going_count field, and locally marked going events.
 */
export const getEventGoingCount = (event: EventItem, goingEventIds: string[] = []): number => {
  const usersCount = Array.isArray(event.going_users) ? event.going_users.length : 0;
  const directCount = typeof event.going_count === 'number' ? event.going_count : 0;
  const count = Math.max(usersCount, directCount);
  if (goingEventIds.includes(event.id) && count === 0) return 1;
  return count;
};

/**
 * Calculates total favourite count for an event, considering favourite_users array,
 * direct favourite_count field, and locally marked favourite events.
 */
export const getEventFavouriteCount = (event: EventItem, favEventIds: string[] = []): number => {
  const usersCount = Array.isArray(event.favourite_users) ? event.favourite_users.length : 0;
  const directCount = typeof event.favourite_count === 'number' ? event.favourite_count : 0;
  const count = Math.max(usersCount, directCount);
  if (favEventIds.includes(event.id) && count === 0) return 1;
  return count;
};

