import { VOICES } from "@/modules/assets/assets";
import { api } from "@/modules/http/api";

export const GET = api(async () => ({ object: "list", data: VOICES }));
