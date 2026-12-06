/**
 * Offline fallback Hinglish -> Hindi Devanagari transliterator for Indian names.
 * Used when the online Google Input Tools API is unavailable.
 */

const COMMON_NAME_DICT: Record<string, string> = {
  shri: "श्री",
  smt: "श्रीमती",
  dr: "डॉ.",
  col: "कर्नल",
  thakur: "ठाकुर",
  sharma: "शर्मा",
  verma: "वर्मा",
  chaudhary: "चौधरी",
  choudhary: "चौधरी",
  singh: "सिंह",
  kumar: "कुमार",
  kumari: "कुमारी",
  devi: "देवी",
  lal: "लाल",
  ram: "राम",
  raj: "राज",
  prakash: "प्रकाश",
  vikram: "विक्रम",
  suresh: "सुरेश",
  rakesh: "राकेश",
  rajesh: "राजेश",
  mukesh: "मुकेश",
  dinesh: "दिनेश",
  mahesh: "महेश",
  naresh: "नरेश",
  ramesh: "रमेश",
  harish: "हरीश",
  ashish: "आशीष",
  vinod: "विनोद",
  anil: "अनिल",
  sunil: "सुनील",
  sanjay: "संजय",
  ajay: "अजय",
  vijay: "विजय",
  deepak: "दीपक",
  pankaj: "पंकज",
  neeraj: "नीरज",
  manoj: "मनोज",
  amit: "अमित",
  sumit: "सुमित",
  rohit: "रोहित",
  mohit: "मोहित",
  ankit: "अंकित",
  pawan: "पवन",
  kuldeep: "कुलदीप",
  sandeep: "संदीप",
  pradeep: "प्रदीप",
  hardeep: "हरदीप",
  ranjit: "रणजीत",
  ranjeet: "रणजीत",
  inder: "इंद्र",
  chander: "चंद्र",
  chandra: "चंद्र",
  surender: "सुरेंद्र",
  devender: "देवेंद्र",
  narender: "नरेंद्र",
  rajender: "राजेंद्र",
  bhupender: "भूपेंद्र",
  pathania: "पठानिया",
  jamwal: "जम्वाल",
  rana: "राणा",
  negi: "नेगी",
  kashyap: "कश्यप",
  kaundal: "कौंडल",
  kapoor: "कपूर",
  gupta: "गुप्ता",
  mahajan: "महाजन",
  sood: "सूद",
  mehta: "मेहता",
  chandel: "चंदेल",
  katwal: "कटवाल",
  parmar: "परमार",
  chauhan: "चौहान",
  rathore: "राठौर",
  bhatia: "भाटिया",
  dogra: "डोगरा",
  patyal: "पटियाल",
  bhardwaj: "भारद्वाज",
  shandil: "शांडिल",
  agnihotri: "अग्निहोत्री",
  sukhu: "सुक्खू",
  bawa: "बावा",
  bali: "बाली",
  kajal: "काजल",
  butail: "बुटेल",
  gandhi: "गांधी",
};

const CONSONANTS: Array<[string, string]> = [
  ["ksh", "क्ष"],
  ["gy", "ज्ञ"],
  ["sh", "श"],
  ["chh", "छ"],
  ["ch", "च"],
  ["kh", "ख"],
  ["gh", "घ"],
  ["jh", "झ"],
  ["th", "थ"],
  ["dh", "ध"],
  ["ph", "फ"],
  ["bh", "भ"],
  ["ng", "ंग"],
  ["k", "क"],
  ["g", "ग"],
  ["j", "ज"],
  ["t", "त"],
  ["d", "द"],
  ["n", "न"],
  ["p", "प"],
  ["f", "फ"],
  ["b", "ब"],
  ["m", "म"],
  ["y", "य"],
  ["r", "र"],
  ["l", "ल"],
  ["v", "व"],
  ["w", "व"],
  ["s", "स"],
  ["h", "ह"],
  ["z", "ज़"],
  ["c", "क"],
  ["q", "क"],
  ["x", "क्स"],
];

const VOWELS_STANDALONE: Array<[string, string]> = [
  ["aa", "आ"],
  ["ai", "ऐ"],
  ["au", "औ"],
  ["ee", "ई"],
  ["oo", "ऊ"],
  ["a", "अ"],
  ["i", "इ"],
  ["u", "उ"],
  ["e", "ए"],
  ["o", "ओ"],
];

const VOWELS_MATRA: Array<[string, string]> = [
  ["aa", "ा"],
  ["ai", "ै"],
  ["au", "ौ"],
  ["ee", "ी"],
  ["oo", "ू"],
  ["a", ""],
  ["i", "ि"],
  ["u", "ु"],
  ["e", "े"],
  ["o", "ो"],
];

function transliterateWordFallback(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return word;
  if (COMMON_NAME_DICT[clean]) return COMMON_NAME_DICT[clean];

  let out = "";
  let i = 0;
  let lastWasConsonant = false;

  while (i < clean.length) {
    const slice = clean.slice(i);

    if (lastWasConsonant) {
      const matra = VOWELS_MATRA.find(([k]) => slice.startsWith(k));
      if (matra) {
        out += matra[1];
        i += matra[0].length;
        lastWasConsonant = false;
        continue;
      }
    }

    const cons = CONSONANTS.find(([k]) => slice.startsWith(k));
    if (cons) {
      out += cons[1];
      i += cons[0].length;
      lastWasConsonant = true;
      continue;
    }

    const vowel = VOWELS_STANDALONE.find(([k]) => slice.startsWith(k));
    if (vowel) {
      out += vowel[1];
      i += vowel[0].length;
      lastWasConsonant = false;
      continue;
    }

    out += clean[i];
    i++;
    lastWasConsonant = false;
  }

  return out;
}

export function fallbackHinglishToHindi(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map(transliterateWordFallback)
    .join(" ");
}
