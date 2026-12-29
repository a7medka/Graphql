const SIGNIN_URL = "https://learn.reboot01.com/api/auth/signin";
const TOKEN_KEY = "jwt";

export async function login(identifier, password) {
  // encode credentials to base64
  const encoded = btoa(`${identifier}:${password}`);

  // send the credentials to the server
  const res = await fetch(SIGNIN_URL, {
    method: "POST",
    headers: { Authorization: `Basic ${encoded}` },
  });

  if (res.status >= 500) {
    throw new Error("Server error. Try again later.");
  }
  // stops if details are wrong
  if (!res.ok) {
    throw new Error("Invalid username/email or password.");
  }

  // Read the token and save it in localstorage
  const token = await res.json();
  localStorage.setItem(TOKEN_KEY, token);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}
