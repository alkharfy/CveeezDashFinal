// src/types.ts

export interface TaskServiceItem {
  type: string;
  language: string;
  deliveryTime: string;
  notes: string;
}

export interface ExperienceItem {
  companyName: string;
  jobTitle: string;
  startMonth: string;
  startYear: string;
  endMonth?: string | null;
  endYear?: string | null;
  isCurrent: boolean;
  notes: string;
}

export interface UserRef {
  uid: string;
  name: string;
}
