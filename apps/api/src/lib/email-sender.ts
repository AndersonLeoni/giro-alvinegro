import { z } from 'zod';

const addressSchema = z.email();

export const emailSenderSchema = z.string().trim().refine((value) => {
  const displayAddress = /^(?:"([^"\r\n]+)"|([^<>\r\n]+))\s*<([^<>\s]+)>$/.exec(value);
  if (!displayAddress) return addressSchema.safeParse(value).success;
  const displayName = (displayAddress[1] ?? displayAddress[2] ?? '').trim();
  return displayName.length > 0 && addressSchema.safeParse(displayAddress[3]).success;
}, 'Use um endereço de e-mail ou o formato Nome <email@dominio>.');
