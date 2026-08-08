// Entry point referenced by index.html — composition only.
// Complete a returning managed sign-in once before rendering, then bootstrap.
import { authClient } from "./lib/auth";

await authClient.managedAuth.handleRedirect();
await import("./__main");
