// The same rule the server checks: a number, and a letter or symbol beside it
export const PASSWORD_RULE = "Use at least 8 characters, with a number and a letter or symbol.";
export const strong = (p) => p.length >= 8 && /\d/.test(p) && /[^\d\s]/.test(p);
