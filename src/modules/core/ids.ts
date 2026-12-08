import { customAlphabet } from "nanoid";

const nano = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 20);

export const newId = (prefix: string) => `${prefix}_${nano()}`;
