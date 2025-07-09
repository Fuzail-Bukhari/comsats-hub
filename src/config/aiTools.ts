// AI Tools Configuration
// This file contains approved external links and tools

export interface AITool {
  name: string;
  description: string;
  url: string;
  iconName: string;
  iconColor: string;
  bg: string;
  category: 'coding' | 'research' | 'general' | 'learning';
  verified: boolean;
}

// Verified and approved AI tools for students
export const AI_TOOLS: AITool[] = [
  {
    name: "Grok AI",
    description: "Advanced coding assistant for real-time programming help",
    url: "https://grok.com/chat",
    iconName: "FaCode",
    iconColor: "text-indigo-500",
    bg: "bg-indigo-50 dark:bg-indigo-900/20",
    category: "coding",
    verified: true
  },
  {
    name: "DeepSeek",
    description: "Intelligent study companion for personalized learning",
    url: "https://chat.deepseek.com/a/chat",
    iconName: "FaBook",
    iconColor: "text-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-900/20",
    category: "learning",
    verified: true
  },
  {
    name: "ChatGPT",
    description: "General-purpose AI for research and writing",
    url: "https://chat.openai.com",
    iconName: "FaRobot",
    iconColor: "text-purple-500",
    bg: "bg-purple-50 dark:bg-purple-900/20",
    category: "general",
    verified: true
  },
  {
    name: "GitHub Copilot",
    description: "AI pair programmer for code completion",
    url: "https://copilot.github.com",
    iconName: "FaGraduationCap",
    iconColor: "text-amber-500",
    bg: "bg-amber-50 dark:bg-amber-900/20",
    category: "coding",
    verified: true
  }
];

// Function to get icon component by name
export const getIconComponent = (iconName: string, className: string = "") => {
  const iconMap: { [key: string]: string } = {
    FaCode: "code",
    FaBook: "book", 
    FaRobot: "robot",
    FaGraduationCap: "graduation-cap"
  };
  
  return iconMap[iconName] || "circle";
};

// Validate external URLs before opening
export const isValidExternalURL = (url: string): boolean => {
  try {
    const urlObj = new URL(url);
    // Only allow HTTPS URLs
    if (urlObj.protocol !== 'https:') return false;
    
    // Check against approved domains
    const approvedDomains = [
      'grok.com',
      'chat.deepseek.com', 
      'chat.openai.com',
      'copilot.github.com'
    ];
    
    return approvedDomains.some(domain => urlObj.hostname === domain || urlObj.hostname.endsWith('.' + domain));
  } catch {
    return false;
  }
};
