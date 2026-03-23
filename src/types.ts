export interface Skill {
  id: string;
  name: string;
  description: string;
  authorUid: string;
  createdAt: any;
  updatedAt: any;
  installCommand?: string;
  tags?: string[];
  coverImage?: string;
}

export interface SkillFile {
  id: string;
  path: string;
  content: string;
  language?: string;
  createdAt: any;
}
