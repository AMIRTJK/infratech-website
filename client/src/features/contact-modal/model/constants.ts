import type { IContactFormData } from "./types";

export const EMAIL_MAX_LENGTH = 254;
export const EMAIL_PATTERN =
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;

export const INITIAL_FORM_DATA: IContactFormData = {
  name: "",
  email: "",
  phone: "",
  message: "",
  dateTime: "",
  website: "",
};
