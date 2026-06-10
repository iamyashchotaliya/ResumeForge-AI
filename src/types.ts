/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
  jobTitle: string;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  fieldOfStudy: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Skill {
  id: string;
  name: string;
  level: string;
}

export interface Project {
  id: string;
  name: string;
  role: string;
  startDate: string;
  endDate: string;
  url: string;
  description: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  date: string;
  url: string;
}

export interface Language {
  id: string;
  name: string;
  proficiency: 'Native' | 'Fluent' | 'Professional' | 'Conversational' | '';
}

export interface Achievement {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
}

export interface ResumeData {
  personalInfo: PersonalInfo;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: Skill[];
  projects: Project[];
  certifications: Certification[];
  languages: Language[];
  achievements: Achievement[];
  sectionOrder: string[]; // ['personal', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages', 'achievements']
}

export interface SectionScore {
  section: string;
  score: number;
  maxScore: number;
}

export interface ATSAnalysis {
  score: number;
  missingSections: string[];
  keywordAnalysis: {
    keyword: string;
    found: boolean;
    importance: 'High' | 'Medium' | 'Low';
  }[];
  qualityInsights: string[];
  recommendations: string[];
  strengths?: string[];
  weaknesses?: string[];
  sectionScores?: SectionScore[];
}

export interface JobMatchAnalysis {
  matchPercentage: number;
  keyStrengths: string[];
  missingKeywords: string[];
  matchingKeywords?: string[];
  skillsGap: string[];
  improvementSuggestions: string[];
  tailoredSummaryRecommendation: string;
  categoryScores?: {
    technical: number;
    experience: number;
    methodology: number;
    softSkills: number;
  };
}

export interface Resume {
  id: string;
  userId: string;
  title: string;
  template: 'modern' | 'professional' | 'minimal' | 'developer';
  createdAt: string;
  updatedAt: string;
  data: ResumeData;
  atsAnalysis?: ATSAnalysis;
  jobMatch?: {
    jobDescription: string;
    analysis: JobMatchAnalysis;
  };
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  token?: string;
  photoURL?: string;
  isNewUser?: boolean;
}

export const INITIAL_RESUME_DATA: ResumeData = {
  personalInfo: {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    github: '',
    jobTitle: '',
  },
  summary: '',
  experience: [],
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  languages: [],
  achievements: [],
  sectionOrder: ['personal', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages', 'achievements'],
};
