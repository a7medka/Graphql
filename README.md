# Graphql

A profile page for Reboot01 students. It logs in with your Reboot account, gets your data from the school's GraphQL API, and shows it as a game-style menu with a 3D duck.

**Live site:** https://a7medka.github.io/Graphql/

## Features

- Log in with a username or an email
- Error message when the login details are wrong
- Main page with username, level and audit ratio
- Stats page with total XP, last passed project and best skill
- Progress page with two SVG graphs:
  - XP over time
  - Audits done vs received
- Turn between pages with the menu, the arrows or the keyboard
- Works on phones

## How it works

1. The username and password are sent to the signin endpoint using Basic authentication.
2. The server returns a JWT, which is saved in localStorage.
3. Every GraphQL query sends the JWT as a Bearer token.
4. The server uses it to identify the user and return only the data they are allowed to see.
5. Logging out deletes the token.

## Query types

| Type           | Used for                                 |
| -------------- | ---------------------------------------- |
| Normal         | Username and audit information           |
| Nested         | XP history with the name of each project |
| With arguments | Total XP, level and best skill           |

## Built with

- HTML, CSS and JavaScript, with no framework
- GraphQL
- SVG for the graphs
- [Three.js](https://threejs.org/) for the duck

## Run it locally

The project uses JavaScript modules, so it needs a local server:

```
npx serve
```

Then open the address it shows. You need a Reboot01 account to log in.

## Files

| File            | What it does                                 |
| --------------- | -------------------------------------------- |
| `index.html`    | Page structure                               |
| `css/style.css` | Design and layout                            |
| `js/main.js`    | Switches between the login and profile pages |
| `js/auth.js`    | Login, logout and token                      |
| `js/api.js`     | Sends the GraphQL queries                    |
| `js/profile.js` | Gets the data and fills the page             |
| `js/graphs.js`  | Draws the SVG graphs                         |
| `js/duck.js`    | Draws the 3D duck                            |
