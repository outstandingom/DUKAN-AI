export type AppLanguage = 'en' | 'hi' | 'mr' | 'ta' | 'te' | 'bn' | 'gu';

export const LANGUAGES: Array<{ code: AppLanguage; name: string; native: string }> = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'mr', name: 'Marathi', native: 'मराठी' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી' },
];

export interface UiStrings {
  networkSub: string;
  heroPill: string;
  heroTitleA: string;
  heroTitleB: string;
  heroSub: string;
  searchPlaceholder: string;
  searchBtn: string;
  speakToOrder: string;
  speakSub: string;
  trackOrders: string;
  liveStatus: string;
  speakLabel: string;
  shop: string;
  basket: string;
  orders: string;
  profile: string;
  login: string;
}

const STRINGS: Record<AppLanguage, UiStrings> = {
  en: {
    networkSub: 'Bhopal • City Commerce Network',
    heroPill: 'Bhopal Network • Live Verified Stock',
    heroTitleA: 'One Voice,',
    heroTitleB: 'Local Commerce.',
    heroSub: 'Compare nearby kirana stock, verify prices via AI calls, or book trusted city services in seconds.',
    searchPlaceholder: 'Search product, brand, or shop...',
    searchBtn: 'Search',
    speakToOrder: 'Speak to Order',
    speakSub: 'Hindi & Hinglish Voice Assistant',
    trackOrders: 'Track Orders & Bookings',
    liveStatus: 'Live Status',
    speakLabel: 'Speak',
    shop: 'Shop',
    basket: 'Basket',
    orders: 'Orders',
    profile: 'Profile',
    login: 'Login',
  },
  hi: {
    networkSub: 'भोपाल • सिटी कॉमर्स नेटवर्क',
    heroPill: 'भोपाल नेटवर्क • लाइव सत्यापित स्टॉक',
    heroTitleA: 'एक आवाज़,',
    heroTitleB: 'स्थानीय बाज़ार।',
    heroSub: 'नज़दीकी किराना स्टॉक, कीमतें और डिलीवरी की तुलना करें या शहर की सेवाएं बुक करें।',
    searchPlaceholder: 'तेल, आटा, दूध या दुकान खोजें...',
    searchBtn: 'खोजें',
    speakToOrder: 'बोलकर ऑर्डर करें',
    speakSub: 'हिन्दी और हिंग्लिश वॉइस असिस्टेंट',
    trackOrders: 'ऑर्डर और बुकिंग ट्रैक करें',
    liveStatus: 'लाइव स्थिति',
    speakLabel: 'बोलें',
    shop: 'दुकान',
    basket: 'टोकरी',
    orders: 'ऑर्डर',
    profile: 'प्रोफ़ाइल',
    login: 'लॉगिन',
  },
  mr: {
    networkSub: 'भोपाळ • सिटी कॉमर्स नेटवर्क',
    heroPill: 'थेट पडताळलेला साठा',
    heroTitleA: 'एक आवाज,',
    heroTitleB: 'स्थानिक बाजार.',
    heroSub: 'जवळच्या किराणा दुकानातील साठा, दर आणि सेवा त्वरित तपासा.',
    searchPlaceholder: 'उत्पादन, ब्रँड किंवा दुकान शोधा...',
    searchBtn: 'शोधा',
    speakToOrder: 'बोलून ऑर्डर करा',
    speakSub: 'व्हॉइस असिस्टंट',
    trackOrders: 'ऑर्डर व बुकिंग पहा',
    liveStatus: 'थेट स्थिती',
    speakLabel: 'बोला',
    shop: 'दुकान',
    basket: 'बास्केट',
    orders: 'ऑर्डर्स',
    profile: 'प्रोफाइल',
    login: 'लॉगिन',
  },
  ta: {
    networkSub: 'நகர வர்த்தக நெட்வொர்க்',
    heroPill: 'நேரடி சரிபார்க்கப்பட்ட இருப்பு',
    heroTitleA: 'ஒரு குரல்,',
    heroTitleB: 'உள்ளூர் வணிகம்.',
    heroSub: 'அருகிலுள்ள கடைகளின் விலை, இருப்பு மற்றும் சேவைகளை உடனடியாக ஒப்பிடுங்கள்.',
    searchPlaceholder: 'பொருள் அல்லது கடையைத் தேடுங்கள்...',
    searchBtn: 'தேடு',
    speakToOrder: 'பேசி ஆர்டர் செய்யுங்கள்',
    speakSub: 'குரல் உதவியாளர்',
    trackOrders: 'ஆர்டர்களைக் கண்காணிக்கவும்',
    liveStatus: 'நேரடி நிலை',
    speakLabel: 'பேசு',
    shop: 'கடை',
    basket: 'கூடை',
    orders: 'ஆர்டர்',
    profile: 'சுயவிவரம்',
    login: 'உள்நுழை',
  },
  te: {
    networkSub: 'నగర వాణిజ్య నెట్‌వర్క్',
    heroPill: 'లైవ్ ధృవీకరించిన స్టాక్',
    heroTitleA: 'ఒకే గొంతు,',
    heroTitleB: 'స్థానిక వ్యాపారం.',
    heroSub: 'సమీప కిరాణా ధరలు, స్టాక్ మరియు సేవలను సెకన్లలో పోల్చండి.',
    searchPlaceholder: 'వస్తువు లేదా దుకాణాన్ని వెతకండి...',
    searchBtn: 'వెతుకు',
    speakToOrder: 'మాట్లాడి ఆర్డర్ చేయండి',
    speakSub: 'వాయిస్ అసిస్టెంట్',
    trackOrders: 'ఆర్డర్లు & బుకింగ్స్',
    liveStatus: 'లైవ్ స్థితి',
    speakLabel: 'మాట్లాడు',
    shop: 'షాప్',
    basket: 'బాస్కెట్',
    orders: 'ఆర్డర్లు',
    profile: 'ప్రొఫైల్',
    login: 'లాగిన్',
  },
  bn: {
    networkSub: 'সিটি কমার্স নেটওয়ার্ক',
    heroPill: 'লাইভ যাচাইকৃত স্টক',
    heroTitleA: 'একটি কণ্ঠ,',
    heroTitleB: 'স্থানীয় বাজার।',
    heroSub: 'কাছের দোকানের দাম, স্টক এবং পরিষেবা মুহূর্তেই তুলনা করুন।',
    searchPlaceholder: 'পণ্য বা দোকান খুঁজুন...',
    searchBtn: 'খুঁজুন',
    speakToOrder: 'বলে অর্ডার করুন',
    speakSub: 'ভয়েস অ্যাসিস্ট্যান্ট',
    trackOrders: 'অর্ডার ট্র্যাক করুন',
    liveStatus: 'লাইভ অবস্থা',
    speakLabel: 'বলুন',
    shop: 'দোকান',
    basket: 'ঝুড়ি',
    orders: 'অর্ডার',
    profile: 'প্রোফাইল',
    login: 'লগইন',
  },
  gu: {
    networkSub: 'સિટી કોમર્સ નેટવર્ક',
    heroPill: 'લાઇવ ચકાસાયેલ સ્ટોક',
    heroTitleA: 'એક અવાજ,',
    heroTitleB: 'સ્થાનિક વેપાર.',
    heroSub: 'નજીકની દુકાનોના ભાવ, સ્ટોક અને સેવાઓ તરત સરખાવો.',
    searchPlaceholder: 'વસ્તુ અથવા દુકાન શોધો...',
    searchBtn: 'શોધો',
    speakToOrder: 'બોલીને ઓર્ડર કરો',
    speakSub: 'વોઇસ આસિસ્ટન્ટ',
    trackOrders: 'ઓર્ડર ટ્રેક કરો',
    liveStatus: 'લાઇવ સ્થિતિ',
    speakLabel: 'બોલો',
    shop: 'દુકાન',
    basket: 'બાસ્કેટ',
    orders: 'ઓર્ડર',
    profile: 'પ્રોફાઇલ',
    login: 'લોગિન',
  },
};

export function getStrings(lang: AppLanguage): UiStrings {
  return STRINGS[lang] ?? STRINGS.en;
}
