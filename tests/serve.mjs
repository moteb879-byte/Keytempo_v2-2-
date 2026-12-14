import { once } from "node:events";
import { serve } from "../tools/server.mjs";
export default async function start() {
  const server = serve(4191);
  await once(server, "listening");
  return async () => {
    server.close();
    server.closeAllConnections();
    await once(server, "close");
  };
}
