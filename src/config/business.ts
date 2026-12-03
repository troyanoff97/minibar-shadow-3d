export interface BusinessContacts {
  phone: string | null;
  whatsapp: string | null;
  telegram: string | null;
  email: string | null;
}

/** No confirmed MINI BAR order channel was supplied. Do not substitute developer contacts. */
export const businessContacts: BusinessContacts = {
  phone: null,
  whatsapp: null,
  telegram: null,
  email: null,
};
