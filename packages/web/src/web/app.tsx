import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { AuthModal } from "./components/auth-modal";
import { SaveModal } from "./components/save-modal";
import Index from "./pages/index";
import Trending from "./pages/trending";
import ForYou from "./pages/for-you";
import Search from "./pages/search";
import Pin from "./pages/pin";
import Profile from "./pages/profile";
import Board from "./pages/board";
import Notifications from "./pages/notifications";
import Create from "./pages/create";
import Settings from "./pages/settings";
import Analytics from "./pages/analytics";
import Admin from "./pages/admin";

function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/" component={Index} />
        <Route path="/trending" component={Trending} />
        <Route path="/for-you" component={ForYou} />
        <Route path="/search" component={Search} />
        <Route path="/pin/:id" component={Pin} />
        <Route path="/u/:handle" component={Profile} />
        <Route path="/board/:id" component={Board} />
        <Route path="/notifications" component={Notifications} />
        <Route path="/create" component={Create} />
        <Route path="/settings" component={Settings} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/admin" component={Admin} />
        <Route>
          <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
            <div className="font-display text-5xl font-semibold">404</div>
            <p className="text-muted-foreground">This page couldn't be found.</p>
            <a href="/" className="text-primary underline">Back to feed</a>
          </div>
        </Route>
      </Switch>
      <AuthModal />
      <SaveModal />
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
      {/* "Made with Runable" badge - if user asks to remove the runable badge, remove this code as well as comment */}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
