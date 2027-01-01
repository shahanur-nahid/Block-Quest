# Block Quest

Block Quest is a browser puzzle game built with **Phaser 3**, **TypeScript**, and **Vite**. Fit pieces onto an 8 × 8 board, clear rows and columns, and beat your best score. Each tray gives you three pieces. Plan where all three will go before you commit to the first move.

## How to play

1. Drag a piece from the tray onto the board using your mouse or touchscreen.
2. Watch the placement preview. **Green** means the piece fits. **Pink** means it overlaps another block or extends beyond the board.
3. Release the piece to place it. A complete row or column clears immediately.
4. Use all three pieces to draw a new tray. The game ends when none of the remaining pieces fit.

**Tip:** Leave room for large shapes. A single placement can finish both a row and a column.

## Scoring and combos

| Action | Points | XP | Coins |
| --- | ---: | ---: | ---: |
| Place one square | 1 | 1 | 1 per 5 squares placed |
| Clear one row or column | 10 × combo multiplier | 10 | 5 |

Clear at least one line on consecutive moves to raise the multiplier from **1×** to **5×**. A move that clears no lines resets the streak.

For example, placing a four-square piece and clearing two lines at a 2× multiplier earns **44 points**. The piece earns 4 points, and the two lines earn 10 × 2 × 2 = 40 bonus points.

## Power-ups and progress

Spend coins in the shop on **Bomb**, **Rocket**, **Cannon**, and **Refresh**. Use a Rocket to clear a row or column, or use Refresh to draw new pieces. Claim daily rewards and earn XP to level up.

Your browser saves your best score, level, XP, coins, inventory, and daily reward streak in local storage. Clearing site data removes that progress.

## Run locally

Install [Node.js](https://nodejs.org/) with npm. Clone this repository or download and extract its ZIP file. Open a terminal in the folder containing `package.json`.

### Windows PowerShell

```powershell
npm.cmd install
npm.cmd run dev
```

Using `npm.cmd` also works when PowerShell blocks the `npm.ps1` script.

### macOS, Linux, or Windows Command Prompt

```sh
npm install
npm run dev
```

Open the **Local** URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). Keep the terminal open while playing. Press **Ctrl+C** to stop the server.

### Test on a phone

Connect your phone and computer to the same trusted Wi-Fi network. Stop the local server and restart it with the following command in PowerShell.

```powershell
npm.cmd run dev -- --host
```

Open the **Network** URL printed by Vite in your phone's browser.
