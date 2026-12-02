import { ChapterId, ChapterMeta, EndingId, LoreDocument } from './types';

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 1,
    title: 'The Forgotten Village',
    hindiTitle: 'अध्याय १ · देवगढ़ की भोर',
    location: 'Devgarh Village & Zamindar Haveli',
    summary:
      'Following his missing father’s final letter, Aarav enters the abandoned village of Devgarh beneath an unnaturally bright full moon, stepping into a decaying colonial haveli hiding ancient secrets.',
    image: '/src/assets/images/menu_purnima_haveli_1796199111088.jpg',
    initialObjective: 'Explore Devgarh village and gain entry into the Zamindar Haveli.',
  },
  {
    id: 2,
    title: 'The Silent Hospital',
    hindiTitle: 'अध्याय २ · मौन चिकित्सालय',
    location: 'Devgarh Rural Sanatorium',
    summary:
      'The underground passage leads beneath the old sanatorium where patients were quarantined during the 1984 Purnima outbreak. Something still roams the flooded surgical wards.',
    image: '/src/assets/images/chapter_hospital_ward_1796199112916.jpg',
    initialObjective: 'Restore emergency power and unlock the Operation Theatre.',
  },
  {
    id: 3,
    title: 'Temple of Purnima',
    hindiTitle: 'अध्याय ३ · पूर्णिमा मंदिर',
    location: 'Chandrika Stone Mandir',
    summary:
      'Deep in the mist-choked gorge stands a thousand-year-old lunar temple whose carvings depict the eclipse ritual. Align the Nakshatra pillars to open the subterranean sanctum.',
    image: '/src/assets/images/chapter_temple_sanctum_1796199112781.jpg',
    initialObjective: 'Align the three Nakshatra stone pillars inside the Mandapam.',
  },
  {
    id: 4,
    title: 'The Other Side',
    hindiTitle: 'अध्याय ४ · परलोक की छाया',
    location: 'Shattered Eclipse Dimension',
    summary:
      'Crossing the temple threshold rips Aarav into a fractured mirror reality where colonial arches float in an obsidian sky and lunar wraiths hunt every beam of light.',
    image: '/src/assets/images/chapter_other_side_lab_1796199114047.jpg',
    initialObjective: 'Attune the three Resonance Crystals to stabilize the dimensional bridge.',
  },
  {
    id: 5,
    title: 'The Forgotten Experiment',
    hindiTitle: 'अध्याय ५ · विस्मृत प्रयोगशाला',
    location: 'Project Soma Underground Bunker',
    summary:
      'Beneath the dimensional tear lies a secret research bunker built in the 1980s. Aarav uncovers his father Vikramaditya’s recordings—and the bio-supernatural horror born here.',
    image: '/src/assets/images/chapter_other_side_lab_1796199114047.jpg',
    initialObjective: 'Locate 3 Power Fuses to override Bio-Containment Gate B.',
  },
  {
    id: 6,
    title: 'The Final Gateway',
    hindiTitle: 'अध्याय ६ · अंतिम महाद्वार',
    location: 'Sanctum of the Lunar Eclipse',
    summary:
      'At the heart of the Purnima rift awaits the Mahapurnima Avatar. Defeat the guardian and decide the fate of Devgarh, your father, and the waking world.',
    image: '/src/assets/images/chapter_temple_sanctum_1796199112781.jpg',
    initialObjective: 'Confront the Mahapurnima Avatar and seal—or claim—the Gateway.',
  },
];

export const LORE_DOCUMENTS: Record<string, LoreDocument> = {
  doc_fathers_letter: {
    id: 'doc_fathers_letter',
    chapter: 1,
    title: 'Letter from Vikramaditya Sen',
    author: 'Dr. Vikramaditya Sen',
    date: '14 Kartik, 2024',
    body: 'Aarav, if this letter reaches you, do not look for me at the university. Devgarh was never abandoned due to drought—it was erased from survey maps after the 1984 Kartik Purnima. Check the Zamindar Haveli library. The lunar dial hides the descent to Project Soma. Trust no shadow when the moon peaks.',
    isEvidence: true,
  },
  doc_haveli_ledger: {
    id: 'doc_haveli_ledger',
    chapter: 1,
    title: 'Zamindar’s Kitchen & Cellar Ledger',
    author: 'Raghavendra Pratap',
    date: 'November 1984',
    body: 'The servants refused to enter the Master Bedroom after midnight. They swear the grand staircase shifts when the moon hits the courtyard well. I locked the Brass Haveli Key inside the Library’s Lunar Dial—set the phases to Full, Crescent, and Eclipse (III - I - IV) to open the secret study.',
  },
  doc_village_chronicle: {
    id: 'doc_village_chronicle',
    chapter: 1,
    title: 'Torn Panchayat Notice',
    author: 'Devgarh Gram Sabha',
    date: 'October 1984',
    body: 'All villagers are instructed to extinguish lamps before 11 PM on Purnima night. The doctors from the new Sanatorium have cordoned off the north trail. Anyone hearing distant temple bells from below the well must remain indoors.',
    isEvidence: true,
  },
  doc_hospital_intake: {
    id: 'doc_hospital_intake',
    chapter: 2,
    title: 'Quarantine Ward Intake #409',
    author: 'Dr. M. Kulkarni',
    date: '19 Nov 1984',
    body: 'Patients exposed to the temple cavern mist exhibit bioluminescent sclera and extreme photophobia, yet their shadows detach under UV lamps. Operation Theatre keypad has been changed to the year of the first lunar rift: 1984.',
  },
  doc_nurse_diary: {
    id: 'doc_nurse_diary',
    chapter: 2,
    title: 'Nurse Shalini’s Torn Page',
    author: 'Shalini Verma',
    date: '23 Nov 1984',
    body: 'Dr. Sen argued with the military observers tonight. He tried to shut down the underground extraction pipes feeding the Operation Theatre. They dragged Subject-09 into the morgue tunnel. I hid the Morgue Keycard near the emergency switchboard.',
    isEvidence: true,
  },
  doc_temple_inscription: {
    id: 'doc_temple_inscription',
    chapter: 3,
    title: 'Chandrika Mandir Copper Plate',
    author: 'Unknown Acharya',
    date: 'c. 11th Century',
    body: 'When Rohini, Ashwini, and Krittika align beneath the Blood Purnima, the veil between Lokas thins. Rotate the three Mandapam pillars until every glyph faces the Sanctum Moon (North) to unseal the Chaya-Dwar.',
  },
  doc_father_temple_note: {
    id: 'doc_father_temple_note',
    chapter: 3,
    title: 'Vikramaditya’s Field Sketch',
    author: 'Dr. Vikramaditya Sen',
    date: '2 Nov 2024',
    body: 'The temple wasn’t built to worship a demon—it was built as a dampener! My team in 1984 misunderstood the inscriptions and drilled right into the containment seal. I am going through the threshold to reverse the polarity from the Other Side.',
    isEvidence: true,
  },
  doc_dimension_echo: {
    id: 'doc_dimension_echo',
    chapter: 4,
    title: 'Crystallized Memory Fragment',
    author: 'Echo of Devgarh',
    date: 'Timeless',
    body: 'Every stone pulled into the Eclipse Dimension remembers its mirror in the mortal world. Touch the three crimson Resonance Crystals in sequence to anchor reality long enough to reach the subterranean bunker.',
  },
  doc_project_soma: {
    id: 'doc_project_soma',
    chapter: 5,
    title: 'Classified Dossier: PROJECT SOMA',
    author: 'Directorate of Anomalous Research',
    date: '1984-12-01',
    body: 'Project Soma harvested lunar-phase resonance from the Chandrika fault line. After Containment Breach Gamma, Dr. Vikramaditya Sen sabotaged the main reactor and sealed himself inside Chamber Zero to keep the Mahapurnima Avatar dormant.',
    isEvidence: true,
  },
  doc_father_final_log: {
    id: 'doc_father_final_log',
    chapter: 5,
    title: 'Vikramaditya’s Final Voice Transcript',
    author: 'Dr. Vikramaditya Sen',
    date: 'Recent',
    body: 'Aarav... if you are reading this inside Lab B, you carry my bloodline—the only harmonic frequency that can shatter the Gateway without releasing the entity. Collect all evidence of Project Soma and reach the Resonant Seal at the Final Altar. Do not let it take you.',
    isEvidence: true,
  },
};

export interface EndingInfo {
  id: EndingId;
  title: string;
  hindiTitle: string;
  subtitle: string;
  description: string;
  accentColor: string;
}

export const ENDINGS: Record<EndingId, EndingInfo> = {
  ESCAPE: {
    id: 'ESCAPE',
    title: 'Ending I — Dawn Beyond Devgarh',
    hindiTitle: 'मुक्ति · भोर की किरण',
    subtitle: 'Survival Through Flight',
    description:
      'Wounded yet unbroken, Aarav sprints through the collapsing dimensional rift as the Mahapurnima Avatar screeches behind him. Emerging onto the mist-drenched ridge above Devgarh as the first amber rays of dawn scatter the full moon, he survives—knowing the village’s buried gateway still hums beneath the earth.',
    accentColor: '#d97706',
  },
  SACRIFICE: {
    id: 'SACRIFICE',
    title: 'Ending II — The Silver Seal',
    hindiTitle: 'बलिदान · चंद्र-बंध',
    subtitle: 'Aarav Closes the Rift Forever',
    description:
      'Refusing to let the Purnima curse spread beyond Devgarh, Aarav steps directly into the incandescent core of the Final Gateway. Channeling the temple seal with his own life force, the crimson moon shatters in silence—forever locking the Other Side away from humanity.',
    accentColor: '#94a3b8',
  },
  DARKNESS: {
    id: 'DARKNESS',
    title: 'Ending III — Vessel of the Eclipse',
    hindiTitle: 'अंधकार · ग्रहण का अवतार',
    subtitle: 'Consumed by the Purnima',
    description:
      'Exhausted and mesmerized by the whispers promising his father’s return, Aarav touches the Obsidian Crown. Shadows coil around his spine as the sky above Devgarh turns eternally crimson. The village awakens—not saved, but reborn under a new, merciless lord of the full moon.',
    accentColor: '#dc2626',
  },
  SECRET: {
    id: 'SECRET',
    title: 'Ending IV — Truth of Project Soma',
    hindiTitle: 'सत्य · सोम का रहस्य',
    subtitle: 'True Ending — Father & Son Reunited',
    description:
      'Armed with every hidden Project Soma dossier and his father’s field evidence, Aarav recognizes the Resonant Harmonic hidden inside the Final Altar. Together with Vikramaditya’s trapped spirit, they invert the 1984 containment frequency—permanently purifying the Chandrika fault line and walking out of Devgarh together into the morning light.',
    accentColor: '#eab308',
  },
};

export const CHAPTER_OBJECTIVES: Record<ChapterId, string[]> = {
  1: [
    'Follow the lantern-lit trail into Devgarh village and reach the Haveli gate.',
    'Find the Haveli Entrance Key inside the abandoned village cottage or well.',
    'Unlock the Zamindar Haveli and solve the Library Lunar Dial (Code: 3-1-4).',
    'Unlock the Master Bedroom to recover the Revolver & Basement Key, then descend into the Underground Tunnel.',
  ],
  2: [
    'Enter the Silent Hospital reception and locate the Emergency Power Switch.',
    'Restore power to unlock the Operation Theatre (Keypad: 1984) and recover the Morgue Keycard.',
    'Defeat or evade the Hospital Experiment and escape through the Morgue Passage.',
  ],
  3: [
    'Cross the misty temple courtyard into the carved Chandrika Mandapam.',
    'Align all 3 Nakshatra Pillars toward the North Sanctum Moon.',
    'Defeat the Temple Guardian and enter the subterranean Chaya-Dwar.',
  ],
  4: [
    'Navigate the floating fractured ruins of the Other Side.',
    'Attune all 3 Crimson Resonance Crystals to materialize the Eclipse Bridge.',
    'Cross the void bridge into the submerged Project Soma bunker.',
  ],
  5: [
    'Search the containment wings for 3 Power Fuses.',
    'Insert the fuses at the Main Reactor Terminal to unseal Bio-Containment Gate B.',
    'Survive the Purnima Demon ambush and enter the Final Gateway lift.',
  ],
  6: [
    'Cross the Ritual Bridge into the Sanctum of the Lunar Eclipse.',
    'Defeat the Mahapurnima Avatar across its lunar phases.',
    'Approach the Final Gateway Altar and choose your fate.',
  ],
};
