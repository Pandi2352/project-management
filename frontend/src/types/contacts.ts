export type ContactStatus = 'LEAD' | 'CONTACT' | 'CUSTOMER' | 'INACTIVE';

export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
  status: ContactStatus;
  notes: string;
  projectId?: string | { id: string; name: string; key: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContactPayload {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  status?: ContactStatus;
  notes?: string;
  projectId?: string | null;
}

