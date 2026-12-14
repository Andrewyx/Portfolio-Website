// All site content lives here. To update the site, edit these arrays.

export const EMAIL = "andrewmaobc@gmail.com";

export interface Link {
  label: string;
  href: string;
}

// Shown under the name at the top of the page.
export const primaryLinks: Link[] = [
  { label: "Email", href: `mailto:${EMAIL}` },
  { label: "GitHub", href: "https://github.com/Andrewyx" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/andrewymao/" },
  { label: "itch.io", href: "https://andrewyx.itch.io/" },
  { label: "Resume", href: "/andrew_resume.pdf" },
];

// Shown in the footer.
export const otherLinks: Link[] = [
  { label: "Instagram", href: "https://www.instagram.com/a.ndrew.m_/" },
  { label: "Photography", href: "https://vsco.co/andrewyx/gallery" },
];

export interface Role {
  org: string;
  position: string;
  dates: string;
  desc: string;
  links?: Link[];
  // Slug of a longer write-up in posts/<slug>.md. Adds a "Read more" link once it's published.
  post?: string;
}

export const experience: Role[] = [
  {
    org: "Tesla",
    post: "tesla",
    position: "Software Engineering Intern",
    dates: "Aug. 2026 – present",
    desc: "Full-stack C++ engineer on the Infotainment UI team, building Tesla's in-vehicle touchscreen software experience & its suite of tools, service, and games!",
  },
  {
    org: "Redbrick (Shift)",
    post: "redbrick",
    position: "Software Engineering Intern",
    dates: "Jan. 2025 – Aug. 2025",
    desc: "Developer for the Shift browser on the Chromium team. Engineered in-app subscription services, user data synchronization, authentication, and established novel dev-ops tooling, such as performance profiling, and V8/Blink compiler feature set extensions.",
  },
  {
    org: "UBC Thunderbots",
    post: "thunderbots",
    position: "Software Co-Lead",
    dates: "Sept. 2023 – present",
    desc: "Co-leads the Software team building fully autonomous soccer robots for the RoboCup Small Size League, and authored the software section of the team's 2026 Team Description Paper. 35+ projects spanning AI infrastructure, gameplay logic, embedded firmware, and developer tooling.",
    links: [
      { label: "Team site", href: "https://www.ubcthunderbots.ca/" },
      { label: "2026 TDP", href: "https://ssl.robocup.org/wp-content/uploads/2026/04/2026_TDP_UBC-Thunderbots.pdf" },
    ],
  },
  {
    org: "UBC DMCBH",
    position: "Neurology Laboratory Assistant",
    dates: "Jun. 2023 – Jul. 2023",
    desc: "A member of the Djavad Mowafaghian Centre for Brain Health (DMCBH) in Cashman Labs, assisting experiments and research relating to neurodegenerative diseases such as ALS and protein misfolding.",
  },
];

export const categories = ["Games", "Robotics", "AI", "Web & Apps"] as const;
export type Category = (typeof categories)[number];

export interface Project {
  title: string;
  blurb: string;
  category: Category;
  event?: string;
  award?: string;
  live?: string;
  code?: string;
  // Favourites are listed first in their category.
  starred?: boolean;
}

export const projects: Project[] = [
  {
    title: "Execution Order",
    blurb: "Puzzle game where you control multiple versions of yourself in a time loop to escape an infinite cycle. Fully in-house, art included.",
    category: "Games",
    event: "GMTK 2025",
    award: "top 400 of 37k",
    live: "https://andrewyx.itch.io/execution-order",
    starred: true,
  },
  {
    title: "Handshake",
    blurb: "A robot + app pair that lets you and friends remotely control a handshake robot together: connection beyond a video call.",
    category: "Robotics",
    live: "https://handshake-664b7.firebaseapp.com/",
    code: "https://github.com/Andrewyx/Handshake",
    starred: true,
  },
  {
    title: "Pikspace",
    blurb: "A photorealistic DSLR camera simulator in VR for the Meta Quest 3, with aperture, shutter speed, ISO and focal length all simulated.",
    category: "Games",
    event: "nwHacks 2025",
    code: "https://github.com/TightGrapes/Pikspace",
  },
  {
    title: "Octochat",
    blurb: "Live RAG browser extension that answers questions about any GitHub repo: understand code, find implementations, debug faster.",
    category: "AI",
    event: "Hack the North 2024",
    code: "https://github.com/Andrewyx/Octochat-HTN2024",
  },
  {
    title: "Tongue Tied Tale",
    blurb: "A 2D metroidvania starring a hungry chameleon that devours everything in its path, even its enemies.",
    category: "Games",
    event: "GMTK 2024",
    award: "top 25% of 32.5k",
    code: "https://github.com/Watercooled-Grapes/GMTK-2024",
  },
  {
    title: "Loopy",
    blurb: "Community-driven transit ratings and trip planner for Metro Vancouver: rate bus/SkyTrain lines and plan routes like a local.",
    category: "Web & Apps",
    live: "https://loopy-423720.web.app/",
  },
  {
    title: "LaTent",
    blurb: "A LaTeX notebook and command reference that helps new users learn and remember LaTeX commands.",
    category: "Web & Apps",
    code: "https://github.com/Andrewyx/LaTenT",
  },
  {
    title: "SLack Off",
    blurb: "LLM-powered study companion that turns lectures and slides into personalized study plans, summaries and practice problems.",
    category: "AI",
    live: "https://www.slackoff.tech/",
  },
  {
    title: "Flint",
    blurb: "Unofficial Obsidian plugin that syncs your vault across devices through your own Firebase storage bucket.",
    category: "Web & Apps",
    code: "https://github.com/Andrewyx/Flint",
  },
  {
    title: "Soccer Bots",
    blurb: "WiFi-controlled soccer/jousting robots: ESP32 + custom PCBs with a low-latency WebSocket joystick UI.",
    category: "Robotics",
    code: "https://github.com/Andrewyx/Soccer-Bots",
  },
  {
    title: "Sirius B - Lift 7",
    blurb: "Defend your elevator against hordes of intergalactic creatures with a laser blaster and grappling hook. Inspired by Deep Rock Galactic.",
    category: "Games",
    event: "ZenoJam 2022",
    live: "https://zenbubbleyt.itch.io/sirius-b-lift-7",
    code: "https://github.com/Andrewyx/Lift-7---Sirius-B",
  },
  {
    title: "Flicker",
    blurb: "Horror puzzle & exploration game about the precious, fragile nature of life. Custom pixel art throughout.",
    category: "Games",
    event: "Dungeon Crawler Jam 2023",
    award: "top 40 of 200",
    live: "https://andrewyx.itch.io/flicker",
    code: "https://github.com/Andrewyx/Flicker",
  },
  {
    title: "Collidy Road",
    blurb: "Roles reversed on Crossy Road: play as the CARS trying to stop the chicken.",
    category: "Games",
    event: "GMTK 2023",
    award: "top 30% of 23k",
    live: "https://andrewyx.itch.io/collidyroad",
    code: "https://github.com/Andrewyx/CollidyRoad-GMTK23",
  },
  {
    title: "Butler Bot",
    blurb: "Autonomous package-delivery robot using OpenCV on a Raspberry Pi + ESP32 for fiducial tracking and navigation.",
    category: "Robotics",
    code: "https://github.com/Andrewyx/ButlerBot",
  },
  {
    title: "Roundtable",
    blurb: "Webscraper + messenger that finds and sends the daily UBC Vanier dining hall menu, for the hungry first-year.",
    category: "Web & Apps",
    code: "https://github.com/Andrewyx/Roundtable",
  },
];

export interface OpenSourceProject {
  title: string;
  desc: string;
  href: string;
}

export const openSource: OpenSourceProject[] = [
  {
    title: "fast-lapjv",
    desc: "A fast C++ implementation of the LAPJV (Jonker-Volgenant) algorithm for solving the linear assignment problem, with Python bindings.",
    href: "https://github.com/Andrewyx/fast-lapjv",
  },
  {
    title: "GitHub PR Autocomplete",
    desc: "A small Obsidian plugin that automatically embeds and autocompletes GitHub pull request links in your notes.",
    href: "https://github.com/Andrewyx/Github-PR-Autocomplete",
  },
  {
    title: "PyScreenReader",
    desc: "Parse on-screen information using the simplicity of Python on any platform.",
    href: "https://github.com/PyScreenReader/PyScreenReader",
  },
  {
    title: "PlatformIO Rules",
    desc: "Bazel Starlark rules for building and uploading Arduino programs using the PlatformIO build system.",
    href: "https://github.com/mum4k/platformio_rules",
  },
];

export const skills = {
  languages: ["C++", "Python", "C#", "Java", "Starlark", "JavaScript", "TypeScript"],
  tools: ["Bazel", "Chromium", "Unity", "React", "pybind11", "Protocol Buffers/nanopb"],
};
