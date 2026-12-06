// Mock data matching the Figma screens. Replace with API calls later.

/* ---------- Admin ---------- */
export const stats = [
  { label: "Total voters", value: "4,820" },
  { label: "Votes cast", value: "2,917" },
  { label: "Turnout", value: "60.5%" },
  { label: "Active elections", value: "2" },
];

export const elections = [
  { id: 1, name: "Student union general", status: "Open", turnout: "61%", ends: "25 Nov" },
  { id: 2, name: "Faculty representative", status: "Open", turnout: "48%", ends: "26 Nov" },
  { id: 3, name: "Hostel council", status: "Upcoming", turnout: "0%", ends: "2 Jan" },
];

export const positions = ["President", "Secretary", "Treasurer"];

export const candidates = [
  { id: 1, name: "Chidi Okafor", position: "President" },
  { id: 2, name: "Fatima Abdullahi", position: "President" },
  { id: 3, name: "David Eze", position: "President" },
  { id: 4, name: "Amina Bello", position: "Secretary" },
  { id: 5, name: "John Ibrahim", position: "Secretary" },
  { id: 6, name: "Tunde Adeyemi", position: "Treasurer" },
  { id: 7, name: "Ngozi Nwosu", position: "Treasurer" },
];

export const avatarColors = ["#b9c48f", "#e6dcc8", "#e4c4b4"];

export const voterCounts = [
  { key: "All", count: "4,820" },
  { key: "Active", count: "4,790" },
  { key: "Pending", count: "18" },
  { key: "Inactive", count: "12" },
];

export const voters = [
  { id: 1, name: "Ada Okonkwo", studentNo: "20/1234", email: "ada@school.edu.ng", status: "Active" },
  { id: 2, name: "Tunde Adeyemi", studentNo: "20/1301", email: "tunde@school.edu.ng", status: "Active" },
  { id: 3, name: "Amina Bello", studentNo: "21/0457", email: "amina@school.edu.ng", status: "Pending" },
  { id: 4, name: "John Ibrahim", studentNo: "19/0982", email: "john@school.edu.ng", status: "Inactive" },
  { id: 5, name: "Ngozi Nwosu", studentNo: "22/0210", email: "ngozi@school.edu.ng", status: "Active" },
];

/* ---------- Results (admin + voter) ---------- */
// state: live | closed | published
export const resultsRows = [
  { slug: "student-union-general", name: "Student union general", status: "Voting open", turnout: "61%", state: "live" },
  { slug: "faculty-representative", name: "Faculty representative", status: "Closed", turnout: "48%", state: "closed" },
  { slug: "sports-committee-2025", name: "Sports committee 2025", status: "Published", turnout: "60%", state: "published" },
  { slug: "class-representative-2025", name: "Class representative 2025", status: "Published", turnout: "72%", state: "published" },
];

// candidates: [name, votes]
const threePositions = [
  { name: "President", candidates: [["Chidi Okafor", 1342], ["Faith Jackson", 961], ["Tunde Adeyemi", 614]] },
  { name: "Secretary", candidates: [["Amina Bello", 1688], ["John Ibrahim", 1229]] },
  { name: "Treasurer", candidates: [["Ngozi Nwosu", 1401], ["Sade Cole", 1052], ["Kemi Alade", 464]] },
];

export const resultDetails = {
  "sports-committee-2025": {
    heading: "Sports committee 2025",
    ended: "Ended 12 Mar, 6:00 PM",
    totalVotes: "2,917",
    turnout: "60.5%",
    abstained: "84",
    positions: threePositions,
  },
  "faculty-representative": {
    heading: "Faculty representative",
    ended: "Ended 24 Nov, 6:00 PM",
    totalVotes: "2,917",
    turnout: "60.5%",
    abstained: "84",
    positions: threePositions,
  },
  "class-representative-2025": {
    heading: "Class representative 2025",
    ended: "Ended 2 Feb, 6:00 PM",
    totalVotes: "1,180",
    turnout: "72%",
    abstained: "21",
    positions: [{ name: "Class representative", candidates: [["Ada Okonkwo", 610], ["Tunde Adeyemi", 570]] }],
  },
};

/* ---------- Voter ---------- */
export const voterUser = {
  firstName: "John",
  name: "John Okoro",
  email: "johnokoro@mtu.edu.ng",
  age: 18,
  nationality: "Nigerian",
  phone: "+234 9035582342",
};

export const votingElection = {
  id: "student-union-general-2026",
  title: "Student union general election 2026",
  shortTitle: "Student union general election",
  closesIn: "Closes in 2 days",
  opens: "Opens 24 Nov",
  closes: "Closes 25 Nov, 6:00 PM",
  about:
    "Choose your representatives for the 2026/27 session. You can vote once per position, and your choice is secret.",
  positions: [
    {
      name: "President",
      candidates: [
        { id: "p1", name: "John Okoro", dept: "Law", level: "400 level" },
        { id: "p2", name: "Faith Jackson", dept: "Engineering", level: "300 level" },
        { id: "p3", name: "David Eze", dept: "Fine Art", level: "300 level" },
      ],
    },
    {
      name: "General secretary",
      candidates: [
        { id: "g1", name: "Amina Bello", dept: "Mass Communication", level: "300 level" },
        { id: "g2", name: "Chidi Okafor", dept: "Medicine", level: "400 level" },
      ],
    },
    {
      name: "Welfare director",
      candidates: [
        { id: "w1", name: "Tunde Adeyemi", dept: "Engineering", level: "200 level" },
        { id: "w2", name: "Ngozi Nwosu", dept: "Law", level: "300 level" },
      ],
    },
  ],
};

export const upcomingElections = [
  { id: "faculty-representative", title: "Faculty representative", starts: "Starts 14 Dec" },
  { id: "hostel-council", title: "Hostel council", starts: "Starts 2 Jan" },
];

export const pastElections = [
  { slug: "sports-committee-2025", title: "Sports committee 2025" },
  { slug: "class-representative-2025", title: "Class representative 2025" },
];

export const votingHistory = [
  { title: "Sports committee 2025", code: "CI-7B2M-18XD" },
  { title: "Class representative 2025", code: "CI-4K9P-66TE" },
];

export const faqCategories = ["All", "Getting started", "Voting", "Results", "Account"];

export const faqs = [
  { cat: "Voting", q: "Is my vote really secret?", a: "Yes. Your choices are stored without your name. Only a confirmation code links to you, and it doesn't show who you voted for." },
  { cat: "Voting", q: "Can I change my vote after submitting?", a: "No. Check your choices on the review screen before you submit." },
  { cat: "Getting started", q: "I can't see an election. Why?", a: "The election may not be open yet, or you may not be on the voter list." },
  { cat: "Results", q: "When will results be published?", a: "After voting closes and the election officer has reviewed and published them." },
  { cat: "Voting", q: "What if I lose connection while voting?", a: "Your vote is only counted after you see the success screen. Log in again and check whether the election shows as voted." },
  { cat: "Account", q: "How do I change my password?", a: "Open Profile, go to Security and choose Change next to Password." },
];
