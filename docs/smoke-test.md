# Smoke Test — Dusk

Run this after every deployment (and before merging anything risky). It takes about 10 minutes. Use a private/incognito window so you start signed out.

Replace `<APP>` with `https://dusk-rust.vercel.app` (or `http://127.0.0.1:5173`) and `<API>` with `https://dusk-api.onrender.com` (or `http://127.0.0.1:4000`).

---

## 0. Services up

- [ ] `<API>/health` returns `{"ok":true}` (first call may take up to a minute on Render free tier)
- [ ] `<API>/api/bootstrap` without a token returns **401** `{"message":"You need to sign in."}`
- [ ] Supabase project is **not paused**

## 1. Landing page

- [ ] `<APP>/` loads with the aurora background, logo and "Make the work / feel like art." headline
- [ ] No errors in the browser console (especially no `Refused to … Content Security Policy`)
- [ ] "Start your board" and "Sign in" go to `/signin` (they read "Open your board" / "Open board" when signed in)
- [ ] Looks right on a phone width (~375 px)

## 2. Sign-in

- [ ] Google and GitHub buttons do **not** show "Not set up"
- [ ] **Google:** completes and lands on `<APP>/board` (not `127.0.0.1`)
- [ ] Sign out → **GitHub:** completes and lands on `/board`
- [ ] Sign out → **Magic link:** enter email → "check your inbox" → link opens `/board`
- [ ] Visiting `/signin` while signed in redirects to `/board`
- [ ] Visiting `/board` while signed out redirects to `/signin`
- [ ] Refreshing `/board` keeps you signed in (no Vercel 404)

## 3. Board basics

- [ ] Navbar greets you by first name; stats show
- [ ] Empty board shows the welcome state (new account)
- [ ] Create a task with title, notes, priority, due date → appears instantly in the right column
- [ ] Per-column "+" opens the create modal preset to that column
- [ ] Refresh the page → the task is still there

## 4. Drag and drop

- [ ] Drag a card to each other column, including an **empty** column → it moves and stays after refresh
- [ ] On a phone: press-and-hold then drag works; normal swipe still scrolls
- [ ] Keyboard: focus a card, Space, arrow keys, Space → it moves

## 5. Task drawer

- [ ] Clicking a card opens the drawer; Escape and the backdrop close it
- [ ] Edit title, notes, priority, due date, column → saved after refresh
- [ ] Add a comment → appears instantly, survives refresh
- [ ] Activity log shows "Created task", "Moved from … to …", etc.
- [ ] Delete (with confirmation) removes the card

## 6. Members, labels, filters

- [ ] Add a team member and a label with a swatch colour
- [ ] Assign both to a task → pills appear on the card
- [ ] Delete the member → pill disappears from the task; task remains
- [ ] Search finds tasks by title, notes and label name
- [ ] Priority / assignee / label filters work; "Clear" resets them

## 7. Dates

- [ ] A task due **today** shows "Today" (not yesterday) and counts as due soon
- [ ] A task due yesterday shows "overdue" and counts in Overdue
- [ ] Moving it to Done removes it from Overdue

## 8. Validation and errors

- [ ] A 201-character title is blocked in the UI
- [ ] Stop the API (locally) and move a card → the card snaps back and an error toast appears

## 9. Isolation (needs a second account)

- [ ] Sign in as user B in another browser → B's board does **not** show A's tasks
- [ ] Copy a task id from A (drawer URL / network tab), request it with B's token → **404**

## 10. Headers

```bash
curl -sI <APP>/ | grep -iE 'content-security-policy|x-frame-options|x-content-type-options|referrer-policy|permissions-policy'
curl -sI <API>/health | grep -iE 'content-security-policy|x-frame-options|strict-transport-security'
curl -s -H "Origin: https://evil.example" -I <API>/health | grep -i access-control-allow-origin   # expect nothing
```

- [ ] Client sends all five headers
- [ ] API sends helmet headers; unknown origin gets no `Access-Control-Allow-Origin`

## 11. Sign-out

- [ ] User menu → Sign out → back to the landing/sign-in page
- [ ] Browser back button does not show the board

---

**Record the result** (date, commit, who ran it, any failures) in the PR or release notes.
