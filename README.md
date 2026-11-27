# X follower agent for macOS

This local Node.js CLI connects to your running Google Chrome browser, opens a new tab in its existing session, checks your signed-in X username, and scans your followers. Preview is read-only. Apply displays a fresh preview and asks you to type one confirmation for the exact batch.

## Setup

1. Use Node.js 22.9+ and Chrome 144+ on macOS. Open Chrome in the profile where you are signed in to X. Use X's English interface.
2. Open chrome://inspect/#remote-debugging and enable remote debugging. Approve the connection prompt in Chrome when the agent starts. You can switch remote debugging off after the run. The CLI discovers Chrome's local WebSocket endpoint from its standard macOS user data directory.
3. In the unzipped project folder run:
   
   ```sh
   npm install
   cp .env.example .env
   chmod 600 .env
   ```

4. Open .env in your editor and set OPENAI_API_KEY to your own API key. The default model is gpt-4.1-mini. An exported environment variable also works.
5. Edit x-followers.json with your active account and every username you want to keep. For example:

   ```json
   {
     "account": "@your_handle",
     "keep": ["@alice", "@bob"]
   }
   ```

## Run

```sh
npm run preview
npm run apply
```

Preview prints protected users found, keep-list handles missing from the scan, and proposed removals. Check any missing keep-list handles for typos. Apply asks for the exact phrase printed in the terminal. A different answer cancels. Keep this Chrome profile open and leave the agent's tab alone while it runs.

The keep list is matched locally, case-insensitively, by full username. During apply, the OpenAI Responses API reads the available menu labels and selects the follower-removal item. Some X menu labels can contain usernames. Only the labels are sent. The API key stays in the Node process. A local check requires the exact English action before the agent clicks, and each confirmed click is printed in your terminal. Repeated identical menus reuse the earlier selection.

The final pass reports submitted removals absent from the refreshed list, approved users still present, and newly seen followers. Results reflect the followers X loaded. The agent infers the end after several settled bottom-of-page observations. If X stops loading silently, some followers may be missing from the scan. If the layout changes, the account switches, or a confirmation cannot be verified, the command stops. After a partial run, rerun preview and apply to work from the current list.

## Local browser test

```sh
npx playwright install chromium
npm test
```

Tests use a simulated X page in Chromium and a mocked OpenAI response. They exercise preview, cancellation, wrong-account detection, and removal of an exact handle while protecting a longer handle with the same prefix.
