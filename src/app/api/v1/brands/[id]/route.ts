import { deleteBrand, getBrand } from "@/modules/brands/brands";
import { api } from "@/modules/http/api";

export const GET = api(({ caller, params }) => getBrand(caller.accountId, params.id));
export const DELETE = api(({ caller, params }) => deleteBrand(caller.accountId, params.id));
