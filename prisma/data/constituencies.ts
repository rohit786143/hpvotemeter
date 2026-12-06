import type { ReservationCategory } from "@prisma/client";

export interface ConstituencySeed {
  number: number;
  name: string;
  nameHi: string;
  district: string;
  districtHi: string;
  slug: string;
  category: ReservationCategory;
}

/**
 * Official 68 Himachal Pradesh Legislative Assembly Constituencies
 * Verified against Election Commission of India (ECI) Delimitation Order:
 * 48 General (GEN), 17 Scheduled Castes (SC), 3 Scheduled Tribes (ST) across 12 districts.
 */
export const HP_CONSTITUENCIES: ConstituencySeed[] = [
  // Chamba District (1-5)
  { number: 1, name: "Churah", nameHi: "चुराह", district: "Chamba", districtHi: "चम्बा", slug: "churah", category: "SC" },
  { number: 2, name: "Bharmour", nameHi: "भरमौर", district: "Chamba", districtHi: "चम्बा", slug: "bharmour", category: "ST" },
  { number: 3, name: "Chamba", nameHi: "चम्बा", district: "Chamba", districtHi: "चम्बा", slug: "chamba", category: "GEN" },
  { number: 4, name: "Dalhousie", nameHi: "डलहौज़ी", district: "Chamba", districtHi: "चम्बा", slug: "dalhousie", category: "GEN" },
  { number: 5, name: "Bhattiyat", nameHi: "भटियात", district: "Chamba", districtHi: "चम्बा", slug: "bhattiyat", category: "GEN" },

  // Kangra District (6-20)
  { number: 6, name: "Nurpur", nameHi: "नूरपुर", district: "Kangra", districtHi: "कांगड़ा", slug: "nurpur", category: "GEN" },
  { number: 7, name: "Indora", nameHi: "इंदौरा", district: "Kangra", districtHi: "कांगड़ा", slug: "indora", category: "SC" },
  { number: 8, name: "Fatehpur", nameHi: "फतेहपुर", district: "Kangra", districtHi: "कांगड़ा", slug: "fatehpur", category: "GEN" },
  { number: 9, name: "Jawali", nameHi: "जवाली", district: "Kangra", districtHi: "कांगड़ा", slug: "jawali", category: "GEN" },
  { number: 10, name: "Dehra", nameHi: "देहरा", district: "Kangra", districtHi: "कांगड़ा", slug: "dehra", category: "GEN" },
  { number: 11, name: "Jaswan-Pragpur", nameHi: "जसवां-परागपुर", district: "Kangra", districtHi: "कांगड़ा", slug: "jaswan-pragpur", category: "GEN" },
  { number: 12, name: "Jawalamukhi", nameHi: "ज्वालामुखी", district: "Kangra", districtHi: "कांगड़ा", slug: "jawalamukhi", category: "GEN" },
  { number: 13, name: "Jaisinghpur", nameHi: "जयसिंहपुर", district: "Kangra", districtHi: "कांगड़ा", slug: "jaisinghpur", category: "SC" },
  { number: 14, name: "Sullah", nameHi: "सुलह", district: "Kangra", districtHi: "कांगड़ा", slug: "sullah", category: "GEN" },
  { number: 15, name: "Nagrota", nameHi: "नगरोटा", district: "Kangra", districtHi: "कांगड़ा", slug: "nagrota", category: "GEN" },
  { number: 16, name: "Kangra", nameHi: "कांगड़ा", district: "Kangra", districtHi: "कांगड़ा", slug: "kangra", category: "GEN" },
  { number: 17, name: "Shahpur", nameHi: "शाहपुर", district: "Kangra", districtHi: "कांगड़ा", slug: "shahpur", category: "GEN" },
  { number: 18, name: "Dharamshala", nameHi: "धर्मशाला", district: "Kangra", districtHi: "कांगड़ा", slug: "dharamshala", category: "GEN" },
  { number: 19, name: "Palampur", nameHi: "पालमपुर", district: "Kangra", districtHi: "कांगड़ा", slug: "palampur", category: "GEN" },
  { number: 20, name: "Baijnath", nameHi: "बैजनाथ", district: "Kangra", districtHi: "कांगड़ा", slug: "baijnath", category: "SC" },

  // Lahaul and Spiti District (21)
  { number: 21, name: "Lahaul and Spiti", nameHi: "लाहौल और स्पीति", district: "Lahaul and Spiti", districtHi: "लाहौल और स्पीति", slug: "lahaul-and-spiti", category: "ST" },

  // Kullu District (22-25)
  { number: 22, name: "Manali", nameHi: "मनाली", district: "Kullu", districtHi: "कुल्लू", slug: "manali", category: "GEN" },
  { number: 23, name: "Kullu", nameHi: "कुल्लू", district: "Kullu", districtHi: "कुल्लू", slug: "kullu", category: "GEN" },
  { number: 24, name: "Banjar", nameHi: "बंजार", district: "Kullu", districtHi: "कुल्लू", slug: "banjar", category: "GEN" },
  { number: 25, name: "Anni", nameHi: "आनी", district: "Kullu", districtHi: "कुल्लू", slug: "anni", category: "SC" },

  // Mandi District (26-35)
  { number: 26, name: "Karsog", nameHi: "करसोग", district: "Mandi", districtHi: "मंडी", slug: "karsog", category: "SC" },
  { number: 27, name: "Sundernagar", nameHi: "सुंदरनगर", district: "Mandi", districtHi: "मंडी", slug: "sundernagar", category: "GEN" },
  { number: 28, name: "Nachan", nameHi: "नाचन", district: "Mandi", districtHi: "मंडी", slug: "nachan", category: "SC" },
  { number: 29, name: "Seraj", nameHi: "सराज", district: "Mandi", districtHi: "मंडी", slug: "seraj", category: "GEN" },
  { number: 30, name: "Drang", nameHi: "द्रंग", district: "Mandi", districtHi: "मंडी", slug: "drang", category: "GEN" },
  { number: 31, name: "Jogindernagar", nameHi: "जोगिंदरनगर", district: "Mandi", districtHi: "मंडी", slug: "jogindernagar", category: "GEN" },
  { number: 32, name: "Dharampur", nameHi: "धर्मपुर", district: "Mandi", districtHi: "मंडी", slug: "dharampur", category: "GEN" },
  { number: 33, name: "Mandi", nameHi: "मंडी", district: "Mandi", districtHi: "मंडी", slug: "mandi", category: "GEN" },
  { number: 34, name: "Balh", nameHi: "बल्ह", district: "Mandi", districtHi: "मंडी", slug: "balh", category: "SC" },
  { number: 35, name: "Sarkaghat", nameHi: "सरकाघाट", district: "Mandi", districtHi: "मंडी", slug: "sarkaghat", category: "GEN" },

  // Hamirpur District (36-40)
  { number: 36, name: "Bhoranj", nameHi: "भोरंज", district: "Hamirpur", districtHi: "हमीरपुर", slug: "bhoranj", category: "SC" },
  { number: 37, name: "Sujanpur", nameHi: "सुजानपुर", district: "Hamirpur", districtHi: "हमीरपुर", slug: "sujanpur", category: "GEN" },
  { number: 38, name: "Hamirpur", nameHi: "हमीरपुर", district: "Hamirpur", districtHi: "हमीरपुर", slug: "hamirpur", category: "GEN" },
  { number: 39, name: "Barsar", nameHi: "बड़सर", district: "Hamirpur", districtHi: "हमीरपुर", slug: "barsar", category: "GEN" },
  { number: 40, name: "Nadaun", nameHi: "नादौन", district: "Hamirpur", districtHi: "हमीरपुर", slug: "nadaun", category: "GEN" },

  // Una District (41-45)
  { number: 41, name: "Chintpurni", nameHi: "चिंतपूर्णी", district: "Una", districtHi: "ऊना", slug: "chintpurni", category: "SC" },
  { number: 42, name: "Gagret", nameHi: "गगरेट", district: "Una", districtHi: "ऊना", slug: "gagret", category: "GEN" },
  { number: 43, name: "Haroli", nameHi: "हरोली", district: "Una", districtHi: "ऊना", slug: "haroli", category: "GEN" },
  { number: 44, name: "Una", nameHi: "ऊना", district: "Una", districtHi: "ऊना", slug: "una", category: "GEN" },
  { number: 45, name: "Kutlehar", nameHi: "कुटलैहड़", district: "Una", districtHi: "ऊना", slug: "kutlehar", category: "GEN" },

  // Bilaspur District (46-49)
  { number: 46, name: "Jhanduta", nameHi: "झंडूता", district: "Bilaspur", districtHi: "बिलासपुर", slug: "jhanduta", category: "SC" },
  { number: 47, name: "Ghumarwin", nameHi: "घुमारवीं", district: "Bilaspur", districtHi: "बिलासपुर", slug: "ghumarwin", category: "GEN" },
  { number: 48, name: "Bilaspur", nameHi: "बिलासपुर", district: "Bilaspur", districtHi: "बिलासपुर", slug: "bilaspur", category: "GEN" },
  { number: 49, name: "Sri Naina Deviji", nameHi: "श्री नैना देवीजी", district: "Bilaspur", districtHi: "बिलासपुर", slug: "sri-naina-deviji", category: "GEN" },

  // Solan District (50-54)
  { number: 50, name: "Arki", nameHi: "अर्की", district: "Solan", districtHi: "सोलन", slug: "arki", category: "GEN" },
  { number: 51, name: "Nalagarh", nameHi: "नालागढ़", district: "Solan", districtHi: "सोलन", slug: "nalagarh", category: "GEN" },
  { number: 52, name: "Doon", nameHi: "दून", district: "Solan", districtHi: "सोलन", slug: "doon", category: "GEN" },
  { number: 53, name: "Solan", nameHi: "सोलन", district: "Solan", districtHi: "सोलन", slug: "solan", category: "SC" },
  { number: 54, name: "Kasauli", nameHi: "कसौली", district: "Solan", districtHi: "सोलन", slug: "kasauli", category: "SC" },

  // Sirmaur District (55-59)
  { number: 55, name: "Pachhad", nameHi: "पच्छाद", district: "Sirmaur", districtHi: "सिरमौर", slug: "pachhad", category: "SC" },
  { number: 56, name: "Nahan", nameHi: "नाहन", district: "Sirmaur", districtHi: "सिरमौर", slug: "nahan", category: "GEN" },
  { number: 57, name: "Sri Renukaji", nameHi: "श्री रेणुकाजी", district: "Sirmaur", districtHi: "सिरमौर", slug: "sri-renukaji", category: "SC" },
  { number: 58, name: "Paonta Sahib", nameHi: "पांवटा साहिब", district: "Sirmaur", districtHi: "सिरमौर", slug: "paonta-sahib", category: "GEN" },
  { number: 59, name: "Shillai", nameHi: "शिलाई", district: "Sirmaur", districtHi: "सिरमौर", slug: "shillai", category: "GEN" },

  // Shimla District (60-67)
  { number: 60, name: "Chopal", nameHi: "चौपाल", district: "Shimla", districtHi: "शिमला", slug: "chopal", category: "GEN" },
  { number: 61, name: "Theog", nameHi: "ठियोग", district: "Shimla", districtHi: "शिमला", slug: "theog", category: "GEN" },
  { number: 62, name: "Kasumpti", nameHi: "कसुम्पटी", district: "Shimla", districtHi: "शिमला", slug: "kasumpti", category: "GEN" },
  { number: 63, name: "Shimla", nameHi: "शिमला", district: "Shimla", districtHi: "शिमला", slug: "shimla", category: "GEN" },
  { number: 64, name: "Shimla Rural", nameHi: "शिमला ग्रामीण", district: "Shimla", districtHi: "शिमला", slug: "shimla-rural", category: "GEN" },
  { number: 65, name: "Jubbal-Kotkhai", nameHi: "जुब्बल-कोटखाई", district: "Shimla", districtHi: "शिमला", slug: "jubbal-kotkhai", category: "GEN" },
  { number: 66, name: "Rampur", nameHi: "रामपुर", district: "Shimla", districtHi: "शिमला", slug: "rampur", category: "SC" },
  { number: 67, name: "Rohru", nameHi: "रोहड़ू", district: "Shimla", districtHi: "शिमला", slug: "rohru", category: "SC" },

  // Kinnaur District (68)
  { number: 68, name: "Kinnaur", nameHi: "किन्नौर", district: "Kinnaur", districtHi: "किन्नौर", slug: "kinnaur", category: "ST" },
];
