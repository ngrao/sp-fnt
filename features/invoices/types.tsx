export type Contact = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
};

export type PropertyContact = {
  contact: Contact;
};

export type Property = {
  id: string;
  name: string;
  address: string;
  contacts: PropertyContact[];
};

export type Job = {
  id: string;
  status: string;
  property: Property | null;
  quote: {
    id: string;
    contactId: string | null;
    contact: Contact | null;
  } | null;
};

export type JobVisitOption = {
  id: string;           // visitId
  jobId: string;
  startsAt: string;
  endsAt: string;
  status: string;
  jobType: string | null;
  property: { id: string; name: string; address: string } | null;
  contact: Contact | null;
};

export type JobItem = {
  id: string;
  title: string;
  description: string;
};

export type Employee = {
  id: string;
  name: string;
};