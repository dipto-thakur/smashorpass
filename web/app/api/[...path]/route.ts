import app from "@/lib/server/index";
import { getEnv } from "@/lib/server/lib";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const handle = (req: Request) => app.fetch(req, getEnv());
export { handle as GET, handle as POST, handle as OPTIONS };
