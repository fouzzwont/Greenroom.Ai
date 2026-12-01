import type {
  AccessRequestItem,
  AuditLogEntry,
  CampaignRecord,
  CreatorRecord,
  DealRecord,
  DocAccessLevel,
  PayoutRecord,
  SavedTableView,
  SyntheticDocument,
  UserRole,
} from "../types";

export const ROLE_USERS: Record<
  UserRole,
  { personName: string; department: string; summary: string }
> = {
  "Finance Manager": {
    personName: "Priya Nair",
    department: "Finance & ERP Ops",
    summary: "Full payout approval (> ₹2,00,000), P&L & Finance/Sales/Talent docs",
  },
  "Sales / Deals Lead": {
    personName: "Vikram Malhotra",
    department: "Brand Partnerships",
    summary: "Deal pipeline owner, Sales+Finance & Creative-all docs",
  },
  "Creative Producer": {
    personName: "Sanya Kulkarni",
    department: "FilterCopy & Dice Studio",
    summary: "Verify deliverables, Content Studio, Creative-all docs only",
  },
  "Talent Manager": {
    personName: "Arjun Deshmukh",
    department: "Creator Roster",
    summary: "Verify creator payouts, Talent+Finance & Creative-all docs",
  },
  Admin: {
    personName: "Rhea Menon",
    department: "Platform Operations",
    summary: "System stewardship across all modules & document folders",
  },
};

export const ROLE_ACCESS_LEVELS: Record<UserRole, DocAccessLevel[]> = {
  "Finance Manager": ["Finance-only", "Sales+Finance", "Talent+Finance"],
  "Sales / Deals Lead": ["Sales+Finance", "Creative-all"],
  "Creative Producer": ["Creative-all"],
  "Talent Manager": ["Creative-all", "Talent+Finance"],
  Admin: ["Finance-only", "Sales+Finance", "Creative-all", "Talent+Finance"],
};

export const INITIAL_CREATORS: CreatorRecord[] = [
  { id: "CR-101", name: "Rohan Mehta", handle: "@rohanmehta", email: "rohan.mehta@creators.in", category: "Sketch Comedy", panTaxId: "ABCDE1234F", baseRate: 185000, channel: "FilterCopy" },
  { id: "CR-102", name: "R. Mehta", handle: "@rohanmehta", email: "", category: "Sketch Comedy", panTaxId: "ABCDE1234F", baseRate: 185000, channel: "FilterCopy" },
  { id: "CR-103", name: "Ananya Sharma", handle: "@ananyasharma", email: "ananya.s@studio.in", category: "Web Series Lead", panTaxId: "BCDEF2345G", baseRate: 260000, channel: "Dice Media" },
  { id: "CR-104", name: "A. Sharma", handle: "@ananya_sharma", email: "ananya.s@studio.in", category: "Web Series", panTaxId: "", baseRate: 260000, channel: "Dice Media" },
  { id: "CR-105", name: "Kabir Verma", handle: "@kabirverma", email: "kabir@vermacreative.in", category: "Tech & Lifestyle", panTaxId: "CDEFG3456H", baseRate: 145000, channel: "Nutshell" },
  { id: "CR-106", name: "K. Verma", handle: "", email: "kabir@vermacreative.in", category: "Tech & Lifestyle", panTaxId: "CDEFG3456H", baseRate: 145000, channel: "Nutshell" },
  { id: "CR-107", name: "Meera Nair", handle: "@meeracooks", email: "meera@gobbletalent.in", category: "Culinary & Food", panTaxId: "DEFGH4567J", baseRate: 165000, channel: "Gobble" },
  { id: "CR-108", name: "Meera N.", handle: "@meeracooks", email: "", category: "Food", panTaxId: "DEFGH4567J", baseRate: 165000, channel: "Gobble" },
  { id: "CR-109", name: "Devansh Kapoor", handle: "@devanshk", email: "devansh@kapoor.co", category: "Long-form Drama", panTaxId: "EFGHI5678K", baseRate: 310000, channel: "Dice Media" },
  { id: "CR-110", name: "D. Kapoor", handle: "@devanshk", email: "devansh@kapoor.co", category: "Drama", panTaxId: "", baseRate: 310000, channel: "Dice Media" },
  { id: "CR-111", name: "Ishita Rao", handle: "@ishitarao", email: "ishita.rao@creators.in", category: "Short-form Reels", panTaxId: "FGHIJ6789L", baseRate: 115000, channel: "FilterCopy" },
  { id: "CR-112", name: "Siddharth Joshi", handle: "@sidjoshi", email: "sid.joshi@talent.in", category: "Standup & Sketch", panTaxId: "GHIJK7890M", baseRate: 195000, channel: "FilterCopy" },
  { id: "CR-113", name: "Tanvi Kulkarni", handle: "@tanvik", email: "", category: "Beauty & Lifestyle", panTaxId: "HIJKL8901N", baseRate: 140000, channel: "FilterCopy" },
  { id: "CR-114", name: "Aarav Bansal", handle: "@aaravb", email: "aarav@bansalmedia.in", category: "Finance Explainer", panTaxId: "IJKLM9012P", baseRate: 175000, channel: "Nutshell" },
  { id: "CR-115", name: "NehaChawla", handle: "@nehachawla", email: "neha.c@creators.in", category: "Food & Travel", panTaxId: "", baseRate: 130000, channel: "Gobble" },
  { id: "CR-116", name: "Vivaan Sengupta", handle: "@vivaans", email: "vivaan@sengupta.in", category: "Web Series Lead", panTaxId: "JKLMN0123Q", baseRate: 280000, channel: "Dice Media" },
  { id: "CR-117", name: "Diya Menon", handle: "@diyamenon", email: "diya@menonstudio.in", category: "Sketch Comedy", panTaxId: "KLMNO1234R", baseRate: 155000, channel: "FilterCopy" },
  { id: "CR-118", name: "Pranav Iyer", handle: "@pranaviyer", email: "pranav@iyerfilms.in", category: "Cinematography / Host", panTaxId: "LMNOP2345S", baseRate: 210000, channel: "Dice Media" },
  { id: "CR-119", name: "Riya Chatterjee", handle: "@riyac", email: "riya@chatterjee.in", category: "Short-form Reels", panTaxId: "MNOPQ3456T", baseRate: 95000, channel: "FilterCopy" },
  { id: "CR-120", name: "Karan Gill", handle: "@karangill", email: "", category: "Sports & Pop Culture", panTaxId: "NOPQR4567U", baseRate: 160000, channel: "Nutshell" },
  { id: "CR-121", name: "Shruti Hegde", handle: "@shrutihegde", email: "shruti@hegde.co", category: "Culinary Host", panTaxId: "OPQRS5678V", baseRate: 150000, channel: "Gobble" },
  { id: "CR-122", name: "Nikhil Tandon", handle: "@nikhilt", email: "nikhil@tandon.in", category: "Podcast & Commentary", panTaxId: "PQRST6789W", baseRate: 135000, channel: "Nutshell" },
  { id: "CR-123", name: "Pooja Krishnan", handle: "@poojak", email: "pooja.k@creators.in", category: "Sketch Comedy", panTaxId: "QRSTU7890X", baseRate: 170000, channel: "FilterCopy" },
  { id: "CR-124", name: "Yashvardhan Singh", handle: "@yashsingh", email: "yash@singhmedia.in", category: "Web Series Lead", panTaxId: "RSTUV8901Y", baseRate: 245000, channel: "Dice Media" },
  { id: "CR-125", name: "Aditi Roy", handle: "@aditiroy", email: "aditi@roycreative.in", category: "Beauty & Lifestyle", panTaxId: "", baseRate: 125000, channel: "FilterCopy" },
  { id: "CR-126", name: "Manav Bhatia", handle: "@manavbhatia", email: "manav@bhatia.in", category: "Tech Explainers", panTaxId: "STUVW9012Z", baseRate: 180000, channel: "Nutshell" },
  { id: "CR-127", name: "Zoya Merchant", handle: "@zoyamerchant", email: "zoya@merchant.co", category: "Culinary & Dessert", panTaxId: "TUVWX0123A", baseRate: 145000, channel: "Gobble" },
  { id: "CR-128", name: "Harshvardhan Goel", handle: "@harshgoel", email: "harsh@goel.in", category: "Sketch Comedy", panTaxId: "UVWXY1234B", baseRate: 160000, channel: "FilterCopy" },
  { id: "CR-129", name: "Suhana Bedi", handle: "@suhanabedi", email: "suhana@bedi.in", category: "Short-form Reels", panTaxId: "VWXYZ2345C", baseRate: 110000, channel: "FilterCopy" },
  { id: "CR-130", name: "Raghavendra Kulkarni", handle: "@raghavk", email: "", category: "Long-form Drama", panTaxId: "WXYZA3456D", baseRate: 225000, channel: "Dice Media" },
  { id: "CR-131", name: "Nandini Bose", handle: "@nandinibose", email: "nandini@bose.in", category: "Lifestyle & Dating", panTaxId: "XYZAB4567E", baseRate: 155000, channel: "FilterCopy" },
  { id: "CR-132", name: "Tushar Khanna", handle: "@tushark", email: "tushar@khanna.in", category: "Food Challenges", panTaxId: "YZABC5678F", baseRate: 140000, channel: "Gobble" },
  { id: "CR-133", name: "Simran Kaur", handle: "@simrankaur", email: "simran@kaurstudio.in", category: "Pop Culture", panTaxId: "ZABCD6789G", baseRate: 165000, channel: "Nutshell" },
  { id: "CR-134", name: "Varun Saxena", handle: "@varunsaxena", email: "varun@saxena.in", category: "Sketch Comedy", panTaxId: "ABCDE7890H", baseRate: 175000, channel: "FilterCopy" },
];

export const INITIAL_CAMPAIGNS: CampaignRecord[] = [
  { id: "CMP-201", name: "Nykaa Festive Glow", brand: "Nykaa", channel: "FilterCopy", format: "Short-form Sketch", budget: 1850000, views: 4200000, engagementRate: 6.8, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-202", name: "Nykaa Festive Glow Q4", brand: "Nykaa", channel: "FilterCopy", format: "Short-form Sketch", budget: 1850000, views: 4200000, engagementRate: 6.8, producer: "", status: "Completed" },
  { id: "CMP-203", name: "Zomato Match Day Hunger", brand: "Zomato", channel: "FilterCopy", format: "Branded Reel", budget: 1420000, views: 5800000, engagementRate: 7.4, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-204", name: "Zomato Matchday Hunger", brand: "Zomato", channel: "FilterCopy", format: "Branded Reel", budget: null, views: 5800000, engagementRate: 7.4, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-205", name: "OnePlus Nord Launch Film", brand: "OnePlus", channel: "Dice Media", format: "Long-form Series", budget: 3200000, views: 3450000, engagementRate: 5.9, producer: "Rhea Menon", status: "Completed" },
  { id: "CMP-206", name: "OnePlus Nord Launch", brand: "OnePlus", channel: "Dice Media", format: "Long-form Series", budget: 3200000, views: 3450000, engagementRate: 5.9, producer: "Rhea Menon", status: "Active" },
  { id: "CMP-207", name: "Swiggy Instamart Midnight", brand: "Swiggy", channel: "Gobble", format: "Food & Lifestyle", budget: 1250000, views: 2950000, engagementRate: 6.3, producer: "Karan Mehta", status: "Completed" },
  { id: "CMP-208", name: "CRED Rent Pay Skit", brand: "CRED", channel: "FilterCopy", format: "Short-form Sketch", budget: 1650000, views: 4750000, engagementRate: 7.9, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-209", name: "Amazon Prime Campus Diaries", brand: "Amazon Prime", channel: "Dice Media", format: "Long-form Series", budget: 4100000, views: 6150000, engagementRate: 6.4, producer: "Sanya Kulkarni", status: "Active" },
  { id: "CMP-210", name: "Myntra Winter Wardrobe", brand: "Myntra", channel: "FilterCopy", format: "Branded Reel", budget: 980000, views: 2100000, engagementRate: 5.4, producer: "", status: "Active" },
  { id: "CMP-211", name: "Cadbury Silk Valentine Mini", brand: "Mondelez", channel: "FilterCopy", format: "Short-form Sketch", budget: 1550000, views: 3800000, engagementRate: 6.7, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-212", name: "boAt Audio Work Mode", brand: "boAt", channel: "Nutshell", format: "Explainer Video", budget: 890000, views: 1680000, engagementRate: 4.9, producer: "Vikram Malhotra", status: "Completed" },
  { id: "CMP-213", name: "Samsung Galaxy Fold Story", brand: "Samsung", channel: "Dice Media", format: "Long-form Series", budget: 2950000, views: 3120000, engagementRate: 5.6, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-214", name: "Nestle Monsoon Chai Time", brand: "Nestle", channel: "Gobble", format: "Food & Lifestyle", budget: 1120000, views: 2450000, engagementRate: 6.1, producer: "Karan Mehta", status: "Completed" },
  { id: "CMP-215", name: "Flipkart Big Billion Hunt", brand: "Flipkart", channel: "FilterCopy", format: "Branded Reel", budget: 1750000, views: 4920000, engagementRate: 7.2, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-216", name: "Groww First Salary Guide", brand: "Groww", channel: "Nutshell", format: "Explainer Video", budget: 960000, views: 1940000, engagementRate: 5.8, producer: "Vikram Malhotra", status: "Completed" },
  { id: "CMP-217", name: "L'Oreal Serum Routine", brand: "L'Oreal", channel: "FilterCopy", format: "Branded Reel", budget: null, views: 1780000, engagementRate: 5.1, producer: "Sanya Kulkarni", status: "Active" },
  { id: "CMP-218", name: "Spotify Wrapped Office", brand: "Spotify", channel: "FilterCopy", format: "Short-form Sketch", budget: 1480000, views: 4120000, engagementRate: 7.6, producer: "Sanya Kulkarni", status: "Active" },
  { id: "CMP-219", name: "Tata Starbucks Cold Brew", brand: "Starbucks", channel: "Gobble", format: "Food & Lifestyle", budget: 1080000, views: 1980000, engagementRate: 5.7, producer: "Karan Mehta", status: "Completed" },
  { id: "CMP-220", name: "Bumble First Date Rules", brand: "Bumble", channel: "FilterCopy", format: "Short-form Sketch", budget: 1380000, views: 3650000, engagementRate: 6.9, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-221", name: "Airtel 5G Home Shift", brand: "Airtel", channel: "Dice Media", format: "Long-form Series", budget: 2400000, views: 2680000, engagementRate: 5.2, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-222", name: "Amul Protein Kitchen", brand: "Amul", channel: "Gobble", format: "Food & Lifestyle", budget: 920000, views: 2150000, engagementRate: 6.0, producer: "Karan Mehta", status: "Active" },
  { id: "CMP-223", name: "Zerodha Varsity Teen", brand: "Zerodha", channel: "Nutshell", format: "Explainer Video", budget: 1050000, views: 2340000, engagementRate: 6.5, producer: "Vikram Malhotra", status: "Completed" },
  { id: "CMP-224", name: "Maybelline Superstay Test", brand: "Maybelline", channel: "FilterCopy", format: "Branded Reel", budget: 1180000, views: 2890000, engagementRate: 6.4, producer: "Sanya Kulkarni", status: "Completed" },
  { id: "CMP-225", name: "Urban Company Diwali Clean", brand: "Urban Company", channel: "FilterCopy", format: "Short-form Sketch", budget: 1290000, views: 3180000, engagementRate: 6.2, producer: "", status: "Completed" },
  { id: "CMP-226", name: "Netflix Thriller Watchlist", brand: "Netflix", channel: "Dice Media", format: "Long-form Series", budget: 3500000, views: 4480000, engagementRate: 6.6, producer: "Sanya Kulkarni", status: "Active" },
  { id: "CMP-227", name: "Sleepy Owl Desk Coffee", brand: "Sleepy Owl", channel: "Gobble", format: "Food & Lifestyle", budget: 760000, views: 1420000, engagementRate: 5.3, producer: "Karan Mehta", status: "Completed" },
  { id: "CMP-228", name: "MakeMyTrip Solo Goa", brand: "MakeMyTrip", channel: "Dice Media", format: "Long-form Series", budget: 2650000, views: 3290000, engagementRate: 6.1, producer: "Sanya Kulkarni", status: "Active" },
  { id: "CMP-229", name: "Lenskart Work Frames", brand: "Lenskart", channel: "FilterCopy", format: "Branded Reel", budget: 1100000, views: 2540000, engagementRate: 5.9, producer: "Sanya Kulkarni", status: "Planning" },
  { id: "CMP-230", name: "Nothing Phone Glyph Lab", brand: "Nothing", channel: "Nutshell", format: "Explainer Video", budget: 980000, views: 1850000, engagementRate: 6.0, producer: "Vikram Malhotra", status: "Active" },
  { id: "CMP-231", name: "Dominos Late Night Edit", brand: "Dominos", channel: "Gobble", format: "Food & Lifestyle", budget: 1190000, views: 2760000, engagementRate: 6.4, producer: "Karan Mehta", status: "Completed" },
  { id: "CMP-232", name: "Tinder Ghosting Chronicles", brand: "Tinder", channel: "FilterCopy", format: "Short-form Sketch", budget: 1490000, views: 3940000, engagementRate: 7.1, producer: "Sanya Kulkarni", status: "Active" },
];

export const INITIAL_DEALS: DealRecord[] = [
  { id: "DL-301", dealTitle: "Nykaa Festive Glow Integration", brand: "Nykaa", campaignId: "CMP-201", creatorId: "CR-101", contractValue: 1850000, maxCreatorPayout: 220000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "kavita@nykaa.com", deliverablesVerified: true },
  { id: "DL-302", dealTitle: "Nykaa Festive Glow Integration (Dup)", brand: "Nykaa", campaignId: "CMP-202", creatorId: "CR-102", contractValue: 1850000, maxCreatorPayout: 220000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "", deliverablesVerified: true },
  { id: "DL-303", dealTitle: "Zomato Match Day IPL Package", brand: "Zomato", campaignId: "CMP-203", creatorId: "CR-111", contractValue: 1420000, maxCreatorPayout: 140000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "ritesh@zomato.com", deliverablesVerified: true },
  { id: "DL-304", dealTitle: "OnePlus Nord Series Anchor", brand: "OnePlus", campaignId: "CMP-205", creatorId: "CR-103", contractValue: 3200000, maxCreatorPayout: 280000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "nisha@oneplus.com", deliverablesVerified: true },
  { id: "DL-305", dealTitle: "OnePlus Nord Series Anchor (Alt)", brand: "OnePlus", campaignId: "CMP-206", creatorId: "CR-104", contractValue: 3200000, maxCreatorPayout: 280000, stage: "Signed", owner: "Vikram Malhotra", brandContact: "nisha@oneplus.com", deliverablesVerified: false },
  { id: "DL-306", dealTitle: "Swiggy Instamart Midnight Reels", brand: "Swiggy", campaignId: "CMP-207", creatorId: "CR-107", contractValue: 1250000, maxCreatorPayout: 175000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "amit@swiggy.in", deliverablesVerified: true },
  { id: "DL-307", dealTitle: "CRED Rent Pay Comedy Skit", brand: "CRED", campaignId: "CMP-208", creatorId: "CR-112", contractValue: 1650000, maxCreatorPayout: 210000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "rohit@cred.club", deliverablesVerified: true },
  { id: "DL-308", dealTitle: "Amazon Prime Campus Integration", brand: "Amazon Prime", campaignId: "CMP-209", creatorId: "CR-109", contractValue: 4100000, maxCreatorPayout: 320000, stage: "Signed", owner: "Vikram Malhotra", brandContact: "tanya@amazon.com", deliverablesVerified: true },
  { id: "DL-309", dealTitle: "Myntra Winter Reels Bundle", brand: "Myntra", campaignId: "CMP-210", creatorId: "CR-113", contractValue: 980000, maxCreatorPayout: 145000, stage: "Signed", owner: "Vikram Malhotra", brandContact: "", deliverablesVerified: false },
  { id: "DL-310", dealTitle: "Cadbury Silk Valentine Mini", brand: "Mondelez", campaignId: "CMP-211", creatorId: "CR-117", contractValue: 1550000, maxCreatorPayout: 165000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "sonali@mdlz.com", deliverablesVerified: true },
  { id: "DL-311", dealTitle: "boAt Audio Work Mode Tech", brand: "boAt", campaignId: "CMP-212", creatorId: "CR-105", contractValue: 890000, maxCreatorPayout: 150000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "kunal@boat-lifestyle.com", deliverablesVerified: true },
  { id: "DL-312", dealTitle: "Samsung Galaxy Fold Mini-Series", brand: "Samsung", campaignId: "CMP-213", creatorId: "CR-116", contractValue: 2950000, maxCreatorPayout: 290000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "deepak@samsung.com", deliverablesVerified: true },
  { id: "DL-313", dealTitle: "Nestle Monsoon Chai Stories", brand: "Nestle", campaignId: "CMP-214", creatorId: "CR-121", contractValue: 1120000, maxCreatorPayout: 155000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "preeti@nestle.in", deliverablesVerified: true },
  { id: "DL-314", dealTitle: "Flipkart Big Billion Hunt", brand: "Flipkart", campaignId: "CMP-215", creatorId: "CR-123", contractValue: 1750000, maxCreatorPayout: 180000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "anuj@flipkart.com", deliverablesVerified: true },
  { id: "DL-315", dealTitle: "Groww First Salary Explainer", brand: "Groww", campaignId: "CMP-216", creatorId: "CR-114", contractValue: 960000, maxCreatorPayout: 180000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "mehul@groww.in", deliverablesVerified: true },
  { id: "DL-316", dealTitle: "L'Oreal Serum Routine Reels", brand: "L'Oreal", campaignId: "CMP-217", creatorId: "CR-125", contractValue: 1140000, maxCreatorPayout: 130000, stage: "Signed", owner: "Vikram Malhotra", brandContact: "", deliverablesVerified: false },
  { id: "DL-317", dealTitle: "Spotify Wrapped Office Sketch", brand: "Spotify", campaignId: "CMP-218", creatorId: "CR-128", contractValue: 1480000, maxCreatorPayout: 170000, stage: "Signed", owner: "Vikram Malhotra", brandContact: "simi@spotify.com", deliverablesVerified: true },
  { id: "DL-318", dealTitle: "Starbucks Cold Brew Summer", brand: "Starbucks", campaignId: "CMP-219", creatorId: "CR-127", contractValue: 1080000, maxCreatorPayout: 150000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "arun@tatastarbucks.com", deliverablesVerified: true },
  { id: "DL-319", dealTitle: "Bumble First Date Comedy", brand: "Bumble", campaignId: "CMP-220", creatorId: "CR-131", contractValue: 1380000, maxCreatorPayout: 165000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "neha@bumble.com", deliverablesVerified: true },
  { id: "DL-320", dealTitle: "Airtel 5G Home Shift Drama", brand: "Airtel", campaignId: "CMP-221", creatorId: "CR-118", contractValue: 2400000, maxCreatorPayout: 220000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "saurabh@airtel.com", deliverablesVerified: true },
  { id: "DL-321", dealTitle: "Amul Protein Kitchen Series", brand: "Amul", campaignId: "CMP-222", creatorId: "CR-132", contractValue: 920000, maxCreatorPayout: 145000, stage: "Signed", owner: "Vikram Malhotra", brandContact: "rajesh@amul.coop", deliverablesVerified: true },
  { id: "DL-322", dealTitle: "Zerodha Varsity Teen Series", brand: "Zerodha", campaignId: "CMP-223", creatorId: "CR-126", contractValue: 1050000, maxCreatorPayout: 185000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "karthik@zerodha.com", deliverablesVerified: true },
  { id: "DL-323", dealTitle: "Maybelline Superstay Challenge", brand: "Maybelline", campaignId: "CMP-224", creatorId: "CR-119", contractValue: 1180000, maxCreatorPayout: 105000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "divya@loreal.com", deliverablesVerified: true },
  { id: "DL-324", dealTitle: "Urban Company Diwali Sketch", brand: "Urban Company", campaignId: "CMP-225", creatorId: "CR-134", contractValue: 1290000, maxCreatorPayout: 180000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "varun@urbancompany.com", deliverablesVerified: true },
  { id: "DL-325", dealTitle: "Netflix Thriller Watchlist", brand: "Netflix", campaignId: "CMP-226", creatorId: "CR-124", contractValue: 3500000, maxCreatorPayout: 250000, stage: "Signed", owner: "Vikram Malhotra", brandContact: "monica@netflix.com", deliverablesVerified: false },
  { id: "DL-326", dealTitle: "Sleepy Owl Desk Coffee Reels", brand: "Sleepy Owl", campaignId: "CMP-227", creatorId: "CR-115", contractValue: 760000, maxCreatorPayout: 135000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "ajay@sleepyowl.co", deliverablesVerified: true },
  { id: "DL-327", dealTitle: "MakeMyTrip Solo Goa Series", brand: "MakeMyTrip", campaignId: "CMP-228", creatorId: "CR-130", contractValue: 2650000, maxCreatorPayout: 240000, stage: "Signed", owner: "Vikram Malhotra", brandContact: "pallavi@makemytrip.com", deliverablesVerified: true },
  { id: "DL-328", dealTitle: "Lenskart Work Frames Pitch", brand: "Lenskart", campaignId: "CMP-229", creatorId: "CR-129", contractValue: 1100000, maxCreatorPayout: 120000, stage: "Lead", owner: "Vikram Malhotra", brandContact: "peeyush@lenskart.com", deliverablesVerified: false },
  { id: "DL-329", dealTitle: "Nothing Phone Glyph Lab", brand: "Nothing", campaignId: "CMP-230", creatorId: "CR-122", contractValue: 980000, maxCreatorPayout: 145000, stage: "Lead", owner: "Vikram Malhotra", brandContact: "manu@nothing.tech", deliverablesVerified: false },
  { id: "DL-330", dealTitle: "Dominos Late Night Edit", brand: "Dominos", campaignId: "CMP-231", creatorId: "CR-107", contractValue: 1190000, maxCreatorPayout: 170000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "kapil@jublfood.com", deliverablesVerified: true },
  { id: "DL-331", dealTitle: "Tinder Ghosting Chronicles", brand: "Tinder", campaignId: "CMP-232", creatorId: "CR-101", contractValue: 1490000, maxCreatorPayout: 195000, stage: "Lead", owner: "Vikram Malhotra", brandContact: "aahana@gotinder.com", deliverablesVerified: false },
  { id: "DL-332", dealTitle: "boAt Audio Work Mode (Duplicate)", brand: "boAt", campaignId: "CMP-212", creatorId: "CR-106", contractValue: 890000, maxCreatorPayout: 150000, stage: "Delivered", owner: "Vikram Malhotra", brandContact: "", deliverablesVerified: true },
];

export const INITIAL_PAYOUTS: PayoutRecord[] = [
  { id: "PAY-401", invoiceNo: "INV-26-081", creatorId: "CR-101", creatorName: "Rohan Mehta", dealId: "DL-301", amount: 215000, stage: "Verified", submittedDate: "2026-11-24", approvedBy: "", panOnFile: "ABCDE1234F", deliverableLink: "drive.pa/nykaa-cut1" },
  { id: "PAY-402", invoiceNo: "INV-26-081", creatorId: "CR-102", creatorName: "R. Mehta", dealId: "DL-301", amount: 215000, stage: "Submitted", submittedDate: "2026-11-25", approvedBy: "", panOnFile: "ABCDE1234F", deliverableLink: "drive.pa/nykaa-cut1" },
  { id: "PAY-403", invoiceNo: "INV-26-082", creatorId: "CR-111", creatorName: "Ishita Rao", dealId: "DL-303", amount: 165000, stage: "Submitted", submittedDate: "2026-11-26", approvedBy: "", panOnFile: "FGHIJ6789L", deliverableLink: "drive.pa/zomato-reel" },
  { id: "PAY-404", invoiceNo: "INV-26-083", creatorId: "CR-103", creatorName: "Ananya Sharma", dealId: "DL-304", amount: 275000, stage: "Verified", submittedDate: "2026-11-22", approvedBy: "", panOnFile: "BCDEF2345G", deliverableLink: "drive.pa/oneplus-ep1" },
  { id: "PAY-405", invoiceNo: "INV-26-084", creatorId: "CR-107", creatorName: "Meera Nair", dealId: "DL-306", amount: 170000, stage: "Approved", submittedDate: "2026-11-18", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "DEFGH4567J", deliverableLink: "drive.pa/swiggy-cut" },
  { id: "PAY-406", invoiceNo: "INV-26-085", creatorId: "CR-112", creatorName: "Siddharth Joshi", dealId: "DL-307", amount: 205000, stage: "Paid", submittedDate: "2026-11-10", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "GHIJK7890M", deliverableLink: "drive.pa/cred-skit" },
  { id: "PAY-407", invoiceNo: "INV-26-086", creatorId: "CR-109", creatorName: "Devansh Kapoor", dealId: "DL-308", amount: 315000, stage: "Verified", submittedDate: "2026-11-27", approvedBy: "", panOnFile: "EFGHI5678K", deliverableLink: "drive.pa/prime-campus" },
  { id: "PAY-408", invoiceNo: "INV-26-087", creatorId: "CR-113", creatorName: "Tanvi Kulkarni", dealId: "DL-309", amount: 140000, stage: "Submitted", submittedDate: "2026-11-28", approvedBy: "", panOnFile: "HIJKL8901N", deliverableLink: "" },
  { id: "PAY-409", invoiceNo: "INV-26-088", creatorId: "CR-117", creatorName: "Diya Menon", dealId: "DL-310", amount: 160000, stage: "Paid", submittedDate: "2026-11-05", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "KLMNO1234R", deliverableLink: "drive.pa/cadbury-mini" },
  { id: "PAY-410", invoiceNo: "INV-26-089", creatorId: "CR-105", creatorName: "Kabir Verma", dealId: "DL-311", amount: 145000, stage: "Approved", submittedDate: "2026-11-19", approvedBy: "Vikram Malhotra (Sales / Deals Lead)", panOnFile: "CDEFG3456H", deliverableLink: "drive.pa/boat-tech" },
  { id: "PAY-411", invoiceNo: "INV-26-090", creatorId: "CR-116", creatorName: "Vivaan Sengupta", dealId: "DL-312", amount: 285000, stage: "Verified", submittedDate: "2026-11-23", approvedBy: "", panOnFile: "JKLMN0123Q", deliverableLink: "drive.pa/samsung-fold" },
  { id: "PAY-412", invoiceNo: "INV-26-091", creatorId: "CR-121", creatorName: "Shruti Hegde", dealId: "DL-313", amount: 150000, stage: "Paid", submittedDate: "2026-11-08", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "OPQRS5678V", deliverableLink: "drive.pa/nestle-chai" },
  { id: "PAY-413", invoiceNo: "INV-26-092", creatorId: "CR-123", creatorName: "Pooja Krishnan", dealId: "DL-314", amount: 175000, stage: "Paid", submittedDate: "2026-11-12", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "QRSTU7890X", deliverableLink: "drive.pa/flipkart-hunt" },
  { id: "PAY-414", invoiceNo: "INV-26-093", creatorId: "CR-114", creatorName: "Aarav Bansal", dealId: "DL-315", amount: 175000, stage: "Approved", submittedDate: "2026-11-21", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "IJKLM9012P", deliverableLink: "drive.pa/groww-salary" },
  { id: "PAY-415", invoiceNo: "INV-26-094", creatorId: "CR-125", creatorName: "Aditi Roy", dealId: "DL-316", amount: 125000, stage: "Submitted", submittedDate: "2026-11-28", approvedBy: "", panOnFile: "", deliverableLink: "drive.pa/loreal-reel" },
  { id: "PAY-416", invoiceNo: "INV-26-095", creatorId: "CR-128", creatorName: "Harshvardhan Goel", dealId: "DL-317", amount: 195000, stage: "Verified", submittedDate: "2026-11-26", approvedBy: "", panOnFile: "UVWXY1234B", deliverableLink: "drive.pa/spotify-office" },
  { id: "PAY-417", invoiceNo: "INV-26-096", creatorId: "CR-127", creatorName: "Zoya Merchant", dealId: "DL-318", amount: 145000, stage: "Paid", submittedDate: "2026-11-09", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "TUVWX0123A", deliverableLink: "drive.pa/starbucks-brew" },
  { id: "PAY-418", invoiceNo: "INV-26-097", creatorId: "CR-131", creatorName: "Nandini Bose", dealId: "DL-319", amount: 160000, stage: "Paid", submittedDate: "2026-11-11", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "XYZAB4567E", deliverableLink: "drive.pa/bumble-date" },
  { id: "PAY-419", invoiceNo: "INV-26-098", creatorId: "CR-118", creatorName: "Pranav Iyer", dealId: "DL-320", amount: 215000, stage: "Approved", submittedDate: "2026-11-20", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "LMNOP2345S", deliverableLink: "drive.pa/airtel-shift" },
  { id: "PAY-420", invoiceNo: "INV-26-099", creatorId: "CR-132", creatorName: "Tushar Khanna", dealId: "DL-321", amount: 140000, stage: "Submitted", submittedDate: "2026-11-29", approvedBy: "", panOnFile: "YZABC5678F", deliverableLink: "drive.pa/amul-protein" },
  { id: "PAY-421", invoiceNo: "INV-26-100", creatorId: "CR-126", creatorName: "Manav Bhatia", dealId: "DL-322", amount: 180000, stage: "Paid", submittedDate: "2026-11-14", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "STUVW9012Z", deliverableLink: "drive.pa/zerodha-teen" },
  { id: "PAY-422", invoiceNo: "INV-26-101", creatorId: "CR-119", creatorName: "Riya Chatterjee", dealId: "DL-323", amount: 98000, stage: "Paid", submittedDate: "2026-11-15", approvedBy: "Vikram Malhotra (Sales / Deals Lead)", panOnFile: "MNOPQ3456T", deliverableLink: "drive.pa/maybelline" },
  { id: "PAY-423", invoiceNo: "INV-26-102", creatorId: "CR-134", creatorName: "Varun Saxena", dealId: "DL-324", amount: 175000, stage: "Approved", submittedDate: "2026-11-21", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "ABCDE7890H", deliverableLink: "drive.pa/urban-diwali" },
  { id: "PAY-424", invoiceNo: "INV-26-103", creatorId: "CR-124", creatorName: "Yashvardhan Singh", dealId: "DL-325", amount: 245000, stage: "Submitted", submittedDate: "2026-11-29", approvedBy: "", panOnFile: "RSTUV8901Y", deliverableLink: "" },
  { id: "PAY-425", invoiceNo: "INV-26-104", creatorId: "CR-115", creatorName: "Neha Chawla", dealId: "DL-326", amount: 130000, stage: "Verified", submittedDate: "2026-11-24", approvedBy: "", panOnFile: "", deliverableLink: "drive.pa/sleepyowl" },
  { id: "PAY-426", invoiceNo: "INV-26-105", creatorId: "CR-130", creatorName: "Raghavendra Kulkarni", dealId: "DL-327", amount: 235000, stage: "Verified", submittedDate: "2026-11-26", approvedBy: "", panOnFile: "WXYZA3456D", deliverableLink: "drive.pa/mmt-goa" },
  { id: "PAY-427", invoiceNo: "INV-26-106", creatorId: "CR-107", creatorName: "Meera Nair", dealId: "DL-330", amount: 165000, stage: "Paid", submittedDate: "2026-11-13", approvedBy: "Priya Nair (Finance Manager)", panOnFile: "DEFGH4567J", deliverableLink: "drive.pa/dominos-edit" },
  { id: "PAY-428", invoiceNo: "INV-26-106", creatorId: "CR-108", creatorName: "Meera N.", dealId: "DL-330", amount: 165000, stage: "Submitted", submittedDate: "2026-11-27", approvedBy: "", panOnFile: "DEFGH4567J", deliverableLink: "drive.pa/dominos-edit" },
  { id: "PAY-429", invoiceNo: "INV-26-107", creatorId: "CR-129", creatorName: "Suhana Bedi", dealId: "DL-328", amount: 110000, stage: "Submitted", submittedDate: "2026-11-30", approvedBy: "", panOnFile: "VWXYZ2345C", deliverableLink: "drive.pa/lenskart-draft" },
  { id: "PAY-430", invoiceNo: "INV-26-108", creatorId: "CR-122", creatorName: "Nikhil Tandon", dealId: "DL-329", amount: 135000, stage: "Submitted", submittedDate: "2026-11-30", approvedBy: "", panOnFile: "PQRST6789W", deliverableLink: "" },
  { id: "PAY-431", invoiceNo: "INV-26-109", creatorId: "CR-101", creatorName: "Rohan Mehta", dealId: "DL-331", amount: 185000, stage: "Submitted", submittedDate: "2026-12-01", approvedBy: "", panOnFile: "ABCDE1234F", deliverableLink: "drive.pa/tinder-pilot" },
  { id: "PAY-432", invoiceNo: "INV-26-110", creatorId: "CR-106", creatorName: "K. Verma", dealId: "DL-332", amount: 145000, stage: "Verified", submittedDate: "2026-11-27", approvedBy: "", panOnFile: "CDEFG3456H", deliverableLink: "drive.pa/boat-tech" },
];

export const SYNTHETIC_DOCUMENTS: SyntheticDocument[] = [
  {
    id: "DOC-01",
    title: "Q4 Creator Payout Policy & Threshold Controls",
    docType: "Policy",
    accessLevel: "Finance-only",
    updatedAt: "2026-11-15",
    owner: "Priya Nair (Finance)",
    content: `Section 1: Approval Thresholds. All creator payouts up to and including ₹2,00,000 may be approved by the Finance Manager, Sales / Deals Lead, or Admin once deliverables are verified by the Creative Producer or Talent Manager. Any single invoice or cumulative campaign payout exceeding ₹2,00,000 strictly requires final sign-off from the Finance Manager.
Section 2: Tax & Compliance Gate. Before disbursing funds in the ERP, the Finance team must confirm a valid 10-character PAN on file, a matching Deal ID, and zero duplicate invoice numbers. TDS is deducted at 10% under Section 194J for professional talent services.
Section 3: Payment SLA. Verified invoices approved before Wednesday 5:00 PM IST are settled in the Friday NEFT/RTGS batch. Target internal approval turnaround is under 24 hours.`,
  },
  {
    id: "DOC-02",
    title: "FY26 Studio Margin & Audit Ledger Summary",
    docType: "Policy",
    accessLevel: "Finance-only",
    updatedAt: "2026-11-28",
    owner: "Priya Nair (Finance)",
    content: `Pocket Aces Studio FY26 Q3-Q4 Target Gross Margin: Branded content campaigns must maintain a minimum 58% gross margin after creator fees and external production costs.
Current Risk Flags: 3 creator invoices exceeded contracted deal caps during November (Ishita Rao on Zomato Match Day exceeded ₹1,40,000 cap by ₹25,000; Harshvardhan Goel on Spotify Wrapped exceeded ₹1,70,000 cap by ₹25,000). Duplicate invoice submissions from R. Mehta (INV-26-081) and Meera N. (INV-26-106) are frozen pending ERP record merge.
Studio Reserve Policy: 8% of quarterly branded revenue is held in contingency for reshoot or compliance adjustments.`,
  },
  {
    id: "DOC-03",
    title: "Nykaa Festive Glow Master Brand Contract",
    docType: "Contract",
    accessLevel: "Sales+Finance",
    updatedAt: "2026-10-20",
    owner: "Vikram Malhotra (Sales)",
    content: `Master Services Agreement between Nykaa E-Retail Ltd and Pocket Aces Pictures Pvt Ltd for the "Nykaa Festive Glow" campaign.
Total Contract Value: ₹18,50,000 + applicable GST. Payment Schedule: 50% advance upon signing, 50% within 30 days of final deliverable publication.
Creator Payout Cap: Maximum allocated lead talent fee is ₹2,20,000 for Rohan Mehta across 1 FilterCopy hero sketch and 2 Instagram cutdowns.
Exclusivity Clause: Lead talent cannot endorse competing beauty e-commerce marketplaces for 45 days post-live date. Usage Rights: 6 months organic + paid digital boosting on Meta and YouTube.`,
  },
  {
    id: "DOC-04",
    title: "Zomato Match Day Sponsorship Commercials",
    docType: "Contract",
    accessLevel: "Sales+Finance",
    updatedAt: "2026-11-02",
    owner: "Vikram Malhotra (Sales)",
    content: `Commercial Insertion Order with Zomato Ltd for "Zomato Match Day Hunger" vertical reel series on FilterCopy.
Total Deal Value: ₹14,20,000. Guaranteed Views SLA: 4.5 Million combined views across Instagram Reels and YouTube Shorts within 14 days (actual delivered: 5.8 Million views).
Creator Fee Ceiling: Lead reel talent Ishita Rao is contracted at a strict ceiling of ₹1,40,000. Any rush-edit bonus above ₹1,40,000 requires a signed addendum from Zomato's brand team before Finance can release payment.`,
  },
  {
    id: "DOC-05",
    title: "OnePlus Nord Launch Film Commercial Agreement",
    docType: "Contract",
    accessLevel: "Sales+Finance",
    updatedAt: "2026-10-29",
    owner: "Vikram Malhotra (Sales)",
    content: `OnePlus India Branded Integration Agreement on Dice Media for "OnePlus Nord Launch Film".
Deal Value: ₹32,00,000. Lead Cast Budget Cap: Ananya Sharma capped at ₹2,80,000 for 4 shoot days and 1 behind-the-scenes reel.
Cancellation & Reshoot Terms: Brand-requested script changes after lock incur a 15% revision surcharge. Minimum 48 hours notice required for shoot schedule shifts.`,
  },
  {
    id: "DOC-06",
    title: "FilterCopy Gen-Z Dating Comedy Pitch Deck",
    docType: "Pitch Deck",
    accessLevel: "Creative-all",
    updatedAt: "2026-11-18",
    owner: "Sanya Kulkarni (Creative)",
    content: `FilterCopy Q4-Q1 Tentpole Slate: "Modern Dating & Flatmate Economics".
Format Mix: 6-minute YouTube anchor sketches paired with 3 punchy 45-second vertical Reels cutdowns per episode.
Top Performing Hook Formulas: Situational cold-opens under 4 seconds, relatable Mumbai/Bengaluru rent jokes, and awkward split-bill moments achieve 7.1%+ average engagement rate.
Target Release Window: Thursday 6:30 PM IST on YouTube Main, followed by Friday 1:00 PM IST on Instagram Reels.`,
  },
  {
    id: "DOC-07",
    title: "Dice Media Campus Diaries S3 Creative Brief",
    docType: "Brand Brief",
    accessLevel: "Creative-all",
    updatedAt: "2026-11-12",
    owner: "Sanya Kulkarni (Creative)",
    content: `Creative Brief for Amazon Prime x Dice Media "Campus Diaries Integration".
Tone & Visual Language: Warm natural lighting, handheld documentary framing in hostel corridors, fast-paced ensemble banter.
Mandatory Brand Beats: Seamless 20-second organic integration in Episode 2 during study-break snacking; avoid hard-sell product close-ups.
Deliverables: 1 Hero Episode (22 mins), 2 Character Shorts (60s each), and 4 vertical meme reaction clips.`,
  },
  {
    id: "DOC-08",
    title: "Gobble Monsoon & Late-Night Food Guidelines",
    docType: "Brand Brief",
    accessLevel: "Creative-all",
    updatedAt: "2026-11-05",
    owner: "Karan Mehta (Creative)",
    content: `Gobble Culinary Production Playbook:
Macro Food Shots: 60fps overhead ASMR pouring shots in the first 3 seconds increase 3-second hold rate by 28%.
Preferred Hosts: Meera Nair and Shruti Hegde lead comfort-food episodes; Tushar Khanna anchors late-night snack challenges.
Captioning Standard: High-contrast yellow/white kinetic subtitles required for all vertical food reels because 64% of mobile viewers watch on mute initially.`,
  },
  {
    id: "DOC-09",
    title: "Rohan Mehta Exclusive Talent Retainer Contract",
    docType: "Contract",
    accessLevel: "Talent+Finance",
    updatedAt: "2026-10-10",
    owner: "Arjun Deshmukh (Talent)",
    content: `Talent Representation & Retainer Agreement for Rohan Mehta (Creator ID: CR-101, PAN: ABCDE1234F).
Retainer Structure: Base per-sketch fee of ₹1,85,000, rising to ₹2,15,000 when brand integration includes exclusivity or 6-month paid media usage rights.
Agency Commission: Pocket Aces Talent Management retains 15% agency management fee on third-party external brand deals; 0% commission on internal FilterCopy/Dice Media originals.
Notice Period: 60 days written notice prior to quarterly renewal.`,
  },
  {
    id: "DOC-10",
    title: "Creator Exclusivity & Usage Rights Addendum",
    docType: "Policy",
    accessLevel: "Talent+Finance",
    updatedAt: "2026-11-22",
    owner: "Arjun Deshmukh (Talent)",
    content: `Standard Creator Rights Schedule for 2026:
1. Category Exclusivity: Creators receive a +15% uplift over base rate for 45-day category lockouts (e.g. Fintech, Beauty, Food Delivery).
2. Paid Whitelisting: Branded paid boosting on creator handles beyond 90 days requires an additional ₹35,000/month licensing fee.
3. Identity Hygiene: Talent Managers must ensure one canonical Creator ID and PAN record per artist before submitting invoices to avoid duplicate ERP holds.`,
  },
];

export const INITIAL_AUDIT_LOG: AuditLogEntry[] = [
  {
    id: "AUD-901",
    timestamp: "2026-11-27 11:15",
    actorName: "Priya Nair",
    actorRole: "Finance Manager",
    entityType: "Payout",
    entityId: "PAY-405",
    action: "Approved Payout",
    notes: "Swiggy Instamart Midnight (₹1,70,000) within deal cap ₹1,75,000.",
  },
  {
    id: "AUD-902",
    timestamp: "2026-11-26 16:40",
    actorName: "Arjun Deshmukh",
    actorRole: "Talent Manager",
    entityType: "Payout",
    entityId: "PAY-401",
    action: "Verified Deliverables",
    notes: "Verified FilterCopy hero sketch link drive.pa/nykaa-cut1 for Rohan Mehta.",
  },
  {
    id: "AUD-903",
    timestamp: "2026-11-25 14:20",
    actorName: "Vikram Malhotra",
    actorRole: "Sales / Deals Lead",
    entityType: "Deal",
    entityId: "DL-308",
    action: "Moved Deal to Signed",
    notes: "Amazon Prime Campus Integration (₹41,00,000) signed.",
  },
  {
    id: "AUD-904",
    timestamp: "2026-11-24 10:05",
    actorName: "Priya Nair",
    actorRole: "Finance Manager",
    entityType: "Payout",
    entityId: "PAY-406",
    action: "Marked Paid",
    notes: "CRED Rent Pay Skit (₹2,05,000) disbursed via NEFT batch.",
  },
];

export const DOC_ACCESS_LABELS: Record<DocAccessLevel, string> = {
  "Finance-only": "Finance, Admin",
  "Sales+Finance": "Sales, Finance, Admin",
  "Creative-all": "Creative, Sales, Talent, Admin",
  "Talent+Finance": "Talent, Finance, Admin",
};

export const INITIAL_ACCESS_REQUESTS: AccessRequestItem[] = [
  {
    id: "REQ-501",
    requesterName: "Sanya Kulkarni",
    requesterRole: "Creative Producer",
    resourceTitle: "Nykaa Festive Glow Master Brand Contract",
    accessLevel: "Sales+Finance",
    requestedAt: "Today, 09:15 AM",
    status: "pending",
  },
  {
    id: "REQ-502",
    requesterName: "Vikram Malhotra",
    requesterRole: "Sales / Deals Lead",
    resourceTitle: "Q4 Creator Payout Policy & Threshold Controls",
    accessLevel: "Finance-only",
    requestedAt: "Yesterday, 05:40 PM",
    status: "pending",
  },
];

export const INITIAL_SAVED_VIEWS: SavedTableView[] = [
  {
    id: "view-all",
    name: "All Records",
    table: "creators",
    filter: "all",
    search: "",
  },
  {
    id: "view-dupes",
    name: "Needs Dedupe",
    table: "creators",
    filter: "duplicates",
    search: "",
  },
  {
    id: "view-missing",
    name: "Missing Tax / Contact",
    table: "creators",
    filter: "missing",
    search: "",
  },
];

export const ROLE_DELTA_SUMMARY: Record<UserRole, string[]> = {
  "Finance Manager": [
    "4 payouts > ₹2,00,000 entered Verified queue",
    "2 duplicate invoice submissions flagged",
    "1 campaign below 58% margin alert",
  ],
  "Sales / Deals Lead": [
    "2 deals crossed 14 days in Signed stage",
    "Nykaa & OnePlus renewals due within 30 days",
    "3 Lead deals added ₹35.7L to pipeline",
  ],
  "Creative Producer": [
    "2 new brand briefs synced to Creative folder",
    "3 deliverables missing drive links on payouts",
    "FilterCopy dating slate averaged 7.1% engagement",
  ],
  "Talent Manager": [
    "Rohan Mehta & Ananya Sharma payouts awaiting Finance",
    "2 creator profiles missing PAN Tax IDs",
    "3 talent renewals approaching notice window",
  ],
  Admin: [
    "2 pending folder access requests awaiting review",
    "13 duplicate clusters detected across 4 ERP tables",
    "4 audit events recorded in last 48h",
  ],
};

