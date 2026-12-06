export interface PresentMlaSeed {
  constituencyNumber: number;
  fullName: string;
  fullNameHi: string;
  partyShortCode: "BJP" | "INC";
  roleNote?: string;
}

/**
 * Verified Present MLAs of the 14th Himachal Pradesh Legislative Assembly
 * (incorporating 2022 general election & 2024 by-election results: 40 INC, 28 BJP).
 */
export const HP_PRESENT_MLAS: PresentMlaSeed[] = [
  // Chamba (1-5)
  { constituencyNumber: 1, fullName: "Hans Raj", fullNameHi: "हंस राज", partyShortCode: "BJP" },
  { constituencyNumber: 2, fullName: "Dr. Janak Raj", fullNameHi: "डॉ. जनक राज", partyShortCode: "BJP" },
  { constituencyNumber: 3, fullName: "Neeraj Nayar", fullNameHi: "नीरज नैय्यर", partyShortCode: "INC" },
  { constituencyNumber: 4, fullName: "D. S. Thakur", fullNameHi: "डी. एस. ठाकुर", partyShortCode: "BJP" },
  { constituencyNumber: 5, fullName: "Kuldeep Singh Pathania", fullNameHi: "कुलदीप सिंह पठानिया", partyShortCode: "INC", roleNote: "Speaker, Himachal Pradesh Legislative Assembly" },

  // Kangra (6-20)
  { constituencyNumber: 6, fullName: "Ranveer Singh Nikka", fullNameHi: "रणवीर सिंह निक्का", partyShortCode: "BJP" },
  { constituencyNumber: 7, fullName: "Malender Rajan", fullNameHi: "मलेंदर राजन", partyShortCode: "INC" },
  { constituencyNumber: 8, fullName: "Bhawani Singh Pathania", fullNameHi: "भवानी सिंह पठानिया", partyShortCode: "INC" },
  { constituencyNumber: 9, fullName: "Chander Kumar", fullNameHi: "चंद्र कुमार", partyShortCode: "INC" },
  { constituencyNumber: 10, fullName: "Kamlesh Thakur", fullNameHi: "कमलेश ठाकुर", partyShortCode: "INC" },
  { constituencyNumber: 11, fullName: "Bikram Singh", fullNameHi: "बिक्रम सिंह", partyShortCode: "BJP" },
  { constituencyNumber: 12, fullName: "Sanjay Rattan", fullNameHi: "संजय रतन", partyShortCode: "INC" },
  { constituencyNumber: 13, fullName: "Yadvinder Goma", fullNameHi: "यादविंदर गोमा", partyShortCode: "INC" },
  { constituencyNumber: 14, fullName: "Vipin Singh Parmar", fullNameHi: "विपिन सिंह परमार", partyShortCode: "BJP" },
  { constituencyNumber: 15, fullName: "Raghubir Singh Bali", fullNameHi: "रघुवीर सिंह बाली", partyShortCode: "INC" },
  { constituencyNumber: 16, fullName: "Pawan Kumar Kajal", fullNameHi: "पवन कुमार काजल", partyShortCode: "BJP" },
  { constituencyNumber: 17, fullName: "Kewal Singh Pathania", fullNameHi: "केवल सिंह पठानिया", partyShortCode: "INC" },
  { constituencyNumber: 18, fullName: "Sudhir Sharma", fullNameHi: "सुधीर शर्मा", partyShortCode: "BJP" },
  { constituencyNumber: 19, fullName: "Ashish Butail", fullNameHi: "आशीष बुटेल", partyShortCode: "INC" },
  { constituencyNumber: 20, fullName: "Kishori Lal", fullNameHi: "किशोरी लाल", partyShortCode: "INC" },

  // Lahaul and Spiti (21)
  { constituencyNumber: 21, fullName: "Anuradha Rana", fullNameHi: "अनुराधा राणा", partyShortCode: "INC" },

  // Kullu (22-25)
  { constituencyNumber: 22, fullName: "Bhuvneshwar Gaur", fullNameHi: "भुवनेश्वर गौड़", partyShortCode: "INC" },
  { constituencyNumber: 23, fullName: "Sundar Singh Thakur", fullNameHi: "सुंदर सिंह ठाकुर", partyShortCode: "INC" },
  { constituencyNumber: 24, fullName: "Surender Shourie", fullNameHi: "सुरेंद्र शौरी", partyShortCode: "BJP" },
  { constituencyNumber: 25, fullName: "Lokender Kumar", fullNameHi: "लोकेंद्र कुमार", partyShortCode: "BJP" },

  // Mandi (26-35)
  { constituencyNumber: 26, fullName: "Deepraj Kapoor", fullNameHi: "दीपराज कपूर", partyShortCode: "BJP" },
  { constituencyNumber: 27, fullName: "Rakesh Jamwal", fullNameHi: "राकेश जम्वाल", partyShortCode: "BJP" },
  { constituencyNumber: 28, fullName: "Vinod Kumar", fullNameHi: "विनोद कुमार", partyShortCode: "BJP" },
  { constituencyNumber: 29, fullName: "Jai Ram Thakur", fullNameHi: "जय राम ठाकुर", partyShortCode: "BJP", roleNote: "Leader of the Opposition & Former Chief Minister" },
  { constituencyNumber: 30, fullName: "Puran Chand Thakur", fullNameHi: "पूरन चंद ठाकुर", partyShortCode: "BJP" },
  { constituencyNumber: 31, fullName: "Prakash Rana", fullNameHi: "प्रकाश राणा", partyShortCode: "BJP" },
  { constituencyNumber: 32, fullName: "Chander Shekhar", fullNameHi: "चंद्र शेखर", partyShortCode: "INC" },
  { constituencyNumber: 33, fullName: "Anil Sharma", fullNameHi: "अनिल शर्मा", partyShortCode: "BJP" },
  { constituencyNumber: 34, fullName: "Inder Singh Gandhi", fullNameHi: "इंद्र सिंह गांधी", partyShortCode: "BJP" },
  { constituencyNumber: 35, fullName: "Dilip Thakur", fullNameHi: "दिलीप ठाकुर", partyShortCode: "BJP" },

  // Hamirpur (36-40)
  { constituencyNumber: 36, fullName: "Suresh Kumar", fullNameHi: "सुरेश कुमार", partyShortCode: "INC" },
  { constituencyNumber: 37, fullName: "Ranjit Singh Rana", fullNameHi: "रणजीत सिंह राणा", partyShortCode: "INC" },
  { constituencyNumber: 38, fullName: "Ashish Sharma", fullNameHi: "आशीष शर्मा", partyShortCode: "BJP" },
  { constituencyNumber: 39, fullName: "Inder Dutt Lakhanpal", fullNameHi: "इंद्र दत्त लखनपाल", partyShortCode: "BJP" },
  { constituencyNumber: 40, fullName: "Sukhvinder Singh Sukhu", fullNameHi: "सुखविंदर सिंह सुक्खू", partyShortCode: "INC", roleNote: "Chief Minister, Himachal Pradesh" },

  // Una (41-45)
  { constituencyNumber: 41, fullName: "Sudarshan Singh Babloo", fullNameHi: "सुदर्शन सिंह बबलू", partyShortCode: "INC" },
  { constituencyNumber: 42, fullName: "Rakesh Kalia", fullNameHi: "राकेश कालिया", partyShortCode: "INC" },
  { constituencyNumber: 43, fullName: "Mukesh Agnihotri", fullNameHi: "मुकेश अग्निहोत्री", partyShortCode: "INC", roleNote: "Deputy Chief Minister, Himachal Pradesh" },
  { constituencyNumber: 44, fullName: "Satpal Singh Satti", fullNameHi: "सतपाल सिंह सत्ती", partyShortCode: "BJP" },
  { constituencyNumber: 45, fullName: "Vivek Sharma", fullNameHi: "विवेक शर्मा", partyShortCode: "INC" },

  // Bilaspur (46-49)
  { constituencyNumber: 46, fullName: "Jeet Ram Katwal", fullNameHi: "जीत राम कटवाल", partyShortCode: "BJP" },
  { constituencyNumber: 47, fullName: "Rajesh Dharmani", fullNameHi: "राजेश धर्माणी", partyShortCode: "INC" },
  { constituencyNumber: 48, fullName: "Trilok Jamwal", fullNameHi: "त्रिलोक जम्वाल", partyShortCode: "BJP" },
  { constituencyNumber: 49, fullName: "Randhir Sharma", fullNameHi: "रणधीर शर्मा", partyShortCode: "BJP" },

  // Solan (50-54)
  { constituencyNumber: 50, fullName: "Sanjay Awasthy", fullNameHi: "संजय अवस्थी", partyShortCode: "INC" },
  { constituencyNumber: 51, fullName: "Hardeep Singh Bawa", fullNameHi: "हरदीप सिंह बावा", partyShortCode: "INC" },
  { constituencyNumber: 52, fullName: "Ram Kumar Chaudhary", fullNameHi: "राम कुमार चौधरी", partyShortCode: "INC" },
  { constituencyNumber: 53, fullName: "Dr. (Col.) Dhani Ram Shandil", fullNameHi: "डॉ. (कर्नल) धनी राम शांडिल", partyShortCode: "INC" },
  { constituencyNumber: 54, fullName: "Vinod Sultanpuri", fullNameHi: "विनोद सुल्तानपुरी", partyShortCode: "INC" },

  // Sirmaur (55-59)
  { constituencyNumber: 55, fullName: "Reena Kashyap", fullNameHi: "रीना कश्यप", partyShortCode: "BJP" },
  { constituencyNumber: 56, fullName: "Ajay Solanki", fullNameHi: "अजय सोलंकी", partyShortCode: "INC" },
  { constituencyNumber: 57, fullName: "Vinay Kumar", fullNameHi: "विनय कुमार", partyShortCode: "INC" },
  { constituencyNumber: 58, fullName: "Sukh Ram Chaudhary", fullNameHi: "सुख राम चौधरी", partyShortCode: "BJP" },
  { constituencyNumber: 59, fullName: "Harshwardhan Chauhan", fullNameHi: "हर्षवर्धन चौहान", partyShortCode: "INC" },

  // Shimla (60-67)
  { constituencyNumber: 60, fullName: "Balbir Singh Verma", fullNameHi: "बलबीर सिंह वर्मा", partyShortCode: "BJP" },
  { constituencyNumber: 61, fullName: "Kuldeep Singh Rathore", fullNameHi: "कुलदीप सिंह राठौर", partyShortCode: "INC" },
  { constituencyNumber: 62, fullName: "Anirudh Singh", fullNameHi: "अनिरुद्ध सिंह", partyShortCode: "INC" },
  { constituencyNumber: 63, fullName: "Harish Janartha", fullNameHi: "हरीश जनारथा", partyShortCode: "INC" },
  { constituencyNumber: 64, fullName: "Vikramaditya Singh", fullNameHi: "विक्रमादित्य सिंह", partyShortCode: "INC" },
  { constituencyNumber: 65, fullName: "Rohit Thakur", fullNameHi: "रोहित ठाकुर", partyShortCode: "INC" },
  { constituencyNumber: 66, fullName: "Nand Lal", fullNameHi: "नंद लाल", partyShortCode: "INC" },
  { constituencyNumber: 67, fullName: "Mohan Lal Brakta", fullNameHi: "मोहन लाल ब्राक्टा", partyShortCode: "INC" },

  // Kinnaur (68)
  { constituencyNumber: 68, fullName: "Jagat Singh Negi", fullNameHi: "जगत सिंह नेगी", partyShortCode: "INC" },
];
