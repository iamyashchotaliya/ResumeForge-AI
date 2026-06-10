/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ResumeData, Experience, Education, Project, Certification, Achievement } from '../types';
import { Mail, Phone, MapPin, Globe, Linkedin, Github } from 'lucide-react';

interface ResumeTemplateProps {
  data: ResumeData;
  template: 'modern' | 'professional' | 'minimal' | 'developer';
  colors?: {
    primary: string;
    text: string;
    accent: string;
  };
}

const TEMPLATE_COLORS = {
  modern: {
    primary: 'bg-indigo-700 text-white border-indigo-700',
    textPrimary: 'text-indigo-800',
    accent: 'indigo',
    border: 'border-indigo-100',
    bullet: 'bg-indigo-600',
  },
  professional: {
    primary: 'bg-surface text-white border-border',
    textPrimary: 'text-text-primary',
    accent: 'slate',
    border: 'border-border',
    bullet: 'bg-surface',
  },
  minimal: {
    primary: 'bg-zinc-100 text-zinc-900 border-zinc-300',
    textPrimary: 'text-zinc-800',
    accent: 'zinc',
    border: 'border-zinc-200',
    bullet: 'bg-zinc-800',
  },
  developer: {
    primary: 'bg-emerald-900 text-white border-emerald-900',
    textPrimary: 'text-emerald-800',
    accent: 'emerald',
    border: 'border-emerald-100',
    bullet: 'bg-emerald-600',
  },
};

export default function ResumeTemplates({ data, template }: ResumeTemplateProps) {
  const c = TEMPLATE_COLORS[template] || TEMPLATE_COLORS.modern;

  const {
    personalInfo,
    summary,
    experience = [],
    education = [],
    skills = [],
    projects = [],
    certifications = [],
    languages = [],
    achievements = [],
    sectionOrder = [],
  } = data;

  const renderContactItem = (icon: React.ReactNode, text: string, link?: string) => {
    if (!text) return null;
    return (
      <div className="flex items-center gap-1.5 text-xs text-gray-600 font-sans print:text-[10px]">
        {icon}
        {link ? (
          <a href={link} target="_blank" rel="noreferrer" className="hover:underline text-gray-700">
            {text}
          </a>
        ) : (
          <span>{text}</span>
        )}
      </div>
    );
  };

  const renderSection = (sectionId: string) => {
    switch (sectionId) {
      case 'personal':
        return null; // Rendered at the top or dedicated headers based on template

      case 'summary':
        if (!summary) return null;
        return (
          <div key="summary" className="mb-6 print:mb-4 break-inside-avoid">
            <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 pb-1 border-b ${c.border} ${c.textPrimary} print:text-xs print:mb-1.5`}>
              Professional Summary
            </h3>
            <p className="text-xs text-gray-700 leading-relaxed font-sans text-justify print:text-[10px]">
              {summary}
            </p>
          </div>
        );

      case 'experience': {
        if (experience.length === 0) return null;
        const renderExperienceItem = (exp: Experience) => (
          <div key={exp.id} className="break-inside-avoid">
            <div className="flex justify-between items-baseline mb-0.5">
              <h4 className="text-xs font-bold text-gray-800 font-sans print:text-[10px]">
                {exp.position} <span className="text-gray-400 font-normal">at</span> {exp.company}
              </h4>
              <span className="text-[11px] text-black font-mono">
                {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
              </span>
            </div>
            {exp.location && (
              <div className="text-[11px] text-black font-sans mb-1">{exp.location}</div>
            )}
            {exp.description && (
              <ul className="list-disc pl-4 space-y-1 text-xs text-gray-600 print:text-[10px]">
                {exp.description.split('\n').filter(Boolean).map((bullet, i) => (
                  <li key={i} className="leading-relaxed leading-normal text-justify">
                    {bullet.replace(/^[•-]\s*/, '')}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );

        return (
          <div key="experience" className="mb-6 print:mb-4">
            <div className="break-inside-avoid">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 pb-1 border-b ${c.border} ${c.textPrimary} print:text-xs print:mb-1.5`}>
                Professional Experience
              </h3>
              {experience[0] && renderExperienceItem(experience[0])}
            </div>
            {experience.length > 1 && (
              <div className="space-y-4 print:space-y-2.5 mt-4 print:mt-2.5">
                {experience.slice(1).map((exp) => renderExperienceItem(exp))}
              </div>
            )}
          </div>
        );
      }

      case 'education': {
        if (education.length === 0) return null;
        const renderEducationItem = (edu: Education) => (
          <div key={edu.id} className="break-inside-avoid">
            <div className="flex justify-between items-baseline">
              <h4 className="text-xs font-bold text-gray-800 font-sans print:text-[10px]">
                {edu.degree} {edu.fieldOfStudy ? `in ${edu.fieldOfStudy}` : ''}
              </h4>
              <span className="text-[11px] text-black font-mono">
                {edu.startDate} – {edu.current ? 'Present' : edu.endDate}
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-black font-sans">
              <span>{edu.school}</span>
              {edu.location && <span>{edu.location}</span>}
            </div>
            {edu.description && (
              <p className="text-[11px] text-gray-600 mt-1 pl-1 print:text-[9px] font-sans">
                {edu.description}
              </p>
            )}
          </div>
        );

        return (
          <div key="education" className="mb-6 print:mb-4">
            <div className="break-inside-avoid">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 pb-1 border-b ${c.border} ${c.textPrimary} print:text-xs print:mb-1.5`}>
                Education
              </h3>
              {education[0] && renderEducationItem(education[0])}
            </div>
            {education.length > 1 && (
              <div className="space-y-3 print:space-y-2 mt-3 print:mt-2">
                {education.slice(1).map((edu) => renderEducationItem(edu))}
              </div>
            )}
          </div>
        );
      }

      case 'skills': {
        if (skills.length === 0) return null;

        const categoriesOrder = [
          'Frontend',
          'Backend',
          'Database',
          'Programming Languages',
          'Tools & Platforms',
          'Soft Skills'
        ];

        const categorized: Record<string, string[]> = {};
        for (const cat of categoriesOrder) {
          categorized[cat] = [];
        }

        for (const skill of skills) {
          if (!skill.name) continue;
          const cleanName = skill.name.trim();
          
          let category = skill.level || '';
          
          if (!categoriesOrder.includes(category)) {
            const lowerSkill = cleanName.toLowerCase();
            
            const frontendKeywords = [
              'react', 'next.js', 'nextjs', 'angular', 'vue', 'vuejs', 'svelte', 'html', 'css', 
              'tailwind', 'javascript', 'js', 'typescript', 'ts', 'sass', 'less', 'bootstrap', 
              'jquery', 'webpack', 'vite', 'front', 'css3', 'html5', 'ui', 'ux', 'figma', 'design', 
              'responsive', 'material-ui', 'mui', 'shadcn', 'chakra', 'redux', 'flutter', 'web'
            ];

            const backendKeywords = [
              'node', 'nodejs', 'express', 'expressjs', 'nest.js', 'nestjs', 'django', 'flask', 
              'spring', 'springboot', 'spring boot', 'laravel', 'php', 'ruby', 'rails', 'golang', 
              'go', 'rust', 'backend', 'graphql', 'rest', 'api', 'apis', 'fastapi'
            ];

            const dbKeywords = [
              'mysql', 'postgres', 'postgresql', 'mongo', 'mongodb', 'redis', 'dynamo', 'dynamodb', 
              'sqlite', 'database', 'sql', 'oracle', 'firebase', 'firestore', 'supabase', 'prisma', 'cassandra', 'nosql'
            ];

            const langKeywords = [
              'python', 'java', 'c++', 'c#', '.net', 'asp.net', 'c language', 'c programming', 'ruby', 'kotlin', 'swift'
            ];

            const toolsKeywords = [
              'git', 'github', 'gitlab', 'jira', 'confluence', 'slack', 'vscode', 'vs code', 
              'trello', 'scrum', 'agile', 'testing', 'jest', 'cypress', 'mocha', 'wordpress', 
              'postman', 'swagger', 'webpack', 'npm', 'yarn', 'pnpm', 'linux', 'bash', 'cmd', 'aws', 'azure', 'gcp', 'docker', 'kubernetes'
            ];

            if (frontendKeywords.some(kw => lowerSkill.includes(kw))) {
              category = 'Frontend';
            } else if (backendKeywords.some(kw => lowerSkill.includes(kw))) {
              category = 'Backend';
            } else if (dbKeywords.some(kw => lowerSkill.includes(kw))) {
              category = 'Database';
            } else if (langKeywords.some(kw => lowerSkill.includes(kw))) {
              category = 'Programming Languages';
            } else if (toolsKeywords.some(kw => lowerSkill.includes(kw))) {
              category = 'Tools & Platforms';
            } else {
              category = 'Tools & Platforms';
            }
          }

          if (!categorized[category]) {
            categorized[category] = [];
          }
          categorized[category].push(cleanName);
        }

        const finalGroups: [string, string[]][] = [];
        for (const cat of categoriesOrder) {
          if (categorized[cat] && categorized[cat].length > 0) {
            finalGroups.push([cat, categorized[cat]]);
          }
        }
        for (const [cat, list] of Object.entries(categorized)) {
          if (!categoriesOrder.includes(cat) && list.length > 0) {
            finalGroups.push([cat, list]);
          }
        }

        return (
          <div key="skills" className="mb-6 print:mb-4 break-inside-avoid">
            <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 pb-1 border-b ${c.border} ${c.textPrimary} print:text-xs print:mb-1.5`}>
              Skills
            </h3>
            {template === 'developer' ? (
              <div className="space-y-2">
                {finalGroups.map(([category, list]) => (
                  <div key={category} className="text-xs text-gray-700 font-sans print:text-[10px] leading-relaxed">
                    <div className="font-mono text-emerald-800 font-bold mb-0.5 print:text-[8px]">{category}:</div>
                    <div className="flex flex-wrap gap-1">
                      {list.map((item, idx) => (
                        <span
                          key={idx}
                          className="bg-emerald-50 text-emerald-900 border border-emerald-100 px-1.5 py-0.5 rounded text-[10px] font-mono print:px-1 print:py-0 print:text-[8px]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5">
                {finalGroups.map(([category, list]) => (
                  <div key={category} className="text-xs text-gray-700 font-sans print:text-[10px] leading-relaxed text-justify">
                    <span className="font-bold text-gray-800">{category}: </span>
                    <span className="text-gray-600">{list.join(', ')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      case 'projects': {
        if (projects.length === 0) return null;
        const renderProjectItem = (proj: Project) => (
          <div key={proj.id} className="break-inside-avoid">
            <div className="flex justify-between items-baseline mb-0.5">
              <h4 className="text-xs font-bold text-gray-800 font-sans print:text-[10px] flex items-center gap-1">
                {proj.name}
                {proj.role && <span className="text-gray-400 font-normal text-[10px]">({proj.role})</span>}
              </h4>
              <span className="text-[11px] text-black font-mono">
                {proj.startDate} {proj.endDate ? `– ${proj.endDate}` : ''}
              </span>
            </div>
            {proj.url && (
              <a
                href={proj.url}
                className="text-[10px] text-indigo-600 hover:underline block font-mono mb-1 print:text-[9px]"
                target="_blank"
                rel="noreferrer"
              >
                {proj.url}
              </a>
            )}
            {proj.description && (
              <ul className="list-disc pl-4 space-y-1 text-xs text-gray-600 print:text-[10px] font-sans">
                {proj.description.split('\n').filter(Boolean).map((bullet, i) => (
                  <li key={i} className="leading-relaxed text-justify">
                    {bullet.replace(/^[•-]\s*/, '')}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );

        return (
          <div key="projects" className="mb-6 print:mb-4">
            <div className="break-inside-avoid">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 pb-1 border-b ${c.border} ${c.textPrimary} print:text-xs print:mb-1.5`}>
                Projects
              </h3>
              {projects[0] && renderProjectItem(projects[0])}
            </div>
            {projects.length > 1 && (
              <div className="space-y-4 print:space-y-2.5 mt-4 print:mt-2.5">
                {projects.slice(1).map((proj) => renderProjectItem(proj))}
              </div>
            )}
          </div>
        );
      }

      case 'certifications': {
        if (certifications.length === 0) return null;
        const renderCertificationItem = (cert: Certification) => (
          <div key={cert.id} className="break-inside-avoid">
            <div className="flex justify-between items-baseline">
              <h4 className="text-xs font-bold text-gray-800 font-sans print:text-[10px]">
                {cert.name}
              </h4>
              <span className="text-[11px] text-black font-mono">{cert.date}</span>
            </div>
            <div className="flex justify-between items-center text-[10px] text-gray-500 font-sans">
              <span>{cert.issuer}</span>
              {cert.url && (
                <a href={cert.url} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
                  Verify
                </a>
              )}
            </div>
          </div>
        );

        return (
          <div key="certifications" className="mb-6 print:mb-4">
            <div className="break-inside-avoid">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 pb-1 border-b ${c.border} ${c.textPrimary} print:text-xs print:mb-1.5`}>
                Certifications
              </h3>
              {certifications[0] && (
                <div className="mb-2 print:mb-1">
                  {renderCertificationItem(certifications[0])}
                </div>
              )}
            </div>
            {certifications.length > 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 print:grid-cols-1 print:gap-y-1">
                {certifications.slice(1).map((cert) => renderCertificationItem(cert))}
              </div>
            )}
          </div>
        );
      }

      case 'languages':
        if (languages.length === 0) return null;
        return (
          <div key="languages" className="mb-6 print:mb-4 break-inside-avoid">
            <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 pb-1 border-b ${c.border} ${c.textPrimary} print:text-xs print:mb-1.5`}>
              Languages
            </h3>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {languages.map((lang) => (
                <div key={lang.id} className="text-xs text-gray-700 font-sans print:text-[10px]">
                  <span className="font-semibold">{lang.name}</span>
                  {lang.proficiency ? (
                    <span className="text-gray-400 font-normal ml-1">({lang.proficiency})</span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        );

      case 'achievements': {
        if (achievements.length === 0) return null;
        const renderAchievementItem = (ach: Achievement) => (
          <div key={ach.id} className="break-inside-avoid">
            <div className="flex justify-between items-baseline mb-0.5">
              <h4 className="text-xs font-bold text-gray-800 font-sans print:text-[10px]">
                {ach.title}
              </h4>
              <span className="text-[11px] text-black font-mono">{ach.date}</span>
            </div>
            {ach.issuer && (
              <div className="text-[10px] text-gray-500 font-sans font-medium mb-0.5">{ach.issuer}</div>
            )}
            {ach.description && (
              <p className="text-[11px] text-gray-600 leading-relaxed font-sans print:text-[10px] text-justify">
                {ach.description}
              </p>
            )}
          </div>
        );

        return (
          <div key="achievements" className="mb-6 print:mb-4">
            <div className="break-inside-avoid">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 pb-1 border-b ${c.border} ${c.textPrimary} print:text-xs print:mb-1.5`}>
                Key Achievements
              </h3>
              {achievements[0] && renderAchievementItem(achievements[0])}
            </div>
            {achievements.length > 1 && (
              <div className="space-y-3 print:space-y-1.5 mt-3 print:mt-1.5">
                {achievements.slice(1).map((ach) => renderAchievementItem(ach))}
              </div>
            )}
          </div>
        );
      }

      default:
        return null;
    }
  };

  // Modern Template Layout
  if (template === 'modern') {
    return (
      <div className="bg-white text-gray-800 p-4 sm:p-6 md:p-8 min-h-[1050px] font-sans border border-gray-100 shadow-sm print:shadow-none print:border-none print:p-0" id="resume-container">
        {/* Header Style with left bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-6 border-b border-indigo-100 print:pb-4 print:mb-4">
          <div className="border-l-4 border-indigo-600 pl-4">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 font-sans print:text-xl">
              {personalInfo.fullName || 'Professional Practitioner'}
            </h1>
            <p className="text-sm font-medium text-indigo-700 font-sans mt-0.5 print:text-xs uppercase tracking-wider">
              {personalInfo.jobTitle || 'Industry Specialist'}
            </p>
          </div>
          <div className="mt-4 md:mt-0 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-gray-600 font-sans print:text-[9px]">
            {renderContactItem(<Mail className="w-3.5 h-3.5 text-indigo-600" />, personalInfo.email)}
            {renderContactItem(<Phone className="w-3.5 h-3.5 text-indigo-600" />, personalInfo.phone)}
            {renderContactItem(<MapPin className="w-3.5 h-3.5 text-indigo-600" />, personalInfo.location)}
            {renderContactItem(<Globe className="w-3.5 h-3.5 text-indigo-600" />, personalInfo.website, personalInfo.website)}
            {renderContactItem(<Linkedin className="w-3.5 h-3.5 text-indigo-600" />, personalInfo.linkedin ? 'LinkedIn' : '', personalInfo.linkedin)}
            {renderContactItem(<Github className="w-3.5 h-3.5 text-indigo-600" />, personalInfo.github ? 'GitHub' : '', personalInfo.github)}
          </div>
        </div>

        {/* Content columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:grid-cols-3 print:gap-4">
          <div className="lg:col-span-2 print:col-span-2 space-y-6 print:space-y-4">
            {sectionOrder.map((sectionId) => {
              if (['personal', 'skills', 'languages', 'certifications'].includes(sectionId)) return null;
              return renderSection(sectionId);
            })}
          </div>

          <div className="space-y-6 print:space-y-4">
            {renderSection('skills')}
            {renderSection('languages')}
            {renderSection('certifications')}
          </div>
        </div>
      </div>
    );
  }

  // Professional Template Layout (Balanced columns, classic dark look)
  if (template === 'professional') {
    return (
      <div className="bg-white text-gray-800 p-4 sm:p-6 md:p-8 min-h-[1050px] font-sans border border-gray-100 shadow-sm print:shadow-none print:border-none print:p-0" id="resume-container">
        {/* Centered structured header */}
        <div className="text-center pb-6 mb-6 border-b-2 border-border print:pb-4 print:mb-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-text-primary font-sans print:text-2xl">
            {personalInfo.fullName || 'Professional Practitioner'}
          </h1>
          <p className="text-xs font-semibold uppercase tracking-widest text-text-secondary mt-1 print:text-[10px]">
            {personalInfo.jobTitle || 'Industry Specialist'}
          </p>

          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-4 text-xs text-gray-600 font-mono print:text-[9px]">
            {personalInfo.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3 text-text-primary" /> {personalInfo.email}</span>}
            {personalInfo.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-text-primary" /> {personalInfo.phone}</span>}
            {personalInfo.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-text-primary" /> {personalInfo.location}</span>}
            {personalInfo.website && <span className="flex items-center gap-1"><Globe className="w-3 h-3 text-text-primary" /> {personalInfo.website}</span>}
            {personalInfo.linkedin && <span className="flex items-center gap-1"><Linkedin className="w-3 h-3 text-text-primary" /> LinkedIn</span>}
            {personalInfo.github && <span className="flex items-center gap-1"><Github className="w-3 h-3 text-text-primary" /> GitHub</span>}
          </div>
        </div>

        {/* Dynamic sections rendered sequentially in strict single column */}
        <div className="space-y-6 print:space-y-4">
          {sectionOrder.map((sectionId) => renderSection(sectionId))}
        </div>
      </div>
    );
  }

  // Minimal Template Layout (Ultra refined Swiss typography, generous negative space, light gray accenting)
  if (template === 'minimal') {
    return (
      <div className="bg-white text-zinc-900 p-4 sm:p-6 md:p-8 min-h-[1050px] font-sans border border-gray-100 shadow-sm print:shadow-none print:border-none print:p-0" id="resume-container">
        {/* Left aligned title, pure typography */}
        <div className="flex flex-col md:flex-row justify-between items-start mb-8 pb-6 border-b border-zinc-200 print:mb-6 print:pb-4">
          <div>
            <h1 className="text-3xl font-light tracking-tighter text-zinc-900 print:text-2xl">
              {personalInfo.fullName || 'Name Surname'}
            </h1>
            <p className="text-sm font-medium tracking-wide text-zinc-500 font-mono mt-0.5 uppercase print:text-xs">
              {personalInfo.jobTitle || 'Executive Title'}
            </p>
          </div>
          <div className="mt-4 md:mt-0 text-left md:text-right text-xs space-y-1 text-zinc-500 font-mono print:text-[8px]">
            {personalInfo.email && <div>{personalInfo.email}</div>}
            {personalInfo.phone && <div>{personalInfo.phone}</div>}
            {personalInfo.location && <div>{personalInfo.location}</div>}
            {personalInfo.website && <div className="underline">{personalInfo.website}</div>}
            {(personalInfo.linkedin || personalInfo.github) && (
              <div className="space-x-2">
                {personalInfo.linkedin && <span className="underline">LinkedIn</span>}
                {personalInfo.github && <span className="underline">GitHub</span>}
              </div>
            )}
          </div>
        </div>

        {/* Body content */}
        <div className="space-y-6 print:space-y-4">
          {sectionOrder.map((sectionId) => renderSection(sectionId))}
        </div>
      </div>
    );
  }

  // Developer Template Layout (Engineered monospace aspects, elegant, deep emerald branding)
  if (template === 'developer') {
    return (
      <div className="bg-white text-gray-800 p-4 sm:p-6 md:p-8 min-h-[1050px] font-sans border border-gray-100 shadow-sm print:shadow-none print:border-none print:p-0" id="resume-container">
        {/* Grid layout top header with console terminal vibes */}
        <div className="bg-emerald-950 text-white p-5 rounded-lg mb-6 flex flex-col md:flex-row justify-between items-center print:rounded-none print:mb-4 print:p-3">
          <div className="text-center md:text-left">
            <div className="font-mono text-emerald-400 text-xs">// SOFTWARE ENGINEER BLUEPRINT</div>
            <h1 className="text-2xl font-bold tracking-tight text-white font-mono mt-0.5 print:text-xl">
              {personalInfo.fullName || 'Developer.sh'}
            </h1>
            <p className="text-xs text-gray-300 font-mono mt-1">
              $ cat targeted_role.txt {`=>`} "{personalInfo.jobTitle || 'Systems Architect'}"
            </p>
          </div>
          <div className="mt-4 md:mt-0 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono text-gray-300 print:text-[9px]">
            {personalInfo.email && <div className="text-emerald-300">@ {personalInfo.email}</div>}
            {personalInfo.phone && <div># {personalInfo.phone}</div>}
            {personalInfo.location && <div>~ {personalInfo.location}</div>}
            {personalInfo.website && <div className="underline text-emerald-400">w: {personalInfo.website}</div>}
            {personalInfo.linkedin && <div className="underline">l: LinkedIn</div>}
            {personalInfo.github && <div className="underline text-emerald-400">g: GitHub</div>}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 print:grid-cols-4 print:gap-4 font-sans">
          {/* Main body content */}
          <div className="lg:col-span-3 print:col-span-3 space-y-6 print:space-y-4">
            {sectionOrder.map((sectionId) => {
              if (['personal', 'skills', 'languages'].includes(sectionId)) return null;
              return renderSection(sectionId);
            })}
          </div>

          {/* Left margin technical skills */}
          <div className="lg:col-span-1 print:col-span-1 space-y-6 print:space-y-4">
            {renderSection('skills')}
            {renderSection('languages')}
            {renderSection('certifications')}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
