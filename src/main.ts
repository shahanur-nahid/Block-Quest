
import Phaser from 'phaser'
import './style.css'

type Shape = number[][]

interface PieceData {
  shape: Shape
  color: number
  slot: number
  homeX: number
  homeY: number
}

const CONFIG = {
  width: 480,
  height: 900,
  boardSize: 8,
  cell: 39,
  gap: 5,
  boardX: 66.5,
  boardY: 240,
  trayY: 690,
  trayWidth: 120,
}

const COLORS = {
  background: 0x101827,
  board: 0x1b293d,
  empty: 0x26364c,
  blue: 0x38bdf8,
  purple: 0xa78bfa,
  yellow: 0xfbbf24,
  green: 0x34d399,
  pink: 0xfb7185,
  white: '#f8fafc',
  muted: '#94a3b8',
}

const SHAPES: Shape[] = [
  [[1]],
  [[1, 1]],
  [[1, 1, 1]],
  [[1, 1, 1, 1]],
  [[1, 1, 1, 1, 1]],
  [[1, 0], [1, 1]],
  [[1, 0], [1, 0], [1, 1]],
  [[0, 1], [0, 1], [1, 1]],
  [[1, 1], [1, 1]],
  [[1, 1, 1], [1, 1, 1]],
  [[1, 1, 1], [0, 1, 0]],
  [[1, 0], [1, 1], [0, 1]],
  [[0, 1], [1, 1], [1, 0]],
  [[1, 1, 0], [0, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
]

const BLOCK_COLORS = [
  COLORS.blue,
  COLORS.purple,
  COLORS.yellow,
  COLORS.green,
  COLORS.pink,
]

class GameScene extends Phaser.Scene {
  private board: number[][] = []

  private boardGraphics!: Phaser.GameObjects.Graphics
  private ghostGraphics!: Phaser.GameObjects.Graphics
// AUDIO SYSTEM
private backgroundMusic?: Phaser.Sound.BaseSound
private soundEnabled = true
  private score = 0
  private bestScore = 0
  // PERSONAL BEST TRACKING
private previousBestScore = 0

  private isNewRecord = false
private gameOver = false
// Player progression system
private playerXP = 0
private playerLevel = 1
private xpToNextLevel = 100
private levelText!: Phaser.GameObjects.Text

private comboStreak = 0
private coins = 50
private coinsText!: Phaser.GameObjects.Text
private blocksSinceCoinReward = 0
// GAME STATISTICS
private totalBlocksPlaced = 0
private totalLinesCleared = 0
private highestCombo = 0
private coinsEarnedThisGame = 0
private xpEarnedThisGame = 0

// Power-up inventory
private inventory = {
  bomb: 0,
  rocket: 0,
  cannon: 0,
  refresh: 0
}
private shopOpen = false
private shopContainer?: Phaser.GameObjects.Container

// Daily rewards system
private dailyStreak = 0
private lastDailyClaim = ''
private dailyRewardOpen = false
private dailyRewardContainer?: Phaser.GameObjects.Container


private readonly dailyRewards = [
  20, 30, 40, 50, 70, 100, 150
]

private bombMode = false
private bombZones: Phaser.GameObjects.Zone[] = []
private bombPrompt?: Phaser.GameObjects.Text
// Rocket power-up
private rocketMode = false
private rocketOrientation: 'row' | 'column' | null = null
private rocketZones: Phaser.GameObjects.Zone[] = []
private rocketPrompt?: Phaser.GameObjects.Text
private rocketChoiceZones: Phaser.GameObjects.Zone[] = []
private rocketRowButton?: Phaser.GameObjects.Text
private rocketColumnButton?: Phaser.GameObjects.Text
// Cannon power-up
private cannonMode = false
private cannonZones: Phaser.GameObjects.Zone[] = []
private cannonPrompt?: Phaser.GameObjects.Text

  private scoreText!: Phaser.GameObjects.Text
  private bestText!: Phaser.GameObjects.Text

  private trayPieces: (Phaser.GameObjects.Container | null)[] = [
    null,
    null,
    null,
  ]

  constructor() {
    super('GameScene')
  }

  // --------------------------------
// AUDIO ASSET LOADING
// --------------------------------

preload() {
    // Load one audio key with browser-compatible format fallbacks.
    this.load.audio('bgMusic', [
      new URL('./assets/audio/background-music.wav', import.meta.url).href,
    ])
  }

  create() {
    this.boardGraphics = this.add.graphics().setDepth(1)
     this.score = 0
     this.isNewRecord = false
    
  this.gameOver = false
  this.trayPieces = [null, null, null]
  this.dailyRewardOpen = false
  this.dailyRewardContainer = undefined
  this.shopOpen = false
  this.shopContainer = undefined
    this.cameras.main.setBackgroundColor(COLORS.background)
    this.comboStreak = 0
this.blocksSinceCoinReward = 0
// Reset current game statistics
this.totalBlocksPlaced = 0
this.totalLinesCleared = 0
this.highestCombo = 0
this.coinsEarnedThisGame = 0
this.xpEarnedThisGame = 0


    this.board = Array.from(
      { length: CONFIG.boardSize },
      () => Array(CONFIG.boardSize).fill(0)
    )

    this.bestScore = Number(
      localStorage.getItem('blockQuestBest') || 0
    )
    this.previousBestScore = this.bestScore 

    // Load player progression
this.playerXP = Number(
  localStorage.getItem('blockQuestXP') || 0
)

this.playerLevel = Math.max(
  1,
  Number(localStorage.getItem('blockQuestLevel') || 1)
)

this.xpToNextLevel = 100 + (this.playerLevel - 1) * 50

this.coins = Number(
  localStorage.getItem('blockQuestCoins') ?? 50
)

// Load saved inventory
const savedInventory = localStorage.getItem(
  'blockQuestInventory'
)

if (savedInventory) {
  try {
    const parsedInventory = JSON.parse(savedInventory)
    this.inventory = {
      bomb: Math.max(0, Number(parsedInventory.bomb) || 0),
      rocket: Math.max(0, Number(parsedInventory.rocket) || 0),
      cannon: Math.max(0, Number(parsedInventory.cannon) || 0),
      refresh: Math.max(0, Number(parsedInventory.refresh) || 0),
    }
  } catch {
    this.inventory = { bomb: 0, rocket: 0, cannon: 0, refresh: 0 }
    localStorage.removeItem('blockQuestInventory')
  }
}

// Load daily reward progress
this.dailyStreak = Number(
  localStorage.getItem('blockQuestDailyStreak') || 0
)

this.lastDailyClaim =
  localStorage.getItem('blockQuestLastDailyClaim') || ''

this.bombMode = false
this.bombZones = []
this.rocketMode = false
this.rocketOrientation = null
this.rocketZones = []
this.rocketChoiceZones = []
this.cannonMode = false
this.cannonZones = []

    this.drawHeader()
    this.drawScorePanels()
    this.drawBoard()
    this.drawTray()

    this.ghostGraphics = this.add.graphics().setDepth(5)

    this.spawnPieces()
    this.setupDragging()

   // --------------------------------
// START BACKGROUND MUSIC
// --------------------------------

const startBackgroundMusic = () => {
  if (!this.soundEnabled) return

  if (!this.backgroundMusic) {
    this.backgroundMusic = this.sound.add('bgMusic', {
      loop: true,
      volume: 0.50,
    })
  }

  if (!this.backgroundMusic.isPlaying) {
    this.backgroundMusic.play()
  }
}

// Wait for the first real user interaction.
// This helps unlock audio on iPhone Safari.


// --------------------------------
// MOBILE AUDIO ACTIVATION
// --------------------------------

this.input.on('pointerdown', () => {
  if (!this.soundEnabled) return

  if (this.sound.locked) {
    this.sound.unlock()
    return
  }

  // Start or resume music after user interaction.
  if (!this.backgroundMusic) {
    startBackgroundMusic()
    return
  }

  if (!this.backgroundMusic.isPlaying) {
    startBackgroundMusic()
  }
})

// Register audio unlock handling.
this.sound.on(
  Phaser.Sound.Events.UNLOCKED,
  startBackgroundMusic
)


// Stop music when the scene shuts down.
this.events.once(
  Phaser.Scenes.Events.SHUTDOWN,
  () => {
    this.backgroundMusic?.stop()
  }
)


    // Daily rewards button
const dailyButton = this.add.text(
  400,
  45,
  'DAILY 🎁',
  {
    fontSize: '11px',
    fontStyle: 'bold',
    color: '#101827',
    backgroundColor: '#fbbf24',
    padding: {
      x: 9,
      y: 7
    }
  }
).setOrigin(0.5).setInteractive({
  useHandCursor: true
})

dailyButton.on('pointerdown', () => {
  this.openDailyRewards()
})
// Coin Shop button
const shopButton = this.add.text(
  80,
  45,
  'SHOP 🛒',
  {
    fontSize: '11px',
    fontStyle: 'bold',
    color: '#ffffff',
    backgroundColor: '#2563eb',
    padding: {
      x: 12,
      y: 7
    }
  }
).setOrigin(0.5).setInteractive({
  useHandCursor: true
})

shopButton.on('pointerdown', () => {
  this.openCoinShop()
})

  } 

private drawHeader() {
  this.add.text(240, 45, 'BLOCK QUEST', {
    fontFamily: 'Arial',
    fontSize: '29px',
    fontStyle: 'bold',
    color: COLORS.white,
  }).setOrigin(0.5)

  this.levelText = this.add.text(
    240,
    82,
    `LEVEL ${this.playerLevel}  •  XP ${this.playerXP}/${this.xpToNextLevel}`,
    {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fbbf24',
      letterSpacing: 1
    }
  ).setOrigin(0.5)
}
private drawScorePanels() {
  // Score panel
  this.drawPanel(55, 120, 170, 70)

  this.add.text(140, 137, 'SCORE', {
    fontSize: '11px',
    fontStyle: 'bold',
    color: COLORS.muted,
    letterSpacing: 2
  }).setOrigin(0.5)

  this.scoreText = this.add.text(140, 163, '0', {
    fontSize: '25px',
    fontStyle: 'bold',
    color: COLORS.white
  }).setOrigin(0.5)

  // Best score panel
  this.drawPanel(255, 120, 170, 70)

  this.add.text(340, 137, 'BEST SCORE', {
    fontSize: '11px',
    fontStyle: 'bold',
    color: COLORS.muted,
    letterSpacing: 2
  }).setOrigin(0.5)

  this.bestText = this.add.text(
    340,
    163,
    String(this.bestScore),
    {
      fontSize: '25px',
      fontStyle: 'bold',
      color: '#fbbf24'
    }
  ).setOrigin(0.5)
}

  private drawPanel(
    x: number,
    y: number,
    width: number,
    height: number
  ) {
    const graphics = this.add.graphics()

    graphics.fillStyle(COLORS.board, 1)
    graphics.fillRoundedRect(x, y, width, height, 13)

    graphics.lineStyle(1, 0x34445c, 0.7)
    graphics.strokeRoundedRect(x, y, width, height, 13)
  }


  private addBoardBackground(size: number) {
    const { boardX, boardY } = CONFIG

    this.boardGraphics.fillStyle(COLORS.board, 1)
    this.boardGraphics.fillRoundedRect(
      boardX - 10,
      boardY - 10,
      size + 20,
      size + 20,
      16
    )
  }

  private addBoardLabel() {
    // The board label is created only once.
    if (!this.children.getByName('boardLabel')) {
      this.add.text(240, 207, 'PUZZLE BOARD', {
        fontSize: '12px',
        fontStyle: 'bold',
        color: COLORS.muted,
        letterSpacing: 3,
      }).setOrigin(0.5).setName('boardLabel')
    }
  }
  
private drawBoard() {
  const { cell, gap, boardSize, boardX, boardY } = CONFIG

  const step = cell + gap
  const size = boardSize * cell + (boardSize - 1) * gap

  // Clear previous board graphics
  this.boardGraphics.clear()

  // Draw board background
  this.addBoardBackground(size)

  // Draw board cells
  for (let row = 0; row < boardSize; row++) {
    for (let col = 0; col < boardSize; col++) {
      const x = boardX + col * step
      const y = boardY + row * step

      const color = this.board[row][col] !== 0
        ? this.board[row][col]
        : COLORS.empty

      this.boardGraphics.fillStyle(color, 1)

      this.boardGraphics.fillRoundedRect(
        x,
        y,
        cell,
        cell,
        7
      )

      // Subtle highlight
      if (this.board[row][col] !== 0) {
        this.boardGraphics.fillStyle(0xffffff, 0.16)

        this.boardGraphics.fillRoundedRect(
          x + 4,
          y + 4,
          cell - 8,
          4,
          2
        )
      }
    }
  }

  // Draw board heading
  this.addBoardLabel()
}


  // --------------------------------
  // BLOCK PLACEMENT ANIMATION
  // --------------------------------

  private animatePlacedBlocks(
    cells: Array<{
      row: number
      col: number
      color: number
    }>
  ) {
    const step = CONFIG.cell + CONFIG.gap

    cells.forEach((cellData, index) => {
      const x = CONFIG.boardX + cellData.col * step
      const y = CONFIG.boardY + cellData.row * step

      const animationBlock = this.add.rectangle(
        x + CONFIG.cell / 2,
        y + CONFIG.cell / 2,
        CONFIG.cell - 2,
        CONFIG.cell - 2,
        cellData.color
      )

      animationBlock
        .setOrigin(0.5)
        .setDepth(3)
        .setScale(0.35)
        .setAlpha(0.85)

      this.tweens.add({
        targets: animationBlock,
        scale: 1,
        alpha: 0,
        duration: 180,
        delay: index * 15,
        ease: 'Back.Out',

        onComplete: () => {
          animationBlock.destroy()
        }
      })
    })
  }


  // --------------------------------
  // PIECE TRAY
  // --------------------------------


private drawTray() {
  // Tray heading
  this.add.text(240, 665, 'YOUR NEXT PIECES', {
    fontSize: '12px',
    fontStyle: 'bold',
    color: COLORS.muted,
    letterSpacing: 2,
  }).setOrigin(0.5)

  // Three piece panels
  const positions = [25, 180, 335]

  positions.forEach(x => {
    this.drawPanel(x, CONFIG.trayY, CONFIG.trayWidth, 85)
  })

  // Power-up heading
  this.add.text(240, 805, 'POWER-UPS', {
    fontSize: '11px',
    color: COLORS.muted,
    fontStyle: 'bold',
    letterSpacing: 2,
  }).setOrigin(0.5)

  // Coin balance
  this.coinsText = this.add.text(
    405,
    805,
    `COINS ${this.coins}`,
    {
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#fbbf24',
    }
  ).setOrigin(0.5)

  // Power-up labels
  const powerups = [
    ['BOMB', 45],
    ['ROCKET', 155],
    ['CANNON', 265],
    ['REFRESH', 375],
  ]

  powerups.forEach(([label, x]) => {
    this.add.text(Number(x), 835, String(label), {
      fontSize: '9px',
      color: COLORS.muted,
      fontStyle: 'bold',
    }).setOrigin(0.5)
  })

  // Bomb button interaction
  this.add.zone(45, 835, 80, 40)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => {
      this.activateBomb()
    })

    // Rocket button interaction
this.add.zone(155, 835, 80, 40)
  .setInteractive({ useHandCursor: true })
  .on('pointerdown', () => {
    this.activateRocket()
  })
// Cannon button interaction
this.add.zone(265, 835, 80, 40)
  .setInteractive({ useHandCursor: true })
  .on('pointerdown', () => {
    this.activateCannon()
  })
  // Refresh button interaction
this.add.zone(375, 835, 80, 40)
  .setInteractive({ useHandCursor: true })
  .on('pointerdown', () => {
    this.refreshPieces()
  })
  
  // Footer
  this.add.text(
    240,
    878,
    'PLACE BLOCKS  •  CLEAR ROWS  •  BEAT YOUR BEST',
    {
      fontSize: '9px',
      color: COLORS.muted,
      letterSpacing: 1,
    }
  ).setOrigin(0.5)
}


  // --------------------------------
  // GENERATE THREE PIECES
  // --------------------------------

  private spawnPieces() {
    for (let slot = 0; slot < 3; slot++) {
      const shape = Phaser.Utils.Array.GetRandom(SHAPES)
      const color = Phaser.Utils.Array.GetRandom(BLOCK_COLORS)

      this.createPiece(slot, shape, color)
    }
  }

  private createPiece(
    slot: number,
    shape: Shape,
    color: number
  ) {
    const blockSize = 22
    const blockGap = 4
    const step = blockSize + blockGap

    const columns = Math.max(...shape.map(row => row.length))
    const rows = shape.length

    const width = columns * blockSize + (columns - 1) * blockGap
    const height = rows * blockSize + (rows - 1) * blockGap

    const panelX = [25, 180, 335][slot]

    const homeX = panelX + (CONFIG.trayWidth - width) / 2
    const homeY = CONFIG.trayY + (85 - height) / 2

    const container = this.add.container(homeX, homeY)
    container.setDepth(10)

    const graphics = this.add.graphics()

    shape.forEach((row, rowIndex) => {
      row.forEach((value, colIndex) => {
        if (!value) return

        const x = colIndex * step
        const y = rowIndex * step

        graphics.fillStyle(color, 1)
        graphics.fillRoundedRect(
          x,
          y,
          blockSize,
          blockSize,
          5
        )

        graphics.fillStyle(0xffffff, 0.16)
        graphics.fillRoundedRect(
          x + 3,
          y + 3,
          blockSize - 6,
          4,
          2
        )
      })
    })

    container.add(graphics)

    container.setSize(width, height)


const hitPadding = 12

container.setInteractive(
  new Phaser.Geom.Rectangle(
    -hitPadding,
    -hitPadding,
    width + hitPadding * 2,
    height + hitPadding * 2
  ),
  Phaser.Geom.Rectangle.Contains
)

this.input.setDraggable(container)


    const data: PieceData = {
      shape,
      color,
      slot,
      homeX,
      homeY,
    }

    container.setData('piece', data)

    this.trayPieces[slot] = container
  }

  // --------------------------------
  // DRAG AND DROP
  // --------------------------------

  
private setupDragging() {
    this.input.dragDistanceThreshold = 6
    this.input.dragTimeThreshold = 0

    this.input.on(
      'dragstart',
      (
        pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.GameObject
      ) => {
        const piece = gameObject as Phaser.GameObjects.Container

        if (
          !piece.active ||
          this.gameOver ||
          this.bombMode ||
          this.rocketMode ||
          this.cannonMode
        ) return

        // Preserve the exact point where the player grabbed the piece.
        piece.setData('dragOffsetX', pointer.worldX - piece.x)
        piece.setData('dragOffsetY', pointer.worldY - piece.y)

        piece.setDepth(20)
        piece.setScale(1.08)
        this.children.bringToTop(piece)
      }
    )

    this.input.on(
      'drag',
      (
        pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.GameObject
      ) => {
        const piece = gameObject as Phaser.GameObjects.Container

        if (!piece.active || this.gameOver) return

        const offsetX = Number(piece.getData('dragOffsetX') ?? 0)
        const offsetY = Number(piece.getData('dragOffsetY') ?? 0)

        piece.setPosition(
          pointer.worldX - offsetX,
          pointer.worldY - offsetY
        )

        this.updatePreview(piece)
      }
    )

    this.input.on(
      'dragend',
      (
        _pointer: Phaser.Input.Pointer,
        gameObject: Phaser.GameObjects.GameObject
      ) => {
        const piece = gameObject as Phaser.GameObjects.Container

        if (!piece.active) return

        piece.setScale(1)
        this.ghostGraphics.clear()

        const placement = this.getPlacement(piece)
        const data = piece.getData('piece') as PieceData

        if (
          this.canPlace(
            data.shape,
            placement.row,
            placement.col
          )
        ) {
          this.placePiece(
            piece,
            placement.row,
            placement.col
          )
        } else {
          piece.setPosition(data.homeX, data.homeY)
          piece.setDepth(10)
        }

        piece.setData('dragOffsetX', 0)
        piece.setData('dragOffsetY', 0)
      }
    )
  }

  private getPlacement(piece: Phaser.GameObjects.Container) {
    const step = CONFIG.cell + CONFIG.gap

    return {
      row: Math.round((piece.y - CONFIG.boardY) / step),
      col: Math.round((piece.x - CONFIG.boardX) / step),
    }
  }

  // --------------------------------
  // PREVIEW
  // --------------------------------

  private updatePreview(piece: Phaser.GameObjects.Container) {
    this.ghostGraphics.clear()

    const data = piece.getData('piece') as PieceData
    const placement = this.getPlacement(piece)

    const valid = this.canPlace(
      data.shape,
      placement.row,
      placement.col
    )

    const color = valid ? COLORS.green : COLORS.pink
    const step = CONFIG.cell + CONFIG.gap

    this.ghostGraphics.fillStyle(color, 0.4)

    data.shape.forEach((row, rowIndex) => {
      row.forEach((value, colIndex) => {
        if (!value) return

        const boardRow = placement.row + rowIndex
        const boardCol = placement.col + colIndex

        if (
          boardRow < 0 ||
          boardRow >= CONFIG.boardSize ||
          boardCol < 0 ||
          boardCol >= CONFIG.boardSize
        ) return

        const x = CONFIG.boardX + boardCol * step
        const y = CONFIG.boardY + boardRow * step

        this.ghostGraphics.fillRoundedRect(
          x,
          y,
          CONFIG.cell,
          CONFIG.cell,
          7
        )
      })
    })
  }

  // --------------------------------
  // VALIDATION
  // --------------------------------

  private canPlace(
    shape: Shape,
    startRow: number,
    startCol: number
  ): boolean {
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (!shape[row][col]) continue

        const boardRow = startRow + row
        const boardCol = startCol + col

        if (
          boardRow < 0 ||
          boardRow >= CONFIG.boardSize ||
          boardCol < 0 ||
          boardCol >= CONFIG.boardSize
        ) {
          return false
        }

        if (this.board[boardRow][boardCol] !== 0) {
          return false
        }
      }
    }

    return true
  }

  // --------------------------------
  // PLACE BLOCK
  // --------------------------------

  private placePiece(
    piece: Phaser.GameObjects.Container,
    row: number,
    col: number
  ) {
    const data = piece.getData('piece') as PieceData

   let blockCount = 0

const placedCells: Array<{
  row: number
  col: number
  color: number
}> = []


    data.shape.forEach((shapeRow, rowIndex) => {
      shapeRow.forEach((value, colIndex) => {
        if (!value) return

        const boardRow = row + rowIndex
const boardCol = col + colIndex

this.board[boardRow][boardCol] = data.color

placedCells.push({
  row: boardRow,
  col: boardCol,
  color: data.color
})

blockCount++

      })
    })

    
    
    // Points for placing blocks
    this.score += blockCount
    this.totalBlocksPlaced += blockCount

    this.showFloatingReward(
  `+${blockCount}`,
  '#38bdf8',
  445
)

// Award XP for placing blocks
this.addXP(blockCount)
    // Cumulative reward for every 5 blocks placed
    this.blocksSinceCoinReward += blockCount

    const placementCoins = Math.floor(
      this.blocksSinceCoinReward / 5
    )

if (placementCoins > 0) {
  this.coins += placementCoins
  this.blocksSinceCoinReward %= 5
  this.updateCoins()
  this.coinsEarnedThisGame += placementCoins

this.showFloatingReward(
  `+${placementCoins} COINS`,
  '#fbbf24',
  485
)

}


    // Check completed rows and columns
    const clearedLines = this.clearLines()

    if (clearedLines > 0) {
      this.comboStreak++
this.totalLinesCleared += clearedLines

this.highestCombo = Math.max(
  this.highestCombo,
  this.comboStreak
)

      // Maximum multiplier is x5
      const multiplier = Math.min(this.comboStreak, 5)

      // Calculate bonus points
      const bonus = clearedLines * 10 * multiplier

     this.score += bonus

// Reward coins for clearing lines
const coinsEarned = clearedLines * 5
this.coinsEarnedThisGame += coinsEarned

// Award bonus XP for clearing lines
this.addXP(clearedLines * 10)

this.coins += coinsEarned
this.updateCoins()

// Show visual feedback
this.showClearFeedback(clearedLines, multiplier)

    } else {
      // Reset combo if no line was cleared
      this.comboStreak = 0
    }

this.updateScore()

this.drawBoard()

// Animate newly placed blocks still present on the board.
const visiblePlacedCells = placedCells.filter(
  cell => this.board[cell.row][cell.col] !== 0
)

this.animatePlacedBlocks(visiblePlacedCells)

this.trayPieces[data.slot] = null

    piece.destroy()

    if (this.trayPieces.every(item => item === null)) {
      this.spawnPieces()
    }
    this.checkGameOver()
  }

  // --------------------------------
  // CLEAR COMPLETE ROWS AND COLUMNS
  // --------------------------------


private clearLines(): number {
  const rowsToClear: number[] = []
  const colsToClear: number[] = []

  // Detect completed rows and columns
  for (let i = 0; i < CONFIG.boardSize; i++) {
    if (this.board[i].every(value => value !== 0)) {
      rowsToClear.push(i)
    }

    if (this.board.every(row => row[i] !== 0)) {
      colsToClear.push(i)
    }
  }

  // No completed lines
  if (rowsToClear.length === 0 && colsToClear.length === 0) {
    return 0
  }

  const step = CONFIG.cell + CONFIG.gap

  // Collect all cells that will disappear.
  // Set prevents duplicate animation at intersections.
  const cellsToClear = new Set<string>()

  rowsToClear.forEach(row => {
    for (let col = 0; col < CONFIG.boardSize; col++) {
      cellsToClear.add(`${row},${col}`)
    }
  })

  colsToClear.forEach(col => {
    for (let row = 0; row < CONFIG.boardSize; row++) {
      cellsToClear.add(`${row},${col}`)
    }
  })

  // Animate cleared blocks
  cellsToClear.forEach(key => {
    const [row, col] = key.split(',').map(Number)

    const color = this.board[row][col]

    const x = CONFIG.boardX + col * step
    const y = CONFIG.boardY + row * step

    const clearBlock = this.add.rectangle(
      x + CONFIG.cell / 2,
      y + CONFIG.cell / 2,
      CONFIG.cell - 2,
      CONFIG.cell - 2,
      color
    )

    clearBlock
      .setOrigin(0.5)
      .setDepth(5)
      .setAlpha(1)

    this.tweens.add({
      targets: clearBlock,
      scale: 0.15,
      alpha: 0,
      duration: 220,
      ease: 'Back.In',
      onComplete: () => {
        clearBlock.destroy()
      }
    })
  })

  // Clear completed rows
  rowsToClear.forEach(row => {
    this.board[row].fill(0)
  })

  // Clear completed columns
  colsToClear.forEach(col => {
    for (let row = 0; row < CONFIG.boardSize; row++) {
      this.board[row][col] = 0
    }
  })

  // Return total cleared lines for existing scoring system
  return rowsToClear.length + colsToClear.length
}


  // --------------------------------
  // SCORE
  // --------------------------------

  private updateScore() {
    this.scoreText.setText(String(this.score))

    if (this.score > this.bestScore) {
       this.isNewRecord = true
      this.bestScore = this.score

      localStorage.setItem(
        'blockQuestBest',
        String(this.bestScore)
      )

      this.bestText.setText(String(this.bestScore))
    }
    
  }

  
  // --------------------------------
  // FLOATING REWARD ANIMATION
  // --------------------------------

  private showFloatingReward(
    message: string,
    color: string,
    y: number = 445
  ) {
    const rewardText = this.add.text(
      240,
      y,
      message,
      {
        fontFamily: 'Arial',
        fontSize: '22px',
        fontStyle: 'bold',
        color: color,
        stroke: '#101827',
        strokeThickness: 4,
      }
    )

    rewardText
      .setOrigin(0.5)
      .setDepth(60)

    this.tweens.add({
      targets: rewardText,
      y: y - 55,
      alpha: 0,
      scale: 1.2,
      duration: 850,
      ease: 'Cubic.easeOut',

      onComplete: () => {
        rewardText.destroy()
      }
    })
  }

  // --------------------------------
// PLAYER XP AND LEVEL SYSTEM
// --------------------------------

private addXP(amount: number) {
  if (amount <= 0) return
  this.xpEarnedThisGame += amount

  // Show floating XP reward
this.showFloatingReward(
  `+${amount} XP`,
  '#a78bfa',
  410
)

  this.playerXP += amount

  // Level up when enough XP is earned
  while (this.playerXP >= this.xpToNextLevel) {
    this.playerXP -= this.xpToNextLevel

    this.playerLevel++

    this.xpToNextLevel =
      100 + (this.playerLevel - 1) * 50

    this.showPowerupMessage(
      `LEVEL UP! LEVEL ${this.playerLevel}`
    )
    // Special golden level-up feedback
this.showFloatingReward(
  `LEVEL ${this.playerLevel}!`,
  '#fbbf24',
  375
)

  }

  // Save progression
  localStorage.setItem(
    'blockQuestXP',
    String(this.playerXP)
  )

  localStorage.setItem(
    'blockQuestLevel',
    String(this.playerLevel)
  )

  // Update display
  this.levelText.setText(
    `LEVEL ${this.playerLevel}  •  XP ${this.playerXP}/${this.xpToNextLevel}`
  )
}

  // --------------------------------
  // GAME OVER DETECTION
  // --------------------------------

// --------------------------------
// LINE CLEAR AND COMBO ANIMATION
// --------------------------------


private showClearFeedback(
  clearedLines: number,
  multiplier: number
) {

  // --------------------------------
  // SCREEN SHAKE
  // --------------------------------

  this.cameras.main.shake(
    180,
    clearedLines >= 2 ? 0.008 : 0.004
  )

  // --------------------------------
  // CHOOSE FEEDBACK MESSAGE
  // --------------------------------

  let message = 'LINE CLEAR!'

  if (multiplier >= 2) {
    message = `COMBO x${multiplier}!`
  }

  if (clearedLines >= 2) {
    message = `AWESOME! ${clearedLines} LINES!`
  }

  // --------------------------------
  // PARTICLE BURST EFFECT
  // --------------------------------

  const centerX = 240
  const centerY = 445

  const particleColors = [
    0x38bdf8,
    0xa78bfa,
    0xfbbf24,
    0x34d399,
    0xfb7185
  ]

  const particleCount = Math.min(
    14,
    8 + clearedLines * 2
  )

  for (let i = 0; i < particleCount; i++) {

    const angle = Phaser.Math.FloatBetween(
      0,
      Math.PI * 2
    )

    const distance = Phaser.Math.Between(
      25,
      65
    )

    const color = particleColors[
      i % particleColors.length
    ]

    const particle = this.add.circle(
      centerX,
      centerY,
      Phaser.Math.Between(2, 4),
      color
    )

    particle.setDepth(49)

    this.tweens.add({
      targets: particle,

      x: centerX + Math.cos(angle) * distance,
      y: centerY + Math.sin(angle) * distance,

      alpha: 0,
      scale: 0.2,

      duration: Phaser.Math.Between(350, 500),
      ease: 'Cubic.easeOut',

      onComplete: () => {
        particle.destroy()
      }
    })
  }

  // --------------------------------
  // FLOATING FEEDBACK MESSAGE
  // --------------------------------

  const feedback = this.add.text(
    centerX,
    centerY,
    message,
    {
      fontFamily: 'Arial',
      fontSize: '25px',
      fontStyle: 'bold',
      color: multiplier >= 2 ? '#fbbf24' : '#38bdf8',
      stroke: '#101827',
      strokeThickness: 5,
    }
  )

  feedback.setOrigin(0.5)
  feedback.setDepth(50)

  // Animate upward and fade out
  this.tweens.add({
    targets: feedback,
    y: 380,
    alpha: 0,
    scale: 1.25,
    duration: 750,
    ease: 'Cubic.easeOut',

    onComplete: () => {
      feedback.destroy()
    }
  })
}


  // --------------------------------
  // BOMB POWER-UP
  // --------------------------------

  private activateBomb() {
    if (this.gameOver) return

if (this.bombMode) {
      this.cancelBomb()
      return
    }

    if (this.rocketMode) this.cancelRocket()
    if (this.cannonMode) this.cancelCannon()

// Check Bomb inventory
if (this.inventory.bomb <= 0) {
  this.showPowerupMessage('NO BOMBS LEFT! BUY FROM SHOP')
  return
}

    this.bombMode = true

    this.bombPrompt = this.add.text(
      240,
      225,
      'SELECT A CELL TO BOMB',
      {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fbbf24',
      }
    ).setOrigin(0.5).setDepth(40)

    const step = CONFIG.cell + CONFIG.gap

    // Create clickable targets on every board cell
    for (let row = 0; row < CONFIG.boardSize; row++) {
      for (let col = 0; col < CONFIG.boardSize; col++) {

        const x = CONFIG.boardX + col * step + CONFIG.cell / 2
        const y = CONFIG.boardY + row * step + CONFIG.cell / 2

        const zone = this.add.zone(
          x, y, CONFIG.cell, CONFIG.cell
        )

        zone.setDepth(30)
        zone.setInteractive()

        zone.on('pointerdown', () => {
          this.useBomb(row, col)
        })

        this.bombZones.push(zone)
      }
    }
  }

  // --------------------------------
  // USE BOMB ON SELECTED CELL
  // --------------------------------

  private useBomb(centerRow: number, centerCol: number) {
    if (!this.bombMode) return

    let removedBlocks = 0

    // Calculate the 3x3 explosion area
    for (let row = centerRow - 1; row <= centerRow + 1; row++) {
      for (let col = centerCol - 1; col <= centerCol + 1; col++) {

        if (
          row < 0 ||
          row >= CONFIG.boardSize ||
          col < 0 ||
          col >= CONFIG.boardSize
        ) continue

        if (this.board[row][col] !== 0) {
          this.board[row][col] = 0
          removedBlocks++
        }
      }
    }

    // Do not charge if the selected area is empty
    if (removedBlocks === 0) {
      this.cancelBomb()
      return
    }
/*this.inventory.bomb--
this.saveInventory()
   */
    // Consume one purchased bomb
this.inventory.bomb--
this.saveInventory()

    // Award points for destroyed blocks
    const pointsEarned = removedBlocks * 2
    this.score += pointsEarned

    this.cancelBomb()

    this.updateScore()
    this.updateCoins()
    this.drawBoard()

    // Explosion feedback
    this.cameras.main.shake(250, 0.012)

    const explosion = this.add.text(
      240,
      445,
      `BOOM! +${pointsEarned}`,
      {
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#fbbf24',
        stroke: '#101827',
        strokeThickness: 5,
      }
    ).setOrigin(0.5).setDepth(50)

    this.tweens.add({
      targets: explosion,
      y: 375,
      alpha: 0,
      scale: 1.3,
      duration: 850,
      onComplete: () => explosion.destroy()
    })

    this.checkGameOver()
  }

  // --------------------------------
  // CANCEL BOMB MODE
  // --------------------------------

  private cancelBomb() {
    this.bombMode = false

    this.bombZones.forEach(zone => zone.destroy())
    this.bombZones = []

    this.bombPrompt?.destroy()
    this.bombPrompt = undefined
  }

  // --------------------------------
  // UPDATE COIN DISPLAY
  // --------------------------------

  private updateCoins() {
    this.coinsText.setText(`COINS ${this.coins}`)

    localStorage.setItem(
      'blockQuestCoins',
      String(this.coins)
    )
  }

  private saveInventory() {
    localStorage.setItem(
      'blockQuestInventory',
      JSON.stringify(this.inventory)
    )
  }

  // --------------------------------
  // REFRESH POWER-UP
  // --------------------------------

  private refreshPieces() {
    if (this.gameOver) return

    // Cancel other power-up modes
    if (this.bombMode) this.cancelBomb()
    if (this.rocketMode) this.cancelRocket()
    if (this.cannonMode) this.cancelCannon()
// Check Refresh inventory
if (this.inventory.refresh <= 0) {
  this.showPowerupMessage('NO REFRESHES LEFT! BUY FROM SHOP')
  return
}

// Consume one purchased Refresh
this.inventory.refresh--
this.saveInventory()

    this.trayPieces.forEach(piece => {
      if (piece) {
        piece.destroy()
      }
    })

    // Empty all three slots
    this.trayPieces = [null, null, null]

    // Generate three new pieces
    this.spawnPieces()

    // Refresh animation feedback
    const message = this.add.text(
      240,
      625,
      'PIECES REFRESHED!',
      {
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#34d399',
        stroke: '#101827',
        strokeThickness: 4,
      }
    ).setOrigin(0.5).setDepth(50)

    this.tweens.add({
      targets: message,
      y: 590,
      alpha: 0,
      duration: 900,
      onComplete: () => message.destroy()
    })
  }

private activateRocket() {
  if (this.gameOver) return

  if (this.rocketMode) {
    this.cancelRocket()
    return
  }

  if (this.bombMode) this.cancelBomb()
  if (this.cannonMode) this.cancelCannon()

  // Check Rocket inventory
  if (this.inventory.rocket <= 0) {
    this.showPowerupMessage('NO ROCKETS LEFT! BUY FROM SHOP')
    return
  }

  this.rocketMode = true

  this.rocketPrompt = this.add.text(
    240,
    225,
    'CHOOSE ROW OR COLUMN',
    {
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fbbf24',
    }
  ).setOrigin(0.5).setDepth(40)

  const rowButton = this.add.text(
    155,
    270,
    'ROW',
    {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#101827',
      backgroundColor: '#38bdf8',
      padding: { x: 20, y: 10 },
    }
  ).setOrigin(0.5).setDepth(41).setInteractive({
    useHandCursor: true,
  })

  this.rocketRowButton = rowButton

  const columnButton = this.add.text(
    325,
    270,
    'COLUMN',
    {
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#101827',
      backgroundColor: '#a78bfa',
      padding: { x: 20, y: 10 },
    }
  ).setOrigin(0.5).setDepth(41).setInteractive({
    useHandCursor: true,
  })

  this.rocketColumnButton = columnButton

  rowButton.on('pointerdown', () => {
    this.cancelRocketChoiceButtons()
    this.chooseRocketOrientation('row')
  })

  columnButton.on('pointerdown', () => {
    this.cancelRocketChoiceButtons()
    this.chooseRocketOrientation('column')
  })

  this.rocketChoiceZones = []
}

  // --------------------------------
  // CHOOSE ROCKET DIRECTION
  // --------------------------------

  private chooseRocketOrientation(
    orientation: 'row' | 'column'
  ) {
    if (!this.rocketMode) return

    this.rocketOrientation = orientation

    this.rocketPrompt?.setText(
      orientation === 'row'
        ? 'SELECT A ROW TO DESTROY'
        : 'SELECT A COLUMN TO DESTROY'
    )

    const step = CONFIG.cell + CONFIG.gap
    const boardSize = CONFIG.boardSize * CONFIG.cell
      + (CONFIG.boardSize - 1) * CONFIG.gap

    for (let i = 0; i < CONFIG.boardSize; i++) {
      let x: number
      let y: number
      let width: number
      let height: number

      if (orientation === 'row') {
        x = CONFIG.boardX + boardSize / 2
        y = CONFIG.boardY + i * step + CONFIG.cell / 2
        width = boardSize
        height = CONFIG.cell
      } else {
        x = CONFIG.boardX + i * step + CONFIG.cell / 2
        y = CONFIG.boardY + boardSize / 2
        width = CONFIG.cell
        height = boardSize
      }

      const zone = this.add.zone(x, y, width, height)
      zone.setDepth(30)
      zone.setInteractive()

      zone.on('pointerdown', () => {
        this.useRocket(i)
      })

      this.rocketZones.push(zone)
    }
  }

  // --------------------------------
  // USE ROCKET
  // --------------------------------

  
private useRocket(index: number) {
  if (!this.rocketMode || !this.rocketOrientation) return

  if (this.inventory.rocket <= 0) {
    this.cancelRocket()
    this.showPowerupMessage('NO ROCKETS LEFT!')
    return
  }

  let removedBlocks = 0

  if (this.rocketOrientation === 'row') {
    for (let col = 0; col < CONFIG.boardSize; col++) {
      if (this.board[index][col] !== 0) {
        this.board[index][col] = 0
        removedBlocks++
      }
    }
  } else {
    for (let row = 0; row < CONFIG.boardSize; row++) {
      if (this.board[row][index] !== 0) {
        this.board[row][index] = 0
        removedBlocks++
      }
    }
  }

  // Empty lines do not consume Rockets
  if (removedBlocks === 0) {
    this.cancelRocket()
    this.showPowerupMessage('EMPTY LINE!')
    return
  }

  // Consume one Rocket
  this.inventory.rocket--
  this.saveInventory()

  // Award points
  const pointsEarned = removedBlocks * 2
  this.score += pointsEarned

  this.cancelRocket()

  this.updateScore()
  this.drawBoard()

  // Rocket effects
  this.cameras.main.shake(250, 0.012)

  const message = this.add.text(
    240,
    445,
    `ROCKET BLAST! +${pointsEarned}`,
    {
      fontSize: '23px',
      fontStyle: 'bold',
      color: '#38bdf8',
      stroke: '#101827',
      strokeThickness: 5,
    }
  ).setOrigin(0.5).setDepth(50)

  this.tweens.add({
    targets: message,
    y: 370,
    alpha: 0,
    scale: 1.3,
    duration: 850,
    onComplete: () => message.destroy(),
  })

  this.checkGameOver()
}


  private cancelRocketChoiceButtons() {
    this.rocketRowButton?.destroy()
    this.rocketColumnButton?.destroy()
    this.rocketRowButton = undefined
    this.rocketColumnButton = undefined
  }

  // --------------------------------
  // CANCEL ROCKET MODE
  // --------------------------------

  private cancelRocket() {
    this.rocketMode = false
    this.rocketOrientation = null

    this.rocketZones.forEach(zone => zone.destroy())
    this.rocketZones = []

    this.rocketChoiceZones.forEach(zone => zone.destroy())
    this.rocketChoiceZones = []

    this.cancelRocketChoiceButtons()

    this.rocketPrompt?.destroy()
    this.rocketPrompt = undefined
  }

  // --------------------------------
  // POWER-UP MESSAGE
  // --------------------------------

  private showPowerupMessage(message: string) {
    const text = this.add.text(
      240,
      225,
      message,
      {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fb7185',
      }
    ).setOrigin(0.5).setDepth(50)

    this.tweens.add({
      targets: text,
      alpha: 0,
      duration: 1200,
      onComplete: () => text.destroy(),
    })
  }


  // --------------------------------
  // CANNON POWER-UP
  // --------------------------------

  private activateCannon() {
    if (this.gameOver) return

    // Clicking Cannon again cancels its targeting mode.
    if (this.cannonMode) {
      this.cancelCannon()
      return
    }

    // Prevent power-up conflicts
    if (this.bombMode) {
      this.cancelBomb()
    }

    if (this.rocketMode) {
      this.cancelRocket()
    }

// Check Cannon inventory
if (this.inventory.cannon <= 0) {
  this.showPowerupMessage('NO CANNONS LEFT! BUY FROM SHOP')
  return
}
    this.cannonMode = true

    this.cannonPrompt = this.add.text(
      240,
      225,
      'SELECT ONE BLOCK TO DESTROY',
      {
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fbbf24',
      }
    ).setOrigin(0.5).setDepth(40)

    const step = CONFIG.cell + CONFIG.gap

    // Create a clickable zone for every cell
    for (let row = 0; row < CONFIG.boardSize; row++) {
      for (let col = 0; col < CONFIG.boardSize; col++) {

        const x = CONFIG.boardX + col * step
          + CONFIG.cell / 2

        const y = CONFIG.boardY + row * step
          + CONFIG.cell / 2

        const zone = this.add.zone(
          x,
          y,
          CONFIG.cell,
          CONFIG.cell
        )

        zone.setDepth(30)
        zone.setInteractive()

        zone.on('pointerdown', () => {
          this.useCannon(row, col)
        })

        this.cannonZones.push(zone)
      }
    }
  }

  // --------------------------------
  // USE CANNON
  // --------------------------------

  private useCannon(row: number, col: number) {
    if (!this.cannonMode) return

    // Empty cells cannot be targeted
    if (this.board[row][col] === 0) {
      this.cancelCannon()
      this.showPowerupMessage('NO BLOCK HERE!')
      return
    }

    const step = CONFIG.cell + CONFIG.gap

    const targetX = CONFIG.boardX
      + col * step + CONFIG.cell / 2

    const targetY = CONFIG.boardY
      + row * step + CONFIG.cell / 2

    // Stop selection mode
    this.cancelCannon()

// Consume one purchased Cannon
this.inventory.cannon--
this.saveInventory()
  
    // Projectile
    const projectile = this.add.circle(
      240,
      205,
      9,
      0xfbbf24
    ).setDepth(60)

    this.tweens.add({
      targets: projectile,
      x: targetX,
      y: targetY,
      scale: 0.5,
      duration: 300,
      ease: 'Cubic.easeIn',

      onComplete: () => {
        projectile.destroy()

        // Destroy selected block
        this.board[row][col] = 0

        // Award points
        this.score += 5

        this.updateScore()
        this.updateCoins()
        this.drawBoard()

        // Explosion effect
        const explosion = this.add.circle(
          targetX,
          targetY,
          12,
          0xfbbf24,
          0.9
        ).setDepth(60)

        this.tweens.add({
          targets: explosion,
          scale: 3,
          alpha: 0,
          duration: 350,
          onComplete: () => explosion.destroy()
        })

        // Screen shake
        this.cameras.main.shake(180, 0.008)

        // Score feedback
        const feedback = this.add.text(
          targetX,
          targetY - 25,
          '+5 POINTS',
          {
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#fbbf24',
            stroke: '#101827',
            strokeThickness: 4,
          }
        ).setOrigin(0.5).setDepth(70)

        this.tweens.add({
          targets: feedback,
          y: targetY - 80,
          alpha: 0,
          duration: 750,
          onComplete: () => feedback.destroy()
        })

        // Check whether the game has ended
        this.checkGameOver()
      
      }
    })
  }

  // --------------------------------
  // CANCEL CANNON MODE
  // --------------------------------

  private cancelCannon() {
    this.cannonMode = false

    this.cannonZones.forEach(zone => zone.destroy())
    this.cannonZones = []

    this.cannonPrompt?.destroy()
    this.cannonPrompt = undefined
  }


  private hasAnyValidMove(): boolean {
    for (const piece of this.trayPieces) {
      if (!piece) continue

      const data = piece.getData('piece') as PieceData

      for (let row = 0; row < CONFIG.boardSize; row++) {
        for (let col = 0; col < CONFIG.boardSize; col++) {
          if (this.canPlace(data.shape, row, col)) {
            return true
          }
        }
      }
    }

    return false
  }

  private checkGameOver() {
    if (this.gameOver) return

    if (!this.hasAnyValidMove()) {
      this.cancelBomb()
      this.cancelRocket()
      this.cancelCannon()
      this.showGameOver()
    }
  }

  // --------------------------------
  // GAME OVER SCREEN
  // --------------------------------



private showGameOver() {
  this.gameOver = true

  const isNewRecord =
    this.score > this.previousBestScore

  // Disable remaining pieces
  this.trayPieces.forEach(piece => {
    piece?.disableInteractive()
  })

  // --------------------------------
  // DARK BACKGROUND OVERLAY
  // --------------------------------

  const overlay = this.add.rectangle(
    240,
    450,
    480,
    900,
    0x050b16,
    0.88
  ).setDepth(100)

  overlay.setAlpha(0)

  this.tweens.add({
    targets: overlay,
    alpha: 0.88,
    duration: 350
  })

  // --------------------------------
  // RESULTS PANEL
  // --------------------------------

  const panel = this.add.container(240, 450)
    .setDepth(101)
    .setScale(0.85)
    .setAlpha(0)

const panelBackground = this.add.rectangle(
  0,
  0,
  390,
  640,
  0x17243a
).setStrokeStyle(
  2,
  isNewRecord ? 0xfbbf24 : 0x38bdf8
)

  panel.add(panelBackground)

  // --------------------------------
  // GAME OVER TITLE
  // --------------------------------

  const title = this.add.text(
    0,
    -255,
    'GAME OVER',
    {
      fontFamily: 'Arial',
      fontSize: '34px',
      fontStyle: 'bold',
      color: '#ffffff',
    }
  ).setOrigin(0.5)

  panel.add(title)

  const subtitle = this.add.text(
    0,
    -215,
    'NO MORE VALID MOVES',
    {
      fontSize: '11px',
      color: '#94a3b8',
      letterSpacing: 2,
    }
  ).setOrigin(0.5)

  panel.add(subtitle)

  // --------------------------------
  // FINAL SCORE
  // --------------------------------

  const scoreLabel = this.add.text(
    0,
    -95,
    'FINAL SCORE',
    {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#94a3b8',
      letterSpacing: 2,
    }
  ).setOrigin(0.5)

  panel.add(scoreLabel)

  const scoreValue = this.add.text(
    0,
    -45,
    '0',
    {
      fontSize: '52px',
      fontStyle: 'bold',
      color: '#38bdf8',
      stroke: '#101827',
      strokeThickness: 3,
    }
  ).setOrigin(0.5)

  panel.add(scoreValue)

  // --------------------------------
  // BEST SCORE
  // --------------------------------

  const bestValue = this.add.text(
    0,
    20,
    `BEST SCORE: ${this.bestScore}`,
    {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#fbbf24',
    }
  ).setOrigin(0.5)

  panel.add(bestValue)

  // --------------------------------
  // RESULT MESSAGE
  // --------------------------------

  const resultMessage = this.add.text(
    0,
    48,
    this.isNewRecord
    
       ? '🏆 NEW PERSONAL BEST!'
      : 'GREAT EFFORT! KEEP PLAYING!',
    {
      fontSize: '13px',
      fontStyle: 'bold',
      color: isNewRecord ? '#fbbf24' : '#34d399',
    }
  ).setOrigin(0.5)

  panel.add(resultMessage)

  // --------------------------------
  // GAME STATISTICS
  // --------------------------------

  const statisticsText = this.add.text(
    0,
    155,
    `BLOCKS PLACED: ${this.totalBlocksPlaced}

LINES CLEARED: ${this.totalLinesCleared}

HIGHEST COMBO: x${this.highestCombo}

COINS EARNED: +${this.coinsEarnedThisGame}

XP EARNED: +${this.xpEarnedThisGame}`,
    {
      fontFamily: 'Arial',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#cbd5e1',
      align: 'center',
      lineSpacing: 5,
    }
  ).setOrigin(0.5)

  panel.add(statisticsText)

  // --------------------------------
  // RESTART BUTTON
  // --------------------------------

  const buttonBackground = this.add.rectangle(
     0,
  270,
  200,
  50,
  0x38bdf8
  ).setInteractive({
    useHandCursor: true
  })

  buttonBackground.setStrokeStyle(1, 0x7dd3fc)

  const buttonText = this.add.text(
    0,
    270,
    'PLAY AGAIN',
    {
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#101827',
      letterSpacing: 1,
    }
  ).setOrigin(0.5)

  panel.add([
    buttonBackground,
    buttonText
  ])

  // Button hover effects
  buttonBackground.on('pointerover', () => {
    buttonBackground.setFillStyle(0x7dd3fc)
  })

  buttonBackground.on('pointerout', () => {
    buttonBackground.setFillStyle(0x38bdf8)
  })

  // Restart game
  buttonBackground.on('pointerdown', () => {
    this.scene.restart()
  })

  // --------------------------------
  // PANEL ENTRANCE ANIMATION
  // --------------------------------

  this.tweens.add({
    targets: panel,
    scale: 1,
    alpha: 1,
    duration: 450,
    ease: 'Back.Out'
  })

  // Score pop animation
  scoreValue.setScale(0.7)

  this.tweens.add({
    targets: scoreValue,
    scale: 1,
    duration: 500,
    delay: 250,
    ease: 'Back.Out'
  })

  // --------------------------------
  // ANIMATED SCORE COUNTER
  // --------------------------------

  const scoreCounter = { value: 0 }

  this.tweens.add({
    targets: scoreCounter,
    value: this.score,
    duration: 1000,
    delay: 250,
    ease: 'Cubic.easeOut',

    onUpdate: () => {
      scoreValue.setText(
        String(Math.floor(scoreCounter.value))
      )
    }
  })
}

  
// --------------------------------
// DAILY REWARDS POPUP
// --------------------------------

private openDailyRewards() {
  if (this.dailyRewardOpen) return

  this.dailyRewardOpen = true

  const today = this.getDailyDateKey()
  const alreadyClaimed = this.lastDailyClaim === today

  const container = this.add.container(240, 450)
    .setDepth(1000)

  this.dailyRewardContainer = container

  // Dark background overlay
  const overlay = this.add.rectangle(
    0, 0, 480, 900, 0x000000, 0.78
  ).setInteractive()

  container.add(overlay)

  // Popup background
  const panel = this.add.rectangle(
    0, 0, 390, 490, 0x17243a
  ).setStrokeStyle(2, 0x38bdf8)

  container.add(panel)

  // Heading
  const heading = this.add.text(
    0, -210, 'DAILY REWARDS 🎁',
    {
      fontSize: '25px',
      fontStyle: 'bold',
      color: '#ffffff'
    }
  ).setOrigin(0.5)

  container.add(heading)

  const streakText = this.add.text(
    0, -175,
    `LOGIN STREAK: ${this.dailyStreak} DAYS`,
    {
      fontSize: '13px',
      color: '#fbbf24',
      fontStyle: 'bold'
    }
  ).setOrigin(0.5)

  container.add(streakText)

  // Seven reward cards
  this.dailyRewards.forEach((reward, index) => {
    const row = index < 4 ? 0 : 1
    const col = index < 4 ? index : index - 4

    const x = row === 0
      ? -135 + col * 90
      : -90 + col * 90

    const y = row === 0 ? -95 : 15

    const card = this.add.rectangle(
      x, y, 78, 95,
      0x263750
    ).setStrokeStyle(1, 0x475569)

    const day = this.add.text(
      x, y - 28,
      `DAY ${index + 1}`,
      {
        fontSize: '11px',
        color: '#ffffff',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5)

    const gift = this.add.text(
      x, y - 2, '🎁',
      { fontSize: '22px' }
    ).setOrigin(0.5)

    const amount = this.add.text(
      x, y + 29,
      `${reward} COINS`,
      {
        fontSize: '11px',
        color: '#fbbf24',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5)

    container.add([card, day, gift, amount])
  })

  // Claim button
  const claimLabel = alreadyClaimed
    ? 'ALREADY CLAIMED'
    : 'CLAIM REWARD'

  const claimButton = this.add.text(
    0, 145, claimLabel,
    {
      fontSize: '17px',
      fontStyle: 'bold',
      color: alreadyClaimed ? '#94a3b8' : '#101827',
      backgroundColor: alreadyClaimed ? '#475569' : '#38bdf8',
      padding: { x: 25, y: 15 }
    }
  ).setOrigin(0.5)

  container.add(claimButton)

  if (!alreadyClaimed) {
    claimButton.setInteractive({
      useHandCursor: true
    })

    claimButton.on('pointerdown', () => {
      this.claimDailyReward()
    })
  }

  // Close button
  const closeButton = this.add.text(
    165, -210, '✕',
    {
      fontSize: '21px',
      color: '#ffffff'
    }
  ).setOrigin(0.5).setInteractive({
    useHandCursor: true
  })

  closeButton.on('pointerdown', () => {
    this.closeDailyRewards()
  })

  container.add(closeButton)
}

// --------------------------------
// LOCAL DATE
// --------------------------------

private getDailyDateKey(): string {
  const date = new Date()

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// --------------------------------
// CLAIM DAILY REWARD
// --------------------------------

private claimDailyReward() {
  const today = this.getDailyDateKey()

  if (this.lastDailyClaim === today) {
    return
  }

  const yesterdayDate = new Date()
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)

  const yesterday = [
    yesterdayDate.getFullYear(),
    String(yesterdayDate.getMonth() + 1).padStart(2, '0'),
    String(yesterdayDate.getDate()).padStart(2, '0')
  ].join('-')

  // Continue streak only if yesterday was claimed
  if (this.lastDailyClaim === yesterday) {
    this.dailyStreak++
  } else {
    this.dailyStreak = 1
  }

  // Seven-day cycle
  const rewardIndex = (this.dailyStreak - 1) % 7
  const reward = this.dailyRewards[rewardIndex]

  // Add coins
  this.coins += reward

  // Save progress
  this.lastDailyClaim = today

  localStorage.setItem(
    'blockQuestDailyStreak',
    String(this.dailyStreak)
  )

  localStorage.setItem(
    'blockQuestLastDailyClaim',
    today
  )

  this.updateCoins()

  // Refresh popup to show claimed status
  this.closeDailyRewards()
  this.openDailyRewards()

  // Reward notification
  this.showPowerupMessage(`+${reward} DAILY COINS!`)
}

// --------------------------------
// CLOSE DAILY REWARDS
// --------------------------------

private closeDailyRewards() {
  this.dailyRewardContainer?.destroy()
  this.dailyRewardContainer = undefined
  this.dailyRewardOpen = false
}

  // --------------------------------
  // COIN SHOP
  // --------------------------------

  private openCoinShop() {
    if (this.shopOpen) return

    this.shopOpen = true

    const container = this.add.container(240, 450)
      .setDepth(1100)

    this.shopContainer = container

    // Dark background
    const overlay = this.add.rectangle(
      0, 0, 480, 900, 0x000000, 0.82
    ).setInteractive()

    container.add(overlay)

    // Shop panel
    const panel = this.add.rectangle(
      0, 0, 410, 510, 0x17243a
    ).setStrokeStyle(2, 0x38bdf8)

    container.add(panel)

    // Heading
    const heading = this.add.text(
      0, -220, 'POWER-UP SHOP',
      {
        fontSize: '25px',
        fontStyle: 'bold',
        color: '#ffffff'
      }
    ).setOrigin(0.5)

    container.add(heading)

    // Coin balance
    const balance = this.add.text(
      0, -180,
      `YOUR COINS: ${this.coins} 🪙`,
      {
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fbbf24'
      }
    ).setOrigin(0.5)

    container.add(balance)

    // Shop items
    const items = [
      { key: 'bomb', name: 'BOMB 💣', price: 20, x: -100, y: -90 },
      { key: 'rocket', name: 'ROCKET 🚀', price: 15, x: 100, y: -90 },
      { key: 'cannon', name: 'CANNON 🎯', price: 10, x: -100, y: 65 },
      { key: 'refresh', name: 'REFRESH 🔄', price: 10, x: 100, y: 65 }
    ] as const

    items.forEach(item => {
      const card = this.add.rectangle(
        item.x, item.y, 175, 125, 0x263750
      ).setStrokeStyle(1, 0x475569)

      const name = this.add.text(
        item.x, item.y - 35, item.name,
        {
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#ffffff'
        }
      ).setOrigin(0.5)

      const quantity = this.add.text(
        item.x, item.y - 5,
        `Owned: ${this.inventory[item.key]}`,
        {
          fontSize: '13px',
          color: '#34d399'
        }
      ).setOrigin(0.5)

      const buyButton = this.add.text(
        item.x, item.y + 35,
        `BUY ${item.price} COINS`,
        {
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#101827',
          backgroundColor: '#38bdf8',
          padding: { x: 10, y: 9 }
        }
      ).setOrigin(0.5).setInteractive({
        useHandCursor: true
      })

      buyButton.on('pointerdown', () => {
        this.purchasePowerup(item.key, item.price)
      })

      container.add([card, name, quantity, buyButton])
    })

    // Close button
    const closeButton = this.add.text(
      175, -220, '✕',
      {
        fontSize: '22px',
        color: '#ffffff'
      }
    ).setOrigin(0.5).setInteractive({
      useHandCursor: true
    })

    closeButton.on('pointerdown', () => {
      this.closeCoinShop()
    })

    container.add(closeButton)

    // Shop instructions
    const instruction = this.add.text(
      0, 190,
      'Purchase power-ups and use them during gameplay.',
      {
        fontSize: '10px',
        color: '#94a3b8'
      }
    ).setOrigin(0.5)

    container.add(instruction)
  }

  // --------------------------------
  // PURCHASE POWER-UP
  // --------------------------------

  private purchasePowerup(
    item: 'bomb' | 'rocket' | 'cannon' | 'refresh',
    price: number
  ) {
    if (this.coins < price) {
      this.showPowerupMessage('NOT ENOUGH COINS!')
      return
    }

    this.coins -= price

    this.inventory[item]++

    this.updateCoins()
this.saveInventory()

    // Refresh shop to show updated inventory
    this.closeCoinShop()
    this.openCoinShop()

    this.showPowerupMessage(
      `${item.toUpperCase()} PURCHASED!`
    )
  }

  // --------------------------------
  // CLOSE COIN SHOP
  // --------------------------------

  private closeCoinShop() {
    this.shopContainer?.destroy()
    this.shopContainer = undefined
    this.shopOpen = false
  }

}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: CONFIG.width,
  height: CONFIG.height,
  backgroundColor: '#101827',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [GameScene],
  input: {
    activePointers: 1,
  },
  render: {
    antialias: true,
    roundPixels: true,
  },
})
