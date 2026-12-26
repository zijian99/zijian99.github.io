export type RelicIconKind =
  | 'crystal'
  | 'compass'
  | 'gear'
  | 'shield'
  | 'quill'
  | 'prism'
  | 'grimoire'
  | 'waystone'
  | 'crown';

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  category: string;
  year: string;
  role: string;
  architecture: string;
  impact: string;
  highlights: string[];
  techStack: string[];
  badge: string;
  accentHex: string;
  icon: RelicIconKind;
  liveUrl?: string;
  liveLabel?: string;
  repoUrl?: string;
}

export interface ArchiveRepoItem {
  name: string;
  tagline: string;
  tech: string;
  url: string;
}

export interface SkillGroup {
  classTitle: string;
  accentHex: string;
  skills: {
    name: string;
    level: number;
  }[];
}

export interface ChronicleMilestone {
  period: string;
  title: string;
  place: string;
}

export interface PortfolioConfig {
  palaceTitleTop: string;
  palaceTitleMain: string;
  palaceSubtitle: string;
  owner: {
    name: string;
    handle: string;
    title: string;
    location: string;
    tagline: string;
    githubUrl: string;
    linkedinUrl: string;
    fypReportUrl: string;
  };
  archivistDialogue: {
    speaker: string;
    title: string;
    lines: string[];
  };
  milestones: ChronicleMilestone[];
  skillGroups: SkillGroup[];
  archiveRepos: ArchiveRepoItem[];
  projects: ProjectItem[];
}

/**
 * ZJ (zijian99) 真实 GitHub 公开项目配置 —— 精简高可读性卡片数据，避免文字堆砌。
 */
export const PORTFOLIO_DATA: PortfolioConfig = {
  palaceTitleTop: 'AZUR STARFIELD',
  palaceTitleMain: 'ZJ PORTFOLIO',
  palaceSubtitle: 'HD-2D Interactive Portfolio Sanctuary',
  owner: {
    name: 'ZJ',
    handle: 'zijian99',
    title: 'Full-Stack · AI · XR Engineer · NTU CS',
    location: 'Singapore / Malaysia',
    tagline: 'NTU Computer Science builder crafting Web apps, GenAI & CV systems, HoloLens 2 AR, and Android apps.',
    githubUrl: 'https://github.com/zijian99',
    linkedinUrl: 'https://www.linkedin.com/in/czj99/',
    fypReportUrl: 'https://dr.ntu.edu.sg/handle/10356/175268',
  },
  archivistDialogue: {
    speaker: 'Lumina',
    title: 'Starlight Sanctuary Guide',
    lines: [
      'Welcome to ZJ’s Starlight Sanctuary! Each glowing crystal shrine along the promenade preserves one of ZJ’s 6 real engineering projects — click any crystal or select an objective in the Quest Log on the left to walk right up to it.',
      'Explore the Astral Grimoire, Creator Chronicle, and Sky Waystone along the north terrace, open the Portfolio Codex anytime for a quick overview, or press [H] for cinematic photo mode.',
    ],
  },
  milestones: [
    {
      period: '2025',
      title: 'GenAI & Multi-Service Web Apps (Gemini 2.0, React, FastAPI, Docker)',
      place: 'Open Source / Render',
    },
    {
      period: '2024',
      title: 'NTU FYP (Digital Makeup CV) · HoloLens 2 AR & Unity VR · MERN SaaS',
      place: 'Nanyang Technological University',
    },
    {
      period: '2022 — 2023',
      title: 'SGSAFETY Android Emergency App (Kotlin, OSM, FCM) · AI & CV Labs',
      place: 'NTU Computer Science',
    },
  ],
  skillGroups: [
    {
      classTitle: 'Full-Stack Web',
      accentHex: '#48c6ff',
      skills: [
        { name: 'React / Vue / TypeScript', level: 92 },
        { name: 'Node.js / Express / FastAPI', level: 89 },
        { name: 'MongoDB / MSSQL / Docker', level: 84 },
      ],
    },
    {
      classTitle: 'AI & Vision',
      accentHex: '#b482ff',
      skills: [
        { name: 'Google GenAI (Gemini) / OpenAI', level: 90 },
        { name: 'Python / PyTorch / Segmentation', level: 88 },
        { name: 'CUDA / C++ / Color Transfer', level: 84 },
      ],
    },
    {
      classTitle: 'AR / XR & Mobile',
      accentHex: '#52e0b8',
      skills: [
        { name: 'Unity / C# / HoloLens 2 MRTK', level: 88 },
        { name: 'Vuforia / GLSL / HLSL Shaders', level: 84 },
        { name: 'Android (Kotlin & Java) / FCM', level: 86 },
      ],
    },
  ],
  archiveRepos: [
    {
      name: 'Unity_AR_Hololens2_Template',
      tagline: 'HoloLens 2 + MRTK starter template',
      tech: 'C# · Unity',
      url: 'https://github.com/zijian99/Unity_AR_Hololens2_Template',
    },
    {
      name: 'CZ4052_Assignment2',
      tagline: 'OpenAI Cloud Computing quiz chatbot',
      tech: 'OpenAI · Nemobot',
      url: 'https://github.com/zijian99/CZ4052_Assignment2',
    },
    {
      name: 'CZ4052_CloudComputing_Assignment1',
      tagline: 'TCP AIMD congestion tuning study',
      tech: 'Python · Networking',
      url: 'https://github.com/zijian99/CZ4052_CloudComputing_Assignment1',
    },
    {
      name: 'Unity_VRGame_Tutorial',
      tagline: 'VR interaction & world-space UI',
      tech: 'C# · Unity VR',
      url: 'https://github.com/zijian99/Unity_VRGame_Tutorial',
    },
  ],
  projects: [
    {
      id: 'project-resume-analyzer',
      title: 'AI Resume Analyzer',
      tagline: 'Gemini 2.0 Flash resume scoring, grammar review & career chatbot.',
      category: 'GenAI · Full-Stack',
      year: '2025',
      role: 'Full-Stack & GenAI Lead',
      architecture: 'React · Node Auth · FastAPI · Docker',
      impact: 'Live on Render · Gemini 2.0',
      highlights: [
        'AI resume feedback & rewrite suggestions via Gemini 2.0 Flash',
        'Spelling/grammar checker + interactive career advice chatbot',
        '3-service split: React, Node.js Auth, Python FastAPI + MongoDB',
      ],
      techStack: ['React', 'Node.js', 'FastAPI', 'Gemini 2.0', 'MongoDB', 'Docker'],
      badge: 'Live on Render',
      accentHex: '#48c6ff',
      icon: 'crystal',
      liveUrl: 'https://resume-analyzer-react.onrender.com/',
      liveLabel: 'LIVE APP',
      repoUrl: 'https://github.com/zijian99/resume_analyzer_web',
    },
    {
      id: 'project-saas-ecommerce',
      title: 'E-Commerce SaaS',
      tagline: 'Full-stack MERN commerce analytics & store management dashboard.',
      category: 'SaaS · Web',
      year: '2024',
      role: 'Full-Stack Web Engineer',
      architecture: 'MERN · REST API · Analytics UI',
      impact: 'Cloud Live Demo on Vercel',
      highlights: [
        'Full MERN stack (MongoDB, Express, React, Node.js)',
        'Sales analytics, product inventory & customer management views',
        'Cloud-deployed live demo on Vercel',
      ],
      techStack: ['MongoDB', 'Express', 'React', 'Node.js'],
      badge: 'Live on Vercel',
      accentHex: '#52e0b8',
      icon: 'compass',
      liveUrl: 'https://ecommerce-dashboard-client.vercel.app/',
      liveLabel: 'LIVE DEMO',
      repoUrl: 'https://github.com/zijian99/CZ4052_SaaSProject',
    },
    {
      id: 'project-fyp-makeup',
      title: 'Digital Makeup AI',
      tagline: 'NTU FYP · Semantic segmentation & Reinhard facial makeup transfer.',
      category: 'Computer Vision',
      year: '2024',
      role: 'Solo Researcher (NTU FYP)',
      architecture: 'PyTorch Seg · CUDA · Reinhard CV',
      impact: 'Published in DR-NTU Archive',
      highlights: [
        'Neural semantic segmentation for lips, eyes & skin regions',
        'Region-aware Reinhard Color Transfer from reference photos',
        'Published full thesis in NTU Digital Repository (DR-NTU)',
      ],
      techStack: ['Python', 'CUDA', 'C++', 'Segmentation'],
      badge: 'Published NTU FYP',
      accentHex: '#c084fc',
      icon: 'prism',
      liveUrl: 'https://dr.ntu.edu.sg/handle/10356/175268',
      liveLabel: 'FYP THESIS',
      repoUrl: 'https://github.com/zijian99/FYP_DigitalMakeup',
    },
    {
      id: 'project-ar-appnatomy',
      title: 'Appnatomy AR',
      tagline: 'HoloLens 2 mixed-reality healthcare anatomy app in Unity.',
      category: 'Unity · HoloLens 2',
      year: '2024',
      role: 'XR & Shader Engineer',
      architecture: 'Unity · HoloLens 2 MRTK · Vuforia',
      impact: 'Hands-Free 3D Anatomy AR',
      highlights: [
        'Hands-free 3D anatomy inspection via Microsoft MRTK',
        'Vuforia Engine marker tracking for spatial alignment',
        'Custom C# interactions & GLSL / HLSL shaders',
      ],
      techStack: ['Unity', 'C#', 'MRTK', 'Vuforia', 'HLSL'],
      badge: 'HoloLens 2 AR',
      accentHex: '#38bdf8',
      icon: 'shield',
      repoUrl: 'https://github.com/zijian99/CZ4001AR_Appnatomy',
    },
    {
      id: 'project-vr-color-game',
      title: '#C01012 VR Game',
      tagline: 'Unity VR color-phase obstacle course game with run, jump & shoot mechanics.',
      category: 'Unity · Virtual Reality',
      year: '2024',
      role: 'VR Gameplay Developer',
      architecture: 'Unity VR · C# Phase Physics',
      impact: 'Locomotion & Puzzle Combat',
      highlights: [
        'Color-matching collision rule: only same-color objects & player collide',
        'VR locomotion & puzzle interactions: running, jumping, and shooting',
        'Built in Unity & C# for NTU CZ4001 VR (Team 7)',
      ],
      techStack: ['Unity', 'C#', 'VR', 'Game Mechanics'],
      badge: 'CZ4001 VR Game',
      accentHex: '#f5b942',
      icon: 'gear',
      repoUrl: 'https://github.com/zijian99/CZ4001_VR-Project',
    },
    {
      id: 'project-sgsafety-mobile',
      title: 'SGSAFETY Mobile',
      tagline: 'Native Kotlin Android emergency safety app with AED maps & distress alerts.',
      category: 'Android · Kotlin',
      year: '2022',
      role: 'Android Mobile Engineer',
      architecture: 'Kotlin · OSM Routing · Firebase FCM',
      impact: 'Live SG AED Map & SOS Alerts',
      highlights: [
        'Live Singapore AED locations fetched from data.gov.sg API',
        'Interactive OpenStreetMap routing & markers via osmbonuspack',
        'Firebase Cloud Messaging (FCM) distress signal broadcast alerts',
      ],
      techStack: ['Kotlin', 'Android', 'OpenStreetMap', 'Firebase FCM', 'data.gov.sg'],
      badge: 'CZ2006 Mobile',
      accentHex: '#ff7b72',
      icon: 'quill',
      repoUrl: 'https://github.com/zijian99/CZ2006_GroupProject_SGSAFETY_Mobile',
    },
  ],
};
