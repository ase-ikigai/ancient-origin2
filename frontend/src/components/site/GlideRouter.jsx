import { useLayoutEffect, useState } from "react";
import { NavigationType, Router, UNSAFE_createBrowserHistory as createBrowserHistory } from "react-router-dom";
import { glide } from "@/lib/motion";

// BrowserRouter, except that going to another page dissolves into it (see lib/motion.js). A redirect
// is not a move the shopper made, and a phone's own swipe back has its own animation, so those don't.
export function GlideRouter({ children }) {
  const [history] = useState(() => createBrowserHistory({ window, v5Compat: true }));
  const [at, setAt] = useState({ action: history.action, location: history.location });
  useLayoutEffect(() => history.listen(({ action, location }) => {
    const move = () => setAt({ action, location });
    if (action === NavigationType.Replace || window.event?.hasUAVisualTransition) move();
    else glide(move);
  }), [history]);
  return <Router location={at.location} navigationType={at.action} navigator={history}>{children}</Router>;
}
