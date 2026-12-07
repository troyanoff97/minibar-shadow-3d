export interface BusinessContacts {
  phone: string | null;
  whatsapp: string | null;
  telegram: string | null;
  email: string | null;
}

const barNumber = '+7 705 865 75 02';

export const businessContacts: BusinessContacts = {
  phone: barNumber,
  whatsapp: barNumber,
  telegram: null,
  email: null,
};

export const whatsappUrl = businessContacts.whatsapp
  ? 'https://wa.me/' + businessContacts.whatsapp.replace(/\D/g, '')
  : null;
export const phoneUrl = businessContacts.phone
  ? 'tel:' + businessContacts.phone.replace(/[^\d+]/g, '')
  : null;
