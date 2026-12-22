import { useEffect } from "react";
import { useNavigationType } from "react-router-dom";

// Starts a page from its top whenever `what` changes, except when the back button brought us here
export function useTop(what) {
  const how = useNavigationType();
  useEffect(() => {
    if (how !== "POP") window.scrollTo(0, 0);
  }, [what]); // eslint-disable-line react-hooks/exhaustive-deps
}
