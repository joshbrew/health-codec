import { healthReady, healthReading } from "./index.js";
const configured = (id, client) => ({
  id,
  transport: "cloud",
  api: client,
  setup: () => healthReady(client)
});
const reading = async (result) => healthReading(await result);
export {
  configured,
  reading
};
